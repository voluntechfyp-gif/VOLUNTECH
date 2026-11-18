const { Server } = require('socket.io');
const logger = require('../utils/logger');

/**
 * Initializes Socket.io on the given HTTP server.
 * Sets up the 'attendance' namespace with room-based broadcasting.
 *
 * Clients join a room by emitting:
 *   socket.emit('join:event', { eventId: '...' })
 *
 * They receive updates via:
 *   socket.on('attendance:update', (data) => { ... })
 *
 * @param {import('http').Server} httpServer - The Node HTTP server instance
 * @param {import('express').Application} app - The Express app (to store io reference)
 * @returns {Server} The Socket.io server instance
 */
function initSocketIO(httpServer, app) {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Store the io instance on the Express app so controllers can access it
  app.set('io', io);

  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.id}`);

    // ── Join an event room ──────────────────────────────────
    socket.on('join:event', ({ eventId }) => {
      if (!eventId) return;
      const room = `event:${eventId}`;
      socket.join(room);
      logger.info(`Socket ${socket.id} joined room ${room}`);

      // Notify the room that someone is watching
      io.to(room).emit('viewer:count', {
        eventId,
        viewers: io.sockets.adapter.rooms.get(room)?.size || 0,
      });
    });

    // ── Leave an event room ─────────────────────────────────
    socket.on('leave:event', ({ eventId }) => {
      if (!eventId) return;
      const room = `event:${eventId}`;
      socket.leave(room);
      logger.info(`Socket ${socket.id} left room ${room}`);

      io.to(room).emit('viewer:count', {
        eventId,
        viewers: io.sockets.adapter.rooms.get(room)?.size || 0,
      });
    });

    // ── Disconnect ──────────────────────────────────────────
    socket.on('disconnect', (reason) => {
      logger.info(`Socket disconnected: ${socket.id} (${reason})`);
    });
  });

  logger.info('Socket.io server initialized');
  return io;
}

module.exports = { initSocketIO };
