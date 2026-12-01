import React, { useEffect, useState } from "react";
import { API_BASE_URL } from "../../config";
import SockJS from "sockjs-client";
import { Client } from "@stomp/stompjs";


export default function AssignedChats() {

  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(false);
  const [replies, setReplies] = useState({});
  const [conversation, setConversation] = useState([]);
  const [selectedChatId, setSelectedChatId] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [stompClient, setStompClient] = useState(null);
  const currentUserId = localStorage.getItem("userId");
  
  const closeChat = async (chatId) => {

    try {

      const response = await fetch(
        `${API_BASE_URL}/chat/close/${chatId}`,
        {
          method: "POST",
          credentials: "include"
        }
      );

      const msg = await response.text();

      if (!response.ok) {
        alert(msg);
        return;
      }

      alert("Chat Closed");

      fetchChats();

    } catch (error) {

      console.error(error);

    }
  };
  
  const sendReply = async (chatId) => {

    try {

      const response = await fetch(
        `${API_BASE_URL}/chat/reply`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          credentials: "include",
          body: JSON.stringify({
            chatId: chatId,
            message: replies[chatId]
          })
        }
      );

      const message = await response.text();

      if (!response.ok) {
        alert(message);
        return;
      }

      alert("Reply sent");
	  
	  loadConversation(chatId);
      setReplies(prev => ({
        ...prev,
        [chatId]: ""
      }));

      fetchChats();

    } catch (error) {
      console.error(error);
      alert("Failed to send reply");
    }
  };

  const fetchChats = async () => {
    try {

      const response = await fetch(
        `${API_BASE_URL}/chat/assigned`,
        {
          credentials: "include"
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch chats");
      }

      const data = await response.json();

      setChats(data);

    } catch (error) {
      console.error("Error loading chats:", error);
    }
  };

  const claimChat = async (chatId) => {

    try {

      setLoading(true);

      const response = await fetch(
        `${API_BASE_URL}/chat/claim/${chatId}`,
        {
          method: "POST",
          credentials: "include"
        }
      );

      const message = await response.text();

      if (!response.ok) {
        alert(message);
        return;
      }

      alert("Chat claimed successfully");

      fetchChats();

    } catch (error) {

      console.error(error);
      alert("Failed to claim chat");

    } finally {
      setLoading(false);
    }
  };
  const loadConversation = async (id) => {
    try {
      const res = await fetch(
        `${API_BASE_URL}/chat/conversation/${id}`,
        { credentials: "include" }
      );

      const data = await res.json();

      setConversation(data); // overwrite always
    } catch (err) {
      console.error(err);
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

      // ✅ GLOBAL TYPING SUBSCRIBE (IMPORTANT FIX)
      client.subscribe(`/topic/typing`, (msg) => {

        const data = JSON.parse(msg.body);
        // expected: { chatId, userId }

        if (
          data.chatId === selectedChatId &&
          data.userId !== currentUserId
        ) {
          setIsTyping(true);

          clearTimeout(window.typingTimer);

          window.typingTimer = setTimeout(() => {
            setIsTyping(false);
          }, 2000);
        }
      });

      // optional chat messages
      client.subscribe(`/topic/chat`, (msg) => {
        const data = JSON.parse(msg.body);

        if (data.chatId === selectedChatId) {
          setConversation(prev => [...prev, data]);
        }
      });

    };

    client.activate();

    return () => client.deactivate();

  }, [selectedChatId]);
  useEffect(() => {
    if (!selectedChatId) return;

    const fetchConversation = () => {
      loadConversation(selectedChatId);
    };

    // 🔥 FIRST LOAD (immediate)
    fetchConversation();

    // 🔥 AUTO UPDATE (every 2–3 sec)
    const interval = setInterval(fetchConversation, 3000);

    return () => clearInterval(interval);

  }, [selectedChatId]);

  useEffect(() => {

    fetchChats();

    const interval = setInterval(() => {
      fetchChats();
    }, 3000);

    return () => clearInterval(interval);

  }, []);

  return (
    <div style={{ padding: "20px" }}>

      <h2>Assigned Chats</h2>

      {chats.length === 0 && (
        <p>No chats assigned.</p>
      )}

      {chats.map(chat => (

        <div
          key={chat.chatId}
          style={{
            border: "1px solid #ddd",
            padding: "15px",
            marginBottom: "10px",
            borderRadius: "8px",
            backgroundColor: "#fff"
          }}
        >

          <p>
            <strong>Chat ID:</strong> {chat.chatId}
          </p>

          <p>
            <strong>User:</strong> {chat.userId}
          </p>

          <p>
            <strong>Message:</strong> {chat.message}
          </p>

          <p>
            <strong>Status:</strong> {chat.status}
          </p>
		  
		  <button
onClick={() => setSelectedChatId(chat.chatId)}
		    style={{
		      marginTop: "10px",
		      marginRight: "10px",
		      padding: "8px 15px",
		      backgroundColor: "#2196F3",
		      color: "#fff",
		      border: "none",
		      borderRadius: "5px",
		      cursor: "pointer"
		    }}
		  >
		    View Conversation
		  </button>	  

		  {chat.status === "OPEN" && (
		    <>
		      <button
		        onClick={() => claimChat(chat.chatId)}
		        disabled={loading}
				  style={{
				    marginTop: "10px",
				    marginLeft: "10px",
				    padding: "8px 16px",
				    backgroundColor: "green",
				    color: "#fff",
				    border: "none",
				    borderRadius: "5px",
				    cursor: "pointer"
				  }}
				>
		        Take Chat
		      </button>


		    </>
		  )}
		  
		  

		  {chat.status === "IN_PROGRESS" && (
		    <div>

		      <p
		        style={{
		          color: "green",
		          fontWeight: "bold"
		        }}
		      >
		        In Progress
		      </p>

		      <textarea
		        placeholder="Type your reply..."
		        value={replies[chat.chatId] || ""}
				onChange={(e) => {
				  setReplies(prev => ({
				    ...prev,
				    [chat.chatId]: e.target.value
				  }));

				  if (stompClient) {
				    stompClient.publish({
				      destination: "/app/typing",
				      body: JSON.stringify({
				        chatId: chat.chatId,
				        userId: currentUserId
				      })
				    });
				  }
				}}
		        style={{
		          width: "100%",
		          minHeight: "80px",
		          marginTop: "10px"
		        }}
		      />

		      <button
		        onClick={() => sendReply(chat.chatId)}
		        style={{
		          marginTop: "10px",
		          padding: "8px 16px"
		        }}
		      >
		        Send Reply
		      </button>
			  
			  <button
			    onClick={() => closeChat(chat.chatId)}
			    style={{
			      marginTop: "10px",
			      marginLeft: "10px",
			      padding: "8px 16px",
			      backgroundColor: "#dc3545",
			      color: "#fff",
			      border: "none",
			      borderRadius: "5px",
			      cursor: "pointer"
			    }}
			  >
			    Close Ticket
			  </button>

		    </div>
		  )}

          {chat.status === "LOCKED" && (
            <span
              style={{
                color: "red",
                fontWeight: "bold"
              }}
            >
              Locked
            </span>
          )}
		  
		  {chat.status === "CLOSED" && (
		    <span
		      style={{
		        color: "#6c757d",
		        fontWeight: "bold"
		      }}
		    >
		      ✅ Closed
		    </span>
		  )}

        </div>

      ))}
	  {selectedChatId && (
	    <div
	      style={{
	        marginTop: "30px",
	        border: "1px solid #ccc",
	        padding: "15px",
	        borderRadius: "8px",
	        backgroundColor: "#fafafa"
	      }}
	    >

	      <h3>Conversation - Chat #{selectedChatId}</h3>

	      {isTyping && (
	        <div
	          style={{
	            color: "orange",
	            fontWeight: "bold",
	            marginBottom: "10px"
	          }}
	        >
	          ✍ User is typing...
	        </div>
	      )}

	      {conversation.map(msg => (

	        <div
	          key={msg.id}
	          style={{
	            marginBottom: "10px",
	            padding: "8px",
	            backgroundColor:
	              msg.senderType === "USER"
	                ? "#e3f2fd"
	                : "#e8f5e9",
	            borderRadius: "5px"
	          }}
	        >

			<strong>
			  {msg.senderType === "USER"
			    ? `${msg.senderId} - ${msg.senderName}`
			    : `Support - ${msg.senderTypeName || "Agent"}`}
			</strong>

	          <p>{msg.message}</p>

	        </div>

	      ))}

	    </div>
	  )}
    </div>
  );
}

