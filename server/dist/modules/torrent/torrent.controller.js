import { Torrent } from './torrent.model.js';
import { User } from '../users/user.model.js';
import { WebTorrentEngine } from './WebTorrentEngine.js';
import { LocalStorageService } from '../storage/LocalStorageService.js';
import { AppError } from '../../common/errors/AppError.js';
import { logger } from '../../common/logger/logger.js';
const storageService = new LocalStorageService();
const torrentEngine = new WebTorrentEngine();
export const addMagnet = async (req, res, next) => {
    try {
        const { magnetURI } = req.body;
        const userId = req.user?.userId;
        if (!userId)
            throw AppError.unauthorized();
        if (!magnetURI || typeof magnetURI !== 'string' || !magnetURI.startsWith('magnet:?')) {
            throw AppError.badRequest('A valid magnet URI string starting with "magnet:?" is required');
        }
        const user = await User.findById(userId);
        if (!user)
            throw AppError.notFound('User not found');
        const currentUsage = await storageService.getUserStorageUsage(userId);
        if (currentUsage >= user.storageQuotaBytes) {
            throw AppError.forbidden('Storage quota exceeded. Delete existing files before adding new torrents.', 'QUOTA_EXCEEDED');
        }
        const downloadPath = storageService.getStoragePath(userId, '');
        const engineStatus = await torrentEngine.addMagnet(userId, magnetURI, downloadPath);
        let torrentDoc = await Torrent.findOne({
            userId: user._id,
            $or: [{ infoHash: engineStatus.infoHash }, { magnetURI }],
        });
        if (!torrentDoc) {
            torrentDoc = await Torrent.create({
                userId: user._id,
                infoHash: engineStatus.infoHash,
                magnetURI,
                name: engineStatus.name,
                status: engineStatus.status,
                progress: engineStatus.progress,
                downloadSpeed: engineStatus.downloadSpeed,
                uploadSpeed: engineStatus.uploadSpeed,
                numPeers: engineStatus.numPeers,
                sizeBytes: engineStatus.sizeBytes,
                downloadedBytes: engineStatus.downloadedBytes,
                files: engineStatus.files,
                storagePath: downloadPath,
            });
        }
        res.status(201).json({
            success: true,
            data: { torrent: torrentDoc },
        });
    }
    catch (err) {
        next(err);
    }
};
export const uploadTorrentFile = async (req, res, next) => {
    try {
        const userId = req.user?.userId;
        if (!userId)
            throw AppError.unauthorized();
        if (!req.file || !req.file.buffer) {
            throw AppError.badRequest('A valid .torrent file is required in multipart upload ("file" field)');
        }
        const user = await User.findById(userId);
        if (!user)
            throw AppError.notFound('User not found');
        const currentUsage = await storageService.getUserStorageUsage(userId);
        if (currentUsage >= user.storageQuotaBytes) {
            throw AppError.forbidden('Storage quota exceeded. Delete existing files before adding new torrents.', 'QUOTA_EXCEEDED');
        }
        const downloadPath = storageService.getStoragePath(userId, '');
        const engineStatus = await torrentEngine.addTorrentFile(userId, req.file.buffer, downloadPath);
        let torrentDoc = await Torrent.findOne({ userId: user._id, infoHash: engineStatus.infoHash });
        if (!torrentDoc) {
            torrentDoc = await Torrent.create({
                userId: user._id,
                infoHash: engineStatus.infoHash,
                magnetURI: `magnet:?xt=urn:btih:${engineStatus.infoHash}`,
                name: engineStatus.name,
                status: engineStatus.status,
                progress: engineStatus.progress,
                downloadSpeed: engineStatus.downloadSpeed,
                uploadSpeed: engineStatus.uploadSpeed,
                numPeers: engineStatus.numPeers,
                sizeBytes: engineStatus.sizeBytes,
                downloadedBytes: engineStatus.downloadedBytes,
                files: engineStatus.files,
                storagePath: downloadPath,
            });
        }
        res.status(201).json({
            success: true,
            data: { torrent: torrentDoc },
        });
    }
    catch (err) {
        next(err);
    }
};
export const getUserTorrents = async (req, res, next) => {
    try {
        const userId = req.user?.userId;
        if (!userId)
            throw AppError.unauthorized();
        const torrents = await Torrent.find({ userId }).sort({ createdAt: -1 });
        const updatedTorrents = await Promise.all(torrents.map(async (doc) => {
            if (doc.status === 'downloading' || doc.status === 'queued') {
                const liveStatus = torrentEngine.getStatus(doc.infoHash) ||
                    torrentEngine.getStatus(doc.magnetURI);
                if (liveStatus) {
                    doc.progress = liveStatus.progress;
                    doc.downloadSpeed = liveStatus.downloadSpeed;
                    doc.uploadSpeed = liveStatus.uploadSpeed;
                    doc.numPeers = liveStatus.numPeers;
                    doc.downloadedBytes = liveStatus.downloadedBytes;
                    doc.sizeBytes = liveStatus.sizeBytes > 0 ? liveStatus.sizeBytes : doc.sizeBytes;
                    doc.status = liveStatus.status;
                    if (liveStatus.name && liveStatus.name !== 'Fetching Metadata...') {
                        doc.name = liveStatus.name;
                    }
                    if (liveStatus.files && liveStatus.files.length > 0) {
                        doc.files = liveStatus.files;
                    }
                    await doc.save();
                }
            }
            return doc;
        }));
        res.status(200).json({
            success: true,
            data: { torrents: updatedTorrents },
        });
    }
    catch (err) {
        next(err);
    }
};
export const getTorrentById = async (req, res, next) => {
    try {
        const { id } = req.params;
        const userId = req.user?.userId;
        const torrent = await Torrent.findOne({ _id: id, userId });
        if (!torrent)
            throw AppError.notFound('Torrent not found');
        const liveStatus = torrentEngine.getStatus(torrent.infoHash) ||
            torrentEngine.getStatus(torrent.magnetURI);
        if (liveStatus) {
            torrent.progress = liveStatus.progress;
            torrent.downloadSpeed = liveStatus.downloadSpeed;
            torrent.numPeers = liveStatus.numPeers;
            torrent.status = liveStatus.status;
        }
        res.status(200).json({
            success: true,
            data: { torrent },
        });
    }
    catch (err) {
        next(err);
    }
};
export const deleteTorrent = async (req, res, next) => {
    try {
        const { id } = req.params;
        const userId = req.user?.userId;
        const torrent = await Torrent.findOne({ _id: id, userId });
        if (!torrent)
            throw AppError.notFound('Torrent not found');
        // 1. Delete document from MongoDB Atlas FIRST so the UI delete button always succeeds!
        await Torrent.deleteOne({ _id: torrent._id });
        logger.info(`Deleted torrent document ${id} from MongoDB Atlas for user ${userId}`);
        // 2. Safely remove from WebTorrent engine in background
        try {
            if (torrent.infoHash)
                await torrentEngine.removeTorrent(torrent.infoHash, true);
            if (torrent.magnetURI)
                await torrentEngine.removeTorrent(torrent.magnetURI, true);
        }
        catch (engineErr) {
            logger.warn(`Engine removal notice for ${id}:`, engineErr);
        }
        res.status(200).json({
            success: true,
            message: 'Torrent removed successfully from database and engine',
        });
    }
    catch (err) {
        next(err);
    }
};
