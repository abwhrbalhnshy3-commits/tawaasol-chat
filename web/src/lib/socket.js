import { io } from 'socket.io-client';
import { getAccessToken } from './api';

// Same-origin connection: Vite proxies /socket.io to the API service.
export function connectSocket() {
  return io('/', {
    auth: { token: getAccessToken() },
    transports: ['websocket', 'polling']
  });
}
