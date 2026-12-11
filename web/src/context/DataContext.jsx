import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api';
import { connectSocket, disconnectSocket } from '../lib/socket';
import { useAuth } from './AuthContext';
import { useUI } from './UIContext';

const DataCtx = createContext(null);

export function DataProvider({ children }) {
  const { user } = useAuth();
  const { notifications } = useUI();
  const [chats, setChats] = useState([]);
  const [chatsLoading, setChatsLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [presence, setPresence] = useState({});
  const [socket, setSocket] = useState(null);
  const notificationsRef = useRef(notifications);

  useEffect(() => {
    notificationsRef.current = notifications;
  }, [notifications]);

  const refreshChats = useCallback(async () => {
    if (!user) return;
    try {
      const data = await api('/chats');
      setChats(data.chats);
    } catch (err) {
      if (err.status === 401) setChats([]);
    } finally {
      setChatsLoading(false);
    }
  }, [user]);

  const loadUsers = useCallback(async () => {
    if (!user) return [];
    const data = await api('/users');
    setUsers(data.users);
    return data.users;
  }, [user]);

  useEffect(() => {
    if (!user) {
      setChats([]);
      setUsers([]);
      setPresence({});
      setSocket(null);
      setChatsLoading(false);
      disconnectSocket();
      return undefined;
    }
    refreshChats();
    const instance = connectSocket();
    setSocket(instance);

    const onRefresh = () => refreshChats();
    const onPresence = ({ userId, online }) => {
      setPresence((prev) => ({ ...prev, [userId]: online }));
    };
    const onMessage = (payload) => {
      refreshChats();
      const message = payload && payload.message;
      const prefs = notificationsRef.current;
      if (!message || !prefs.messages) return;
      if (String(message.senderId) === String(user.id)) return;
      if (!document.hidden || typeof Notification === 'undefined') return;
      if (Notification.permission !== 'granted') return;
      try {
        new Notification(message.senderName || 'رسالة جديدة', {
          body: prefs.preview ? message.text || 'أرسل مرفقاً' : 'لديك رسالة جديدة',
          icon: '/icons/icon-192.png',
          tag: message.chatId,
        });
      } catch (err) {
        /* notifications may be blocked */
      }
    };

    instance.on('message:new', onMessage);
    instance.on('message:read', onRefresh);
    instance.on('chat:updated', onRefresh);
    instance.on('calls:updated', onRefresh);
    instance.on('presence', onPresence);

    return () => {
      instance.off('message:new', onMessage);
      instance.off('message:read', onRefresh);
      instance.off('chat:updated', onRefresh);
      instance.off('calls:updated', onRefresh);
      instance.off('presence', onPresence);
    };
  }, [user, refreshChats]);

  const usersById = useMemo(() => {
    const map = new Map();
    users.forEach((u) => map.set(String(u.id), u));
    chats.forEach((chat) => chat.members.forEach((m) => map.set(String(m.id), m)));
    if (user) map.set(String(user.id), user);
    return map;
  }, [users, chats, user]);

  const unreadTotal = useMemo(
    () => chats.filter((chat) => !chat.archived).reduce((sum, chat) => sum + (chat.unread || 0), 0),
    [chats]
  );

  const value = useMemo(
    () => ({
      chats,
      chatsLoading,
      refreshChats,
      users,
      loadUsers,
      presence,
      usersById,
      unreadTotal,
      socket,
      findUser: (id) => usersById.get(String(id)) || null,
      patchChatLocal: (id, patch) =>
        setChats((prev) => prev.map((chat) => (chat.id === id ? { ...chat, ...patch } : chat))),
    }),
    [chats, chatsLoading, refreshChats, users, loadUsers, presence, usersById, unreadTotal, socket]
  );

  return <DataCtx.Provider value={value}>{children}</DataCtx.Provider>;
}

export function useData() {
  const ctx = useContext(DataCtx);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
