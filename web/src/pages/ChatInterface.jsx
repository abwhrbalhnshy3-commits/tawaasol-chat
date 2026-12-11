import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, uploadFile } from '../lib/api.js';
import { connectSocket } from '../lib/socket.js';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from '../components/Avatar.jsx';
import Icon from '../components/Icon.jsx';
import { clock, dayLabel, timeAgo, formatBytes, isImage } from '../lib/format.js';

export default function ChatInterface() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const activeId = params.get('user') || '';

  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [contact, setContact] = useState(null);
  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [loadingThread, setLoadingThread] = useState(false);

  const bodyRef = useRef(null);
  const fileRef = useRef(null);

  const refreshRail = () => api('/api/conversations').then(setConversations).catch(() => {});

  useEffect(() => { refreshRail(); }, []);

  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      setContact(null);
      return undefined;
    }
    let active = true;
    setLoadingThread(true);
    setError('');
    Promise.all([
      api(`/api/conversations/${encodeURIComponent(activeId)}/messages`),
      api('/api/contacts')
    ])
      .then(([thread, contacts]) => {
        if (!active) return;
        setMessages(thread);
        setContact(contacts.find((c) => c.userId === activeId) || { userId: activeId, displayName: activeId, status: '' });
        api(`/api/conversations/${encodeURIComponent(activeId)}/read`, { method: 'POST' }).catch(() => {});
      })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoadingThread(false); });
    return () => { active = false; };
  }, [activeId]);

  // Live updates for the open conversation
  useEffect(() => {
    const socket = connectSocket();
    socket.on('receive_message', (message) => {
      if (message.senderId === activeId && message.receiverId === user.userId) {
        setMessages((prev) => [...prev, message]);
      }
      refreshRail();
    });
    return () => socket.disconnect();
  }, [activeId, user.userId]);

  useEffect(() => {
    const el = bodyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, activeId]);

  function openChat(userId) {
    setParams({ user: userId });
  }

  async function send(event) {
    event.preventDefault();
    if (!activeId || sending) return;
    const content = text.trim();
    if (!content && !attachment) return;
    setSending(true);
    setError('');
    try {
      const saved = await api(`/api/conversations/${encodeURIComponent(activeId)}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content, attachments: attachment ? [attachment] : [] })
      });
      setMessages((prev) => [...prev, saved]);
      setText('');
      setAttachment(null);
      refreshRail();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  async function pickFile(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    try {
      setAttachment(await uploadFile(file));
    } catch (err) {
      setError(err.message);
    }
  }

  const needle = query.trim().toLowerCase();
  const rail = conversations.filter((c) =>
    !needle || (c.displayName || c.userId).toLowerCase().includes(needle)
  );

  let lastDay = '';

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Chat</h1>
          <p className="sub">Send messages and review the conversation history with a contact.</p>
        </div>
      </div>

      <div className={`chat ${activeId ? 'picking' : ''}`}>
        <div className="chat-rail">
          <div className="chat-rail-head">
            <div className="search">
              <span className="search-icon"><Icon name="search" size={16} /></span>
              <input
                className="input"
                placeholder="Search chats"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search chats"
              />
            </div>
          </div>
          <div className="chat-rail-list">
            {rail.length === 0 ? (
              <p className="hint" style={{ padding: 14 }}>No conversations yet. <Link to="/contacts">Start one from your contacts.</Link></p>
            ) : rail.map((chat) => (
              <button
                key={chat.userId}
                className="row"
                onClick={() => openChat(chat.userId)}
                style={chat.userId === activeId ? { background: 'var(--accent-soft)' } : undefined}
              >
                <Avatar name={chat.displayName} id={chat.userId} size="sm" />
                <div className="row-main">
                  <div className="row-title">{chat.displayName}</div>
                  <div className="row-sub">{chat.lastMessage || 'No messages yet'}</div>
                </div>
                <div className="row-side">
                  <span className="time">{timeAgo(chat.lastMessageAt)}</span>
                  {chat.unread > 0 && <span className="badge">{chat.unread}</span>}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="thread">
          {!activeId ? (
            <div className="thread-empty">
              <div className="empty-icon" style={{ margin: '0 auto 10px' }}><Icon name="message" size={24} /></div>
              <h3 style={{ marginBottom: 4 }}>Select a conversation</h3>
              <p>Choose a chat on the left, or start a new one from your contacts.</p>
            </div>
          ) : (
            <>
              <div className="thread-head">
                <button className="btn ghost sm" onClick={() => setParams({})} aria-label="Back to chats">
                  <Icon name="close" size={16} />
                </button>
                <Avatar name={contact?.displayName || activeId} id={activeId} size="sm" />
                <div className="row-main">
                  <div className="row-title">{contact?.displayName || activeId}</div>
                  <div className="row-sub">{contact?.status || 'Contact'}</div>
                </div>
              </div>

              <div className="thread-body" ref={bodyRef}>
                {loadingThread ? (
                  <div className="thread-empty">Loading messages…</div>
                ) : messages.length === 0 ? (
                  <div className="thread-empty">
                    <h3 style={{ marginBottom: 4 }}>No messages yet</h3>
                    <p>Say hello to {contact?.displayName || activeId}.</p>
                  </div>
                ) : messages.map((message) => {
                  const mine = message.senderId === user.userId;
                  const day = dayLabel(message.timestamp);
                  const showDay = day !== lastDay;
                  if (showDay) lastDay = day;
                  return (
                    <div key={message._id} style={{ display: 'contents' }}>
                      {showDay && (
                        <div style={{ alignSelf: 'center', fontSize: 11.5, color: 'var(--muted)', background: '#f2f4f8', padding: '3px 10px', borderRadius: 999, margin: '4px 0' }}>
                          {day}
                        </div>
                      )}
                      <div className={`bubble ${mine ? 'mine' : ''}`}>
                        {message.content}
                        {(message.attachments || []).map((file) => (
                          isImage(file.mime) ? (
                            <a key={file.url} href={file.url} target="_blank" rel="noreferrer">
                              <img className="att-img" src={file.url} alt={file.name} />
                            </a>
                          ) : (
                            <a className="att" key={file.url} href={file.url} target="_blank" rel="noreferrer">
                              {file.name} · {formatBytes(file.size)}
                            </a>
                          )
                        ))}
                        <div className="meta">{clock(message.timestamp)}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {error && <div className="alert error" style={{ margin: '0 12px 10px' }}>{error}</div>}
              {attachment && (
                <div className="attach-preview">
                  <Icon name="file" size={15} />
                  <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{attachment.name} · {formatBytes(attachment.size)}</span>
                  <button className="btn ghost sm" onClick={() => setAttachment(null)} aria-label="Remove attachment">
                    <Icon name="close" size={14} />
                  </button>
                </div>
              )}

              <form className="composer" onSubmit={send}>
                <input type="file" ref={fileRef} onChange={pickFile} style={{ display: 'none' }} />
                <button type="button" className="icon-btn" onClick={() => fileRef.current && fileRef.current.click()} aria-label="Attach a file">
                  <Icon name="paperclip" size={18} />
                </button>
                <textarea
                  className="textarea"
                  rows={1}
                  placeholder="Write a message"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      send(e);
                    }
                  }}
                  aria-label="Message"
                />
                <button type="submit" className="btn primary" disabled={sending || (!text.trim() && !attachment)}>
                  <Icon name="send" size={16} /> Send
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </>
  );
}
