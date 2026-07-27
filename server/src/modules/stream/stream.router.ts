import { Router } from 'express';
import { streamFile } from './stream.controller.js';

export const streamRouter = Router();

streamRouter.get('/:torrentId/:fileIndex?', streamFile);
