import React, { useEffect, useRef, useState } from "react";
import { API } from "../api";
import { formatDateShort } from "../utils/helpers";

export function ChatDrawer({ appId, title, user, onClose, toast }) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const listRef = useRef(null);

  async function loadMessages() {
    try {
      const res = await API.getMessages(appId);
      setMessages(res.messages || []);
    } catch (err) {
      toast(err.message, "error");
      onClose();
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setLoading(true);
    loadMessages();
  }, [appId]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages]);

  async function handleSend(e) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    try {
      await API.sendMessage(appId, body);
      setText("");
      await loadMessages();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  return (
    <div>
      <div className="drawer-header">
        <div>
          <span className="badge badge-teal">Direct Application Thread</span>
          <h3 style={{ margin: "6px 0 0" }}>{title}</h3>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>

      {loading ? (
        <div style={{ padding: 32, textAlign: "center", color: "var(--text-muted)" }}>
          Loading conversation...
        </div>
      ) : (
        <>
          <div className="msg-list" ref={listRef}>
            {messages.length === 0 ? (
              <div
                style={{
                  textAlign: "center",
                  color: "var(--text-muted)",
                  padding: 24,
                  fontSize: 13,
                }}
              >
                No messages yet. Start the conversation below.
              </div>
            ) : (
              messages.map((m) => {
                const mine = m.sender_id === user?.id;
                return (
                  <div key={m.id} className={`msg-bubble ${mine ? "mine" : ""}`}>
                    <div className="msg-meta">
                      {m.sender_name} ({m.sender_role}) · {formatDateShort(m.created_at)}
                    </div>
                    <div>{m.body}</div>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleSend} style={{ display: "flex", gap: 8 }}>
            <input
              className="input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write a message..."
              required
            />
            <button type="submit" className="btn btn-primary">
              Send
            </button>
          </form>
        </>
      )}
    </div>
  );
}
