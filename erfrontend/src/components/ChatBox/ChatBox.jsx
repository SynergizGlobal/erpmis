import React, { useState, useEffect,useRef  } from "react";
import { API_BASE_URL } from "../../config";
import styles from "./chatbox.module.css";
import SockJS from "sockjs-client";
import { Client } from "@stomp/stompjs";


export default function ChatBox() {

  const [input, setInput] = useState("");
  const [conversation, setConversation] = useState([]);
  const [chatId, setChatId] = useState(null);
  const [isTyping, setTyping] = useState(false);
  const [stompClient, setStompClient] = useState(null);
  const [systemMessage, setSystemMessage] = useState("");
  const loadingRef = useRef(false);
  
const currentUserId = localStorage.getItem("userId");
  const handleTyping = () => {

    if (
      stompClient &&
      chatId
    ) {

      stompClient.publish({
        destination: `/app/typing/${chatId}`,
		body: JSON.stringify({
		  userId: currentUserId
		})
      });

    }

    setTyping(true);

    clearTimeout(window.typingTimeout);

    window.typingTimeout = setTimeout(() => {
      setTyping(false);
    }, 3000);

  };

  const loadConversation = async (id) => {
    if (!id || loadingRef.current) return;

    loadingRef.current = true;

    try {
      const response = await fetch(
        `${API_BASE_URL}/chat/conversation/${id}`,
        { credentials: "include" }
      );

      const data = await response.json();

      // 🔥 IMPORTANT: always replace cleanly
	  setConversation(prev => {
	    const map = new Map();

	    [...prev, ...data].forEach(item => {
	      map.set(item.id, item);
	    });

	    return Array.from(map.values());
	  });
      const statusRes = await fetch(
        `${API_BASE_URL}/chat/status/${id}`,
        { credentials: "include" }
      );

      const statusData = await statusRes.json();

      if (statusData.status === "CLOSED") {
        setSystemMessage("🚫 Chat has been closed by support");
        setChatId(null);
        setConversation([]);
        setTyping(false);
        return;
      }

    } catch (error) {
      console.error(error);
    } finally {
      loadingRef.current = false;
    }
  };

  const sendMessage = async () => {

    if (!input.trim()) return;

    try {

      const response = await fetch(
        `${API_BASE_URL}/chat/send`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          credentials: "include",
          body: JSON.stringify({
            chatId: chatId,
            message: input
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Error");
      }

      setInput("");

      // ================= FAQ FLOW =================
      if (data.type === "FAQ") {

        setChatId(data.chatId);

        // ❌ REMOVE manual UI push (IMPORTANT FIX)
        // setConversation(prev => [...prev, faqMsg]);

        // ✅ Just load from backend after delay
        setTimeout(() => {
          loadConversation(data.chatId);
        }, 500);

        return;
      }

      // ================= NORMAL CHAT =================
      if (data.chatId) {
        setChatId(data.chatId);
        loadConversation(data.chatId);
      }

    } catch (error) {
      console.error(error);
      alert(error.message);
    }
  };
  
  useEffect(() => {

    const socket = new SockJS(`${API_BASE_URL}/chat-socket`);

    const client = new Client({
      webSocketFactory: () => socket,
      reconnectDelay: 5000,
    });

    client.onConnect = () => {
      setStompClient(client);
    };

    client.activate();

    return () => client.deactivate();

  }, []);
  
  useEffect(() => {
    if (!stompClient || !chatId) return;

    const subscription = stompClient.subscribe(
      `/topic/typing/${chatId}`,
      (msg) => {
        const data = JSON.parse(msg.body);

        if (data.type === "TYPING" && data.userId !== currentUserId) {
          setTyping(true);

          clearTimeout(window.typingTimer);
          window.typingTimer = setTimeout(() => {
            setTyping(false);
          }, 2000);
        }

        if (data.type === "CLOSED") {
          setSystemMessage("🚫 Chat closed by support");
          setChatId(null);
          setConversation([]);
          setTyping(false);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [stompClient, chatId]);

  useEffect(() => {

    if (!chatId) return;

    loadConversation(chatId);

	const interval = setInterval(() => {
	  if (!loadingRef.current) {
	    loadConversation(chatId);
	  }
	}, 3000);

    return () => clearInterval(interval);

  }, [chatId]);
  
  console.log("Conversation data:", conversation);

  return (
    <div className={styles.chatContainer}>

      <div className={styles.chatHeader}>
        💬 Support Chat
      </div>

      <div className={styles.chatBody}>
	  
	  {systemMessage && (
	    <div style={{
	      backgroundColor: "#ffe0e0",
	      color: "#b00020",
	      padding: "10px",
	      marginBottom: "10px",
	      borderRadius: "5px",
	      fontWeight: "bold"
	    }}>
	      {systemMessage}
	    </div>
	  )}	  

        {conversation.length === 0 && (
          <p>No conversation yet.</p>
        )}

		{conversation.map((msg) => {

		  const isFaq =
		    msg.senderType === "SUPPORT" &&
		    msg.question &&
		    msg.question.trim() !== "" &&
		    msg.question.trim().toLowerCase() !==
		      msg.message?.trim().toLowerCase();

		  return (
		    <div
		      key={msg.id}
		      className={
		        msg.senderType === "USER"
		          ? styles.userMsg
		          : styles.supportMsg
		      }
		    >
		      <strong>
		        {msg.senderType === "USER" ? "You" : "Support"}
		      </strong>

		      <br />

		      {/* ✅ FAQ ONLY FOR REAL SUPPORT FAQ MESSAGE */}
		      {!isFaq && msg.senderType !== "USER" && (
		        <div style={{ fontWeight: "bold", color: "#555" }}>
		          ❓ {msg.question}
		        </div>
		      )}

		      {/* MESSAGE ALWAYS */}
		      <div>{msg.message}</div>
		    </div>
		  );
		})}

      </div>

      <div className={styles.chatFooter}>

	  <input
	    type="text"
	    value={input}
	    placeholder="Type your message..."
		onChange={(e) => {
		  setInput(e.target.value);

		  if (stompClient && chatId) {
		    stompClient.publish({
		      destination: `/app/typing/${chatId}`,
		      body: JSON.stringify({
		        userId: currentUserId
		      })
		    });
		  }
		}}
	    onKeyDown={(e) => {
	      if (e.key === "Enter") {
	        sendMessage();
	      }
	    }}
	  />

        <button onClick={sendMessage}>
          Send
        </button>

      </div>

    </div>
  );
}