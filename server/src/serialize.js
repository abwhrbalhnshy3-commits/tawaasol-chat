const realtime = require('./realtime');

function publicUser(user) {
  if (!user) return null;
  const doc = user.name !== undefined ? user : null;
  const id = String(user._id || user.id || user);
  if (!doc) return { id, name: '', phone: '', about: '', avatar: '', lastSeen: null, online: realtime.isOnline(id) };
  return {
    id,
    name: doc.name || '',
    phone: doc.phone || '',
    about: doc.about || '',
    avatar: doc.avatar || '',
    lastSeen: doc.lastSeen || null,
    online: realtime.isOnline(id),
  };
}

function messageForClient(message) {
  const deleted = !!message.deletedForEveryone;
  return {
    id: String(message._id),
    chatId: String(message.chatId),
    senderId: String(message.senderId),
    senderName: message.senderName || '',
    type: message.type,
    text: deleted ? '' : message.text || '',
    mediaUrl: deleted ? '' : message.mediaUrl || '',
    duration: message.duration || 0,
    replyTo: message.replyTo && message.replyTo.id ? message.replyTo : null,
    reactions: (message.reactions || []).map((r) => ({ userId: String(r.userId), emoji: r.emoji })),
    readBy: (message.readBy || []).map(String),
    deleted,
    createdAt: message.createdAt,
  };
}

function chatForUser(chat, meId, extra = {}) {
  const me = String(meId);
  const members = (chat.members || []).map((m) => publicUser(m));
  return {
    id: String(chat._id),
    type: chat.type,
    name: chat.type === 'group' ? chat.name || 'مجموعة' : '',
    avatar: chat.type === 'group' ? chat.avatar || '' : '',
    members,
    pinned: (chat.pinnedBy || []).some((id) => String(id) === me),
    muted: (chat.mutedBy || []).some((id) => String(id) === me),
    archived: (chat.archivedBy || []).some((id) => String(id) === me),
    createdAt: chat.createdAt,
    updatedAt: chat.lastMessageAt || chat.createdAt,
    unread: extra.unread || 0,
    lastMessage: extra.lastMessage || null,
  };
}

function otherMember(chat, meId) {
  return (chat.members || []).find((m) => String(m._id || m) !== String(meId)) || null;
}

module.exports = { publicUser, messageForClient, chatForUser, otherMember };
