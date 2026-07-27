import { Torrent } from './torrent.model.js';
import { logger } from '../../common/logger/logger.js';
export class TorrentQueueManager {
    static MAX_CONCURRENT_DOWNLOADS = 3;
    static async evaluateUserQueue(userId) {
        try {
            const activeCount = await Torrent.countDocuments({
                userId,
                status: 'downloading',
            });
            if (activeCount < this.MAX_CONCURRENT_DOWNLOADS) {
                const slotsAvailable = this.MAX_CONCURRENT_DOWNLOADS - activeCount;
                const queuedTorrents = await Torrent.find({
                    userId,
                    status: 'queued',
                })
                    .sort({ createdAt: 1 })
                    .limit(slotsAvailable);
                for (const torrentDoc of queuedTorrents) {
                    torrentDoc.status = 'downloading';
                    await torrentDoc.save();
                    logger.info(`Promoted queued torrent ${torrentDoc.name} (${torrentDoc._id}) to downloading state`);
                }
            }
        }
        catch (err) {
            logger.error('TorrentQueueManager evaluation exception:', err);
        }
    }
}
