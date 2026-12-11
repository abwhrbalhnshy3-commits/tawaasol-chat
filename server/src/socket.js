const { Chat, User } = require('./models');
const realtime = require('./realtime');
const { verifySocketToken } = require('./auth');

function attachSocket(io) {
  io.use(async (socket, next) => {
    try {
      const token = (socket.handshake.auth && socket.handshake.auth.token) || socket.handshake.query.token;
      if (!token) return next(new Error('unauthorized'));
      const uid = verifySocketToken(token);
      const user = await User.findById(uid);
      if (!user) return next(new Error('unauthorized'));
      socket.data.uid = String(user._id);
      socket.data.name = user.name;
      return next();
    } catch (err) {
      return next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const uid = socket.data.uid;
    socket.join(`u:${uid}`);
    realtime.addOnline(uid);
    realtime.broadcastPresence(uid);

    socket.on('chat:join', async (chatId) => {
      try {
        const isMember = await Chat.exists({ _id: chatId, members: uid });
        if (isMember) socket.join(`c:${chatId}`);
      } catch (err) {
        /* ignore invalid chat id */
      }
    });

    socket.on('typing', ({ chatId, typing } = {}) => {
      if (!chatId) return;
      socket.to(`c:${chatId}`).emit('typing', {
        chatId,
        userId: uid,
        name: socket.data.name,
        typing: !!typing,
      });
    });

    socket.on('call:signal', ({ to, type, payload } = {}) => {
      if (!to || !type) return;
      realtime.toUser(to, 'call:signal', {
        from: uid,
        fromName: socket.data.name,
        type,
        payload: payload || {},
      });
    });

    socket.on('disconnect', async () => {
      realtime.removeOnline(uid);
      try {
        const user = await User.findByIdAndUpdate(uid, { lastSeen: new Date() }, { new: true });
        realtime.broadcastPresence(uid, user ? user.lastSeen : undefined);
      } catch (err) {
        realtime.broadcastPresence(uid);
      }
    });
  });
}

module.exports = { attachSocket };
