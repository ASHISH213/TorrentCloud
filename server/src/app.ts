import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import { globalErrorHandler } from './common/errors/errorHandler.js';
import { logger } from './common/logger/logger.js';
import { authRouter } from './modules/auth/auth.router.js';
import { torrentRouter } from './modules/torrent/torrent.router.js';
import { streamRouter } from './modules/stream/stream.router.js';
import { connectDatabase } from './config/database.js';

export const createApp = (): Express => {
  const app: Express = express();

  // Connect Database
  connectDatabase();

  // Core Middlewares
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Request logger middleware
  app.use((req: Request, _res: Response, next) => {
    logger.info(`${req.method} ${req.originalUrl}`);
    next();
  });

  // Healthcheck Endpoint
  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({
      status: 'OK',
      timestamp: new Date().toISOString(),
      service: 'TorrentCloud Backend',
    });
  });

  // API Version 1 Routers
  const apiV1Router = express.Router();
  apiV1Router.use('/auth', authRouter);
  apiV1Router.use('/torrents', torrentRouter);
  apiV1Router.use('/stream', streamRouter);

  app.use('/api/v1', apiV1Router);

  // Global Error Handler
  app.use(globalErrorHandler);

  return app;
};
