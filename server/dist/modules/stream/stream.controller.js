import fs from 'fs';
import path from 'path';
import { Torrent } from '../torrent/torrent.model.js';
import { LocalStorageService } from '../storage/LocalStorageService.js';
import { AppError } from '../../common/errors/AppError.js';
import { verifyAccessToken } from '../auth/jwt.js';
const storageService = new LocalStorageService();
const MIME_TYPES = {
    '.mp4': 'video/mp4',
    '.mkv': 'video/x-matroska',
    '.webm': 'video/webm',
    '.avi': 'video/x-msvideo',
    '.mov': 'video/quicktime',
    '.mp3': 'audio/mpeg',
    '.m4a': 'audio/mp4',
    '.aac': 'audio/aac',
    '.ogg': 'audio/ogg',
    '.wav': 'audio/wav',
    '.flac': 'audio/flac',
};
export const streamFile = async (req, res, next) => {
    try {
        const { torrentId, fileIndex } = req.params;
        let userId = req.user?.userId;
        // Support token in query parameter for native HTML5 video/audio src tags
        if (!userId && req.query.token && typeof req.query.token === 'string') {
            try {
                const decoded = verifyAccessToken(req.query.token);
                userId = decoded.userId;
            }
            catch {
                throw AppError.unauthorized('Invalid stream access token');
            }
        }
        if (!userId)
            throw AppError.unauthorized('Authentication token required for streaming');
        const torrent = await Torrent.findOne({ _id: torrentId, userId });
        if (!torrent)
            throw AppError.notFound('Torrent document not found');
        const index = parseInt(fileIndex || '0', 10);
        const fileMetadata = torrent.files && torrent.files[index];
        const filename = fileMetadata ? fileMetadata.name : torrent.name;
        const filePath = storageService.getStoragePath(userId, filename);
        if (!fs.existsSync(filePath)) {
            throw AppError.notFound(`Media file not found on disk: ${filename}`);
        }
        const stat = fs.statSync(filePath);
        const fileSize = stat.size;
        const ext = path.extname(filePath).toLowerCase();
        const mimeType = MIME_TYPES[ext] || 'application/octet-stream';
        const range = req.headers.range;
        if (range) {
            const parts = range.replace(/bytes=/, '').split('-');
            const start = parseInt(parts[0], 10);
            const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
            const chunkSize = end - start + 1;
            const fileStream = fs.createReadStream(filePath, { start, end });
            res.writeHead(206, {
                'Content-Range': `bytes ${start}-${end}/${fileSize}`,
                'Accept-Ranges': 'bytes',
                'Content-Length': chunkSize,
                'Content-Type': mimeType,
            });
            fileStream.pipe(res);
        }
        else {
            res.writeHead(200, {
                'Content-Length': fileSize,
                'Content-Type': mimeType,
            });
            fs.createReadStream(filePath).pipe(res);
        }
    }
    catch (err) {
        next(err);
    }
};
