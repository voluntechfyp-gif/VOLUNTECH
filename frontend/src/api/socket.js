import { io } from 'socket.io-client';

const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:5000';

let socket = null;
const subscribedEventRooms = new Set();

/**
 * Singleton Socket.io client connector for VOLUNTECH.
 * Maintains automatic room re-subscription across connects and reconnects
 * so event attendance updates arrive in <1.5s without page reloads.
 */
export function getSocket() {
  if (!socket) {
    socket = io(WS_URL, {
      withCredentials: true,
      autoConnect: false,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 800,
      auth: (cb) => {
        try {
          cb({ token: localStorage.getItem('accessToken') || null });
        } catch {
          cb({ token: null });
        }
      },
    });

    // Automatically replay room joins when socket establishes or recovers connection
    socket.on('connect', () => {
      subscribedEventRooms.forEach((eventId) => {
        socket.emit('join:event', { eventId });
      });
    });
  }
  return socket;
}

/**
 * Connect to Socket.io server cleanly
 */
export function connectSocket() {
  const s = getSocket();
  if (!s.connected) {
    s.connect();
  }
  return s;
}

/**
 * Disconnect Socket.io server and clear tracked rooms
 */
export function disconnectSocket() {
  subscribedEventRooms.clear();
  if (socket && socket.connected) {
    socket.disconnect();
  }
}

/**
 * Join a single event room (queued automatically if socket is still connecting)
 */
export function joinEventRoom(eventId) {
  if (!eventId) return;
  const normalized = String(eventId);
  subscribedEventRooms.add(normalized);

  const s = getSocket();
  if (s.connected) {
    s.emit('join:event', { eventId: normalized });
  } else {
    s.connect();
  }
}

/**
 * Join multiple event rooms simultaneously (e.g., NGO Dashboard monitoring all active events)
 */
export function joinEventRooms(eventIds = []) {
  if (!Array.isArray(eventIds)) return;
  eventIds.forEach((id) => joinEventRoom(id));
}

/**
 * Leave a single event room
 */
export function leaveEventRoom(eventId) {
  if (!eventId) return;
  const normalized = String(eventId);
  subscribedEventRooms.delete(normalized);

  if (socket && socket.connected) {
    socket.emit('leave:event', { eventId: normalized });
  }
}

/**
 * Leave multiple event rooms simultaneously
 */
export function leaveEventRooms(eventIds = []) {
  if (!Array.isArray(eventIds)) return;
  eventIds.forEach((id) => leaveEventRoom(id));
}

/**
 * Inspect currently registered room IDs (useful for diagnostics & tests)
 */
export function getSubscribedEventRooms() {
  return Array.from(subscribedEventRooms);
}
