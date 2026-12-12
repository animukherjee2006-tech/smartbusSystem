const { Server } = require('socket.io');
const env = require('../config/env');

let ioInstance = null;

const initSockets = (httpServer) => {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.clientUrl,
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
