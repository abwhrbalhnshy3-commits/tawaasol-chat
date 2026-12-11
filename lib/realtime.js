// Shared realtime state so HTTP routes can push events to connected sockets.
let io = null;
const onlineUsers = new Map();

module.exports = {
  getIO: () => io,
  setIO: (instance) => { io = instance; },
  onlineUsers
};
