import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axiosInstance";
import { API_BASE_URL } from "../../config";
import styles from "./RdsoDigitalLibrary.module.css";

const RdsoDigitalLibrary = () => {
  const [categories, setCategories] = useState([]);
  const [subheads, setSubheads] = useState([]);
  const [drawings, setDrawings] = useState([]);
  const [files, setFiles] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedSubhead, setSelectedSubhead] = useState(null);
  const [selectedDrawing, setSelectedDrawing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mailFile, setMailFile] = useState(null);
  const [recipient, setRecipient] = useState("");
  const [mailMessage, setMailMessage] = useState("");
  const [posts, setPosts] = useState([]);
  const [postType, setPostType] = useState("comment");
  const [postContent, setPostContent] = useState("");
  const [replyTo, setReplyTo] = useState(null);

  // The current PMIS login stores a session marker and authenticates API calls
  // with the session cookie. Use the shared Axios instance so baseURL,
  // withCredentials, and 401 handling remain consistent with PMIS.

  useEffect(() => {
    api.get("/api/rdso/categories")
      .then(({ data }) => setCategories(data))
      .catch(() => setError("Could not load RDSO categories."))
      .finally(() => setLoading(false));
  }, []);

  const selectCategory = async (category) => {
    setSelectedCategory(category); setSelectedSubhead(null);
    setDrawings([]); setFiles([]);
    const { data } = await api.get(
      `/api/rdso/categories/${category.id}/subheads`);
    setSubheads(data);
  };

  const selectSubhead = async (subhead) => {
    setSelectedSubhead(subhead); setSelectedDrawing(null); setFiles([]);
    const { data } = await api.get(
      `/api/rdso/subheads/${subhead.id}/drawings`);
    setDrawings(data);
  };

  const selectDrawing = async (drawing) => {
    setSelectedDrawing(drawing);
    setPosts([]);
    try {
      const [fileResponse, postResponse] = await Promise.all([
        api.get(`/api/rdso/drawings/${drawing.id}/files`),
        api.get(`/api/rdso/drawings/${drawing.id}/posts`),
      ]);
      setFiles(fileResponse.data);
      setPosts(postResponse.data);
    } catch (e) {
      setError("Could not load drawing files or comments.");
    }
  };

  const submitPost = async (event) => {
    event.preventDefault();
    if (!selectedDrawing || !postContent.trim()) return;
    try {
      const { data } = await api.post("/api/rdso/posts", {
        drawingId: selectedDrawing.id,
        postType,
        content: postContent.trim(),
        parentId: replyTo,
      });
      setPosts((items) => [...items, data]);
      setPostContent(""); setReplyTo(null);
    } catch (e) {
      setError("Could not save the comment or feedback.");
    }
  };

  const fileUrl = (id, action) =>
    `${API_BASE_URL}/api/rdso/files/${id}/${action}`;

  const sendMail = async (event) => {
    event.preventDefault();
    try {
      await api.post(`/api/rdso/files/${mailFile.id}/send-mail`, {
        recipient,
        message: mailMessage,
      });
      setMailFile(null); setRecipient(""); setMailMessage("");
    } catch (e) {
      setError("Could not send the drawing by mail.");
    }
  };

  if (loading) return <div className={styles.page}>Loading library…</div>;

  return (
    <div className={styles.page}>
      <div className={styles.headerRow}>
        <Link to="/home">← Home</Link>
        <h2>RDSO Digital Library</h2>
      </div>
      {error && <div className={styles.error}>{error}</div>}
      <div className={styles.columns}>
        <section className={styles.panel}>
          <h3>Categories</h3>
          {categories.map((item) =>
            <button key={item.id} onClick={() => selectCategory(item)}>
              {item.name} <span>{item.drawingCount ?? 0}</span>
            </button>)}
        </section>
        <section className={styles.panel}>
          <h3>{selectedCategory?.name || "Subheads"}</h3>
          {subheads.map((item) =>
            <button key={item.id} onClick={() => selectSubhead(item)}>
              {item.name} <span>{item.drawingCount ?? 0}</span>
            </button>)}
        </section>
        <section className={styles.panel}>
          <h3>{selectedSubhead?.name || "Drawings"}</h3>
          {drawings.map((item) =>
            <button key={item.id} onClick={() => selectDrawing(item)}>
              {item.name}
            </button>)}
        </section>
      </div>
      <section className={styles.files}>
        <h3>{selectedDrawing?.name || "Select a drawing"}</h3>
        {files.map((file) => <div className={styles.fileRow} key={file.id}>
          <span>{file.originalFileName}</span>
          <span className={styles.actions}>
            <a href={fileUrl(file.id, "view")} target="_blank" rel="noreferrer">View</a>
            <a href={fileUrl(file.id, "download")}>Download</a>
            <button onClick={() => setMailFile(file)}>
              Send via mail
            </button>
          </span>
        </div>)}
      </section>
      {selectedDrawing && <section className={styles.posts}>
        <h3>Comments and feedback</h3>
        <div className={styles.postList}>
          {posts.map((post) => <article className={styles.post} key={post.id}>
            <div><strong>{post.postType}</strong> <small>{post.userId} · {new Date(post.createdAt).toLocaleString()}</small></div>
            <p>{post.content}</p>
            <button type="button" onClick={() => setReplyTo(post.id)}>Reply</button>
          </article>)}
          {!posts.length && <p>No comments or feedback yet.</p>}
        </div>
        <form className={styles.postForm} onSubmit={submitPost}>
          {replyTo && <button type="button" onClick={() => setReplyTo(null)}>Cancel reply</button>}
          <select value={postType} onChange={(e) => setPostType(e.target.value)}>
            <option value="comment">Comment</option>
            <option value="feedback">Feedback</option>
          </select>
          <textarea required maxLength={10000} value={postContent}
            placeholder={replyTo ? "Write a reply" : "Write a comment or feedback"}
            onChange={(e) => setPostContent(e.target.value)} />
          <button type="submit">Post</button>
        </form>
      </section>}
      {mailFile && <div className={styles.modalOverlay}>
        <form className={styles.modal} onSubmit={sendMail}>
          <h3>Send drawing by mail</h3>
          <input type="email" required placeholder="Recipient email" value={recipient}
            onChange={(e) => setRecipient(e.target.value)} />
          <textarea placeholder="Message" value={mailMessage}
            onChange={(e) => setMailMessage(e.target.value)} />
          <button type="submit">Send</button>
          <button type="button" onClick={() => setMailFile(null)}>Cancel</button>
        </form>
      </div>}
    </div>
  );
};

export default RdsoDigitalLibrary;
