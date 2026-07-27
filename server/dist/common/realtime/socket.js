import { Server as SocketIOServer } from 'socket.io';
import { verifyAccessToken } from '../../modules/auth/jwt.js';
import { logger } from '../logger/logger.js';
let io = null;
export const initSocketGateway = (httpServer) => {
    io = new SocketIOServer(httpServer, {
        cors: {
            origin: '*',
            methods: ['GET', 'POST'],
        },
    });
    // JWT Middleware Authentication for WebSocket Handshake
    io.use((socket, next) => {
        const token = socket.handshake.auth?.token || socket.handshake.query?.token;
        if (!token || typeof token !== 'string') {
            return next(new Error('Authentication token missing for WebSocket gateway'));
        }
        try {
            const decoded = verifyAccessToken(token);
            socket.userId = decoded.userId;
            next();
        }
        catch {
            next(new Error('Invalid or expired WebSocket token'));
        }
    });
    io.on('connection', (socket) => {
        const userId = socket.userId;
        const roomName = `user:${userId}`;
        socket.join(roomName);
        logger.info(`WebSocket client connected: ${socket.id} (Joined room: ${roomName})`);
        socket.on('disconnect', () => {
            logger.info(`WebSocket client disconnected: ${socket.id}`);
        });
    });
    return io;
};
export const broadcastTorrentProgress = (userId, torrentData) => {
    if (io) {
        io.to(`user:${userId}`).emit('torrent:progress', torrentData);
    }
};
export const broadcastTorrentCompleted = (userId, torrentData) => {
    if (io) {
        io.to(`user:${userId}`).emit('torrent:completed', torrentData);
    }
};
