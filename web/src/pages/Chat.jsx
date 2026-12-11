import { Fragment, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  BellOff,
  BellRing,
  Copy,
  CornerUpLeft,
  Info,
  LogOut,
  MessageCircle,
  MoreVertical,
  Phone,
  Pin,
  PinOff,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import Avatar from '../components/Avatar';
import Composer from '../components/Composer';
import EmptyState from '../components/EmptyState';
import MessageBubble from '../components/MessageBubble';
import { Sheet, SheetItem } from '../components/Sheet';
import { useAuth } from '../context/AuthContext';
import { useCall } from '../context/CallContext';
import { useData } from '../context/DataContext';
import { api, uploadFile } from '../lib/api';
import { dayDiff, dayLabel, lastSeenLabel } from '../lib/time';

const QUICK_REACTIONS = ['❤️', '😂', '👍', '😮', '😢', '🙏'];

export default function Chat() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, refreshChats, presence } = useData();
  const { startCall } = useCall();

  const [chat, setChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [actionMessage, setActionMessage] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [image, setImage] = useState(null);
  const [typingName, setTypingName] = useState('');
  const [toast, setToast] = useState('');

  const listRef = useRef(null);
  const typingTimer = useRef(null);
  const lastTypingAt = useRef(0);
  const toastTimer = useRef(null);

  const other = chat && chat.type === 'direct' ? chat.members.find((m) => String(m.id) !== String(user.id)) : null;
  const title = chat ? (chat.type === 'group' ? chat.name : other ? other.name : 'محادثة') : '';
  const online = other ? presence[String(other.id)] ?? other.online : false;
  const subtitle = !chat
    ? ''
    : typingName
    ? 'يكتب الآن…'
    : chat.type === 'group'
    ? `${chat.members.length} أعضاء`
    : online
    ? 'متصل الآن'
    : lastSeenLabel(other && other.lastSeen);

  const showToast = (message) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2600);
  };

  const markRead = () => {
    api(`/chats/${id}/read`, { method: 'POST' })
      .then(() => refreshChats())
      .catch(() => {});
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([api(`/chats/${id}`), api(`/chats/${id}/messages`)])
      .then(([chatData, messageData]) => {
        if (!active) return;
        setChat(chatData.chat);
        setMessages(messageData.messages);
      })
      .catch((err) => {
        if (active) setError(err.message || 'تعذّر فتح المحادثة');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (chat) markRead();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chat && chat.id, messages.length]);

  useEffect(() => {
    const element = listRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages.length, loading]);

  useEffect(() => {
    if (!socket || !chat) return undefined;
    socket.emit('chat:join', chat.id);

    const onNew = (payload) => {
      const message = payload && payload.message;
      if (!message || String(message.chatId) !== String(chat.id)) return;
      setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
      if (String(message.senderId) !== String(user.id)) {
        api(`/chats/${chat.id}/read`, { method: 'POST' }).catch(() => {});
      }
      refreshChats();
    };
    const onRead = ({ chatId, userId }) => {
      if (String(chatId) !== String(chat.id)) return;
      setMessages((prev) =>
        prev.map((m) =>
          String(m.senderId) === String(user.id) && !m.readBy.includes(userId) ? { ...m, readBy: [...m.readBy, userId] } : m
        )
      );
    };
    const onDeleted = ({ chatId, messageId, forEveryone }) => {
      if (String(chatId) !== String(chat.id)) return;
      if (forEveryone) {
        setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, deleted: true, text: '', mediaUrl: '' } : m)));
      } else {
        setMessages((prev) => prev.filter((m) => m.id !== messageId));
      }
    };
    const onReaction = ({ chatId, messageId, reactions }) => {
      if (String(chatId) !== String(chat.id)) return;
      setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, reactions } : m)));
    };
    const onTyping = ({ chatId, userId, name, typing }) => {
      if (String(chatId) !== String(chat.id) || String(userId) === String(user.id)) return;
      if (typingTimer.current) clearTimeout(typingTimer.current);
      setTypingName(typing ? name || 'أحد الأعضاء' : '');
      if (typing) {
        typingTimer.current = setTimeout(() => setTypingName(''), 3200);
      }
    };

    socket.on('message:new', onNew);
    socket.on('message:read', onRead);
    socket.on('message:deleted', onDeleted);
    socket.on('message:reaction', onReaction);
    socket.on('typing', onTyping);

    return () => {
      socket.off('message:new', onNew);
      socket.off('message:read', onRead);
      socket.off('message:deleted', onDeleted);
      socket.off('message:reaction', onReaction);
      socket.off('typing', onTyping);
      if (typingTimer.current) clearTimeout(typingTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, chat && chat.id]);

  const appendMessage = (message) => {
    setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
  };

  const sendText = async (text) => {
    try {
      const body = { type: 'text', text };
      if (replyTo) body.replyToId = replyTo.id;
      const data = await api(`/chats/${id}/messages`, { method: 'POST', body });
      appendMessage(data.message);
      setReplyTo(null);
      if (socket) socket.emit('typing', { chatId: id, typing: false });
      refreshChats();
    } catch (err) {
      showToast(err.message || 'تعذّر إرسال الرسالة');
    }
  };

  const sendFile = async (file) => {
    const uploaded = await uploadFile(file);
    const type = file.type && file.type.startsWith('video') ? 'video' : 'image';
    const body = { type, mediaUrl: uploaded.url };
    if (replyTo) body.replyToId = replyTo.id;
    const data = await api(`/chats/${id}/messages`, { method: 'POST', body });
    appendMessage(data.message);
    setReplyTo(null);
    refreshChats();
  };

  const sendAudio = async (blob, seconds) => {
    const file = new File([blob], `voice-${Date.now()}.webm`, { type: blob.type || 'audio/webm' });
    const uploaded = await uploadFile(file);
    const body = { type: 'audio', mediaUrl: uploaded.url, duration: seconds };
    if (replyTo) body.replyToId = replyTo.id;
    const data = await api(`/chats/${id}/messages`, { method: 'POST', body });
    appendMessage(data.message);
    setReplyTo(null);
    refreshChats();
  };

  const react = async (message, emoji) => {
    setActionMessage(null);
    try {
      const data = await api(`/messages/${message.id}/reactions`, { method: 'POST', body: { emoji } });
      setMessages((prev) => prev.map((m) => (m.id === message.id ? data.message : m)));
    } catch (err) {
      showToast(err.message);
    }
  };

  const deleteMessage = async (message, everyone) => {
    setActionMessage(null);
    try {
      await api(`/messages/${message.id}${everyone ? '?everyone=1' : ''}`, { method: 'DELETE' });
      if (everyone) {
        setMessages((prev) => prev.map((m) => (m.id === message.id ? { ...m, deleted: true, text: '', mediaUrl: '' } : m)));
      } else {
        setMessages((prev) => prev.filter((m) => m.id !== message.id));
      }
      refreshChats();
    } catch (err) {
      showToast(err.message);
    }
  };

  const copyText = async (message) => {
    setActionMessage(null);
    try {
      await navigator.clipboard.writeText(message.text || '');
      showToast('تم نسخ النص');
    } catch (err) {
      showToast('تعذّر النسخ');
    }
  };

  const toggleFlag = async (key) => {
    setMenuOpen(false);
    try {
      const data = await api(`/chats/${id}`, { method: 'PATCH', body: { [key]: !chat[key] } });
      setChat((prev) => ({ ...prev, ...data.chat }));
      refreshChats();
    } catch (err) {
      showToast(err.message);
    }
  };

  const leaveGroup = async () => {
    setMenuOpen(false);
    try {
      await api(`/chats/${id}/leave`, { method: 'POST' });
      refreshChats();
      navigate('/', { replace: true });
    } catch (err) {
      showToast(err.message);
    }
  };

  const call = async (type) => {
    if (!other) return;
    try {
      await startCall(other, type);
    } catch (err) {
      showToast(err.message || 'تعذّر بدء المكالمة');
    }
  };

  const emitTyping = () => {
    if (!socket || !chat) return;
    const now = Date.now();
    if (now - lastTypingAt.current < 1600) return;
    lastTypingAt.current = now;
    socket.emit('typing', { chatId: chat.id, typing: true });
  };

  let lastDay = null;
  let previousSender = null;

  return (
    <div className="app-frame">
      <header className="header-gradient sticky top-0 z-30 flex items-center gap-1 px-2 py-2 shadow-sm">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition active:scale-95 hover:bg-white/10"
          aria-label="رجوع"
        >
          <ArrowRight size={22} />
        </button>
        <button type="button" onClick={() => setInfoOpen(true)} className="flex min-w-0 flex-1 items-center gap-2.5 text-start">
          <Avatar user={chat ? (chat.type === 'group' ? { name: title, avatar: chat.avatar } : other) : { name: '…' }} size={40} showOnline={chat && chat.type === 'direct'} />
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-extrabold leading-tight">{title || '…'}</span>
            <span className={`block truncate text-[11px] ${typingName ? 'font-bold text-white' : 'opacity-80'}`}>{subtitle}</span>
          </span>
        </button>
        {chat && chat.type === 'direct' ? (
          <>
            <button
              type="button"
              onClick={() => call('audio')}
              className="flex h-10 w-10 items-center justify-center rounded-full transition active:scale-95 hover:bg-white/10"
              aria-label="مكالمة صوتية"
            >
              <Phone size={19} />
            </button>
            <button
              type="button"
              onClick={() => call('video')}
              className="flex h-10 w-10 items-center justify-center rounded-full transition active:scale-95 hover:bg-white/10"
              aria-label="مكالمة فيديو"
            >
              <Video size={20} />
            </button>
          </>
        ) : null}
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className="flex h-10 w-10 items-center justify-center rounded-full transition active:scale-95 hover:bg-white/10"
          aria-label="خيارات المحادثة"
        >
          <MoreVertical size={20} />
        </button>
      </header>

      <main ref={listRef} className="chat-wallpaper flex-1 overflow-y-auto py-2.5">
        {loading ? (
          <div className="flex h-full items-center justify-center text-[13px] font-semibold text-muted">جارٍ تحميل الرسائل…</div>
        ) : error ? (
          <EmptyState
            icon={MessageCircle}
            title="تعذّر فتح المحادثة"
            text={error}
            action={
              <button type="button" onClick={() => navigate('/')} className="btn btn-ghost text-[13px]">
                العودة للمحادثات
              </button>
            }
          />
        ) : messages.length ? (
          messages.map((message, index) => {
            const diff = dayDiff(message.createdAt);
            const showDate = diff !== lastDay;
            lastDay = diff;
            const mine = String(message.senderId) === String(user.id);
            const showSender = chat.type === 'group' && !mine && (showDate || previousSender !== String(message.senderId));
            previousSender = String(message.senderId);
            return (
              <Fragment key={message.id}>
                {showDate ? (
                  <div className="flex justify-center py-2.5">
                    <span className="date-chip">{dayLabel(message.createdAt)}</span>
                  </div>
                ) : null}
                <MessageBubble
                  message={message}
                  mine={mine}
                  meId={user.id}
                  senderName={message.senderName}
                  showSender={showSender}
                  onLongPress={setActionMessage}
                  onOpenImage={setImage}
                />
              </Fragment>
            );
          })
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-surface/70 text-accent shadow-sm">
              <MessageCircle size={30} strokeWidth={1.6} />
            </div>
            <p className="text-[13px] font-semibold text-muted">لا توجد رسائل بعد — أرسل أول رسالة 👋</p>
          </div>
        )}
        <div className="h-2" />
      </main>

      <Composer
        onSend={sendText}
        onSendFile={sendFile}
        onSendAudio={sendAudio}
        onTyping={emitTyping}
        replyTo={replyTo}
        onCancelReply={() => setReplyTo(null)}
      />

      <Sheet open={!!actionMessage} onClose={() => setActionMessage(null)} title="خيارات الرسالة">
        <div className="mb-1 flex items-center justify-around border-b border-line pb-3">
          {QUICK_REACTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => react(actionMessage, emoji)}
              className="flex h-11 w-11 items-center justify-center rounded-full text-2xl transition hover:bg-surface2 active:scale-90"
            >
              {emoji}
            </button>
          ))}
        </div>
        <SheetItem
          icon={CornerUpLeft}
          label="رد"
          onClick={() => {
            const message = actionMessage;
            setActionMessage(null);
            setReplyTo({
              id: message.id,
              name: String(message.senderId) === String(user.id) ? 'أنت' : message.senderName || 'مستخدم',
              text: message.text || (message.type === 'image' ? 'صورة' : message.type === 'audio' ? 'رسالة صوتية' : ''),
            });
          }}
        />
        {actionMessage && actionMessage.text ? <SheetItem icon={Copy} label="نسخ النص" onClick={() => copyText(actionMessage)} /> : null}
        <SheetItem icon={Trash2} label="حذف من عندي" danger onClick={() => deleteMessage(actionMessage, false)} />
        {actionMessage && String(actionMessage.senderId) === String(user.id) ? (
          <SheetItem icon={Trash2} label="حذف للجميع" danger onClick={() => deleteMessage(actionMessage, true)} />
        ) : null}
      </Sheet>

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} title={title}>
        <SheetItem
          icon={chat && chat.pinned ? PinOff : Pin}
          label={chat && chat.pinned ? 'إلغاء التثبيت' : 'تثبيت المحادثة'}
          onClick={() => toggleFlag('pinned')}
        />
        <SheetItem
          icon={chat && chat.muted ? BellRing : BellOff}
          label={chat && chat.muted ? 'إلغاء الكتم' : 'كتم الإشعارات'}
          onClick={() => toggleFlag('muted')}
        />
        <SheetItem
          icon={Info}
          label="معلومات المحادثة"
          onClick={() => {
            setMenuOpen(false);
            setInfoOpen(true);
          }}
        />
        {chat && chat.type === 'group' ? <SheetItem icon={LogOut} label="مغادرة المجموعة" danger onClick={leaveGroup} /> : null}
      </Sheet>

      <Sheet open={infoOpen} onClose={() => setInfoOpen(false)} title="معلومات المحادثة">
        {chat ? (
          <div className="px-2">
            <div className="mb-3 flex flex-col items-center gap-2 py-3">
              <Avatar user={chat.type === 'group' ? { name: title, avatar: chat.avatar } : other} size={84} />
              <div className="text-[17px] font-extrabold">{title}</div>
              <div className="text-[12px] text-muted">
                {chat.type === 'group' ? `مجموعة • ${chat.members.length} أعضاء` : other ? (other.online ? 'متصل الآن' : lastSeenLabel(other.lastSeen)) : ''}
              </div>
              {chat.type === 'direct' && other ? <div className="text-[12px] text-muted" dir="ltr">{other.phone}</div> : null}
            </div>
            <div className="section-title mb-1">الأعضاء</div>
            <div className="mb-2 divide-y divide-line/60 overflow-hidden rounded-2xl border border-line">
              {chat.members.map((member) => (
                <div key={member.id} className="flex items-center gap-3 px-3 py-2.5">
                  <Avatar user={member} size={38} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13.5px] font-bold">
                      {member.name} {String(member.id) === String(user.id) ? '(أنت)' : ''}
                    </div>
                    <div className="truncate text-[11.5px] text-muted">{member.about || 'متاح'}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </Sheet>

      {image ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/92 fade-in" onClick={() => setImage(null)}>
          <button type="button" className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white" aria-label="إغلاق">
            <X size={20} />
          </button>
          <img src={image} alt="صورة" className="max-h-[85vh] max-w-[92vw] rounded-2xl object-contain" />
        </div>
      ) : null}

      {toast ? (
        <div className="pointer-events-none fixed bottom-24 left-1/2 z-[75] -translate-x-1/2 rounded-full bg-black/80 px-4 py-2 text-[12.5px] font-semibold text-white fade-in">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
