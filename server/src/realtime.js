let io = null;
const online = new Map();

function setIO(instance) {
  io = instance;
}

function addOnline(userId) {
  const key = String(userId);
  online.set(key, (online.get(key) || 0) + 1);
}

function removeOnline(userId) {
  const key = String(userId);
  const count = (online.get(key) || 1) - 1;
  if (count <= 0) online.delete(key);
  else online.set(key, count);
}

function isOnline(userId) {
  return online.has(String(userId));
}

function toUser(userId, event, payload) {
  if (io) io.to(`u:${String(userId)}`).emit(event, payload);
}

function toChat(chatId, event, payload) {
  if (io) io.to(`c:${String(chatId)}`).emit(event, payload);
}

function broadcast(event, payload) {
  if (io) io.emit(event, payload);
}

function broadcastPresence(userId, lastSeen) {
  if (io) {
    io.emit('presence', {
      userId: String(userId),
      online: isOnline(userId),
      lastSeen: lastSeen || new Date(),
    });
  }
}

module.exports = {
  setIO,
  addOnline,
  removeOnline,
  isOnline,
  toUser,
  toChat,
  broadcast,
  broadcastPresence,
};
