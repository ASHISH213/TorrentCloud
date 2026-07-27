import { Router } from 'express';
import multer from 'multer';
import { addMagnet, uploadTorrentFile, getUserTorrents, getTorrentById, deleteTorrent } from './torrent.controller.js';
import { authenticateToken } from '../../common/middleware/auth.js';
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB limit for .torrent files
});
export const torrentRouter = Router();
torrentRouter.use(authenticateToken);
torrentRouter.post('/magnet', addMagnet);
torrentRouter.post('/upload', upload.single('file'), uploadTorrentFile);
torrentRouter.get('/', getUserTorrents);
torrentRouter.get('/:id', getTorrentById);
torrentRouter.delete('/:id', deleteTorrent);
