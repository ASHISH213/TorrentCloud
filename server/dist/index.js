import http from 'http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './common/logger/logger.js';
import { initSocketGateway } from './common/realtime/socket.js';
// Catch uncaught exceptions to prevent process crash
process.on('uncaughtException', (err) => {
    logger.error('Uncaught Exception caught:', err);
});
// Catch unhandled promise rejections
process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled Rejection caught:', reason);
});
const app = createApp();
const httpServer = http.createServer(app);
// Initialize Real-time Socket.IO Gateway
initSocketGateway(httpServer);
httpServer.listen(env.PORT, () => {
    logger.info('================================================');
    logger.info(`TorrentCloud Backend running on port ${env.PORT}`);
    logger.info(`Environment: ${env.NODE_ENV}`);
    logger.info(`Health check: http://localhost:${env.PORT}/health`);
    logger.info(`API Base: http://localhost:${env.PORT}/api/v1`);
    logger.info('================================================');
});
