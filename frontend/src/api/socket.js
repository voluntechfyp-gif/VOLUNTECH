import { io } from 'socket.io-client';

const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:5000';

let socket = null;

/**
 * Singleton Socket.io client connector for VOLUNTECH
 */
export function getSocket() {
  if (!socket) {
    socket = io(WS_URL, {
      withCredentials: true,
      autoConnect: false,
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });
  }
  return socket;
}

/**
 * Connect to Socket.io server
 */
export function connectSocket() {
  const s = getSocket();
  if (!s.connected) {
    s.connect();
  }
  return s;
}

/**
 * Disconnect Socket.io server
 */
export function disconnectSocket() {
  if (socket && socket.connected) {
    socket.disconnect();
  }
}

/**
 * Join an event room for live attendance updates
 */
export function joinEventRoom(eventId) {
  const s = getSocket();
  if (s.connected && eventId) {
    s.emit('join:event', { eventId });
  }
}

/**
 * Leave an event room
 */
export function leaveEventRoom(eventId) {
  const s = getSocket();
  if (s.connected && eventId) {
    s.emit('leave:event', { eventId });
  }
}
