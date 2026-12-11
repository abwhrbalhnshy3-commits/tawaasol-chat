import { io } from 'socket.io-client';
import { getToken } from './api';

let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io({
      autoConnect: false,
      transports: ['websocket', 'polling'],
    });
  }
  return socket;
}

export function connectSocket() {
  const instance = getSocket();
  instance.auth = { token: getToken() };
  if (!instance.connected) instance.connect();
  return instance;
}

export function disconnectSocket() {
  if (socket && socket.connected) socket.disconnect();
}
