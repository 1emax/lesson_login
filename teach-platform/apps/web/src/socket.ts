import { io, Socket } from 'socket.io-client';

// Assuming the NestJS backend WebSocket Gateway runs on the same domain or port 3000 locally
export const socket: Socket = io('http://localhost:3000', {
  autoConnect: false, // We'll connect manually when the user logs in
  transports: ['websocket'],
});
