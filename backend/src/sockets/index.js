const { Server } = require('socket.io');
const env = require('../config/env');

let ioInstance = null;

const initSockets = (httpServer) => {
  const envOrigins = String(env.clientUrl || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const allowedOrigins = Array.from(
    new Set([
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'https://smartbussystem-6zch.onrender.com',
      ...envOrigins,
    ])
  );

  ioInstance = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  ioInstance.on('connection', (socket) => {
    socket.on('trip:join', (tripId) => {
      if (tripId) {
        socket.join(`trip:${tripId}`);
      }
    });

    socket.on('trip:leave', (tripId) => {
      if (tripId) {
        socket.leave(`trip:${tripId}`);
      }
    });

    socket.on('bus:join', (busId) => {
      if (busId) {
        socket.join(`bus:${busId}`);
      }
    });
  });

  return ioInstance;
};

const getIO = () => ioInstance;

module.exports = { initSockets, getIO };
