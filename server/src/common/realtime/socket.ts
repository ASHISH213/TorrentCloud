import { Server as HTTPServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { verifyAccessToken } from '../../modules/auth/jwt.js';
import { logger } from '../logger/logger.js';

let io: SocketIOServer | null = null;

export const initSocketGateway = (httpServer: HTTPServer): SocketIOServer => {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  // JWT Middleware Authentication for WebSocket Handshake
  io.use((socket: Socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token || typeof token !== 'string') {
      return next(new Error('Authentication token missing for WebSocket gateway'));
    }

    try {
      const decoded = verifyAccessToken(token);
      (socket as unknown as { userId: string }).userId = decoded.userId;
      next();
    } catch {
      next(new Error('Invalid or expired WebSocket token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const userId = (socket as unknown as { userId: string }).userId;
    const roomName = `user:${userId}`;

    socket.join(roomName);
    logger.info(`WebSocket client connected: ${socket.id} (Joined room: ${roomName})`);

    socket.on('disconnect', () => {
      logger.info(`WebSocket client disconnected: ${socket.id}`);
    });
  });

  return io;
};

export const broadcastTorrentProgress = (userId: string, torrentData: unknown): void => {
  if (io) {
    io.to(`user:${userId}`).emit('torrent:progress', torrentData);
  }
};

export const broadcastTorrentCompleted = (userId: string, torrentData: unknown): void => {
  if (io) {
    io.to(`user:${userId}`).emit('torrent:completed', torrentData);
  }
};
