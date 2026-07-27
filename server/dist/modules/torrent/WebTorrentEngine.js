import WebTorrent from 'webtorrent';
import { parseMagnetURI } from '../../common/utils/magnet.js';
import { logger } from '../../common/logger/logger.js';
import { AppError } from '../../common/errors/AppError.js';
// Polyfill Buffer.from for uint8-util compatibility in Node 22+
const origBufferFrom = Buffer.from;
Buffer.from = function (value, offset, length) {
    if (value === undefined || value === null) {
        return origBufferFrom(new Uint8Array(0));
    }
    return origBufferFrom(value, offset, length);
};
export class WebTorrentEngine {
    client;
    constructor() {
        this.client = new WebTorrent({
            dht: true,
            tracker: true,
        });
        logger.info('Initialized WebTorrent Engine core service');
        this.client.on('error', (err) => {
            logger.error('WebTorrent Client Exception:', err);
        });
    }
    async addMagnet(userId, magnetURI, downloadPath) {
        return new Promise((resolve, reject) => {
            try {
                const parsed = parseMagnetURI(magnetURI);
                if (!parsed.infoHash) {
                    return reject(AppError.badRequest('Invalid magnet URI: Missing infoHash (xt=urn:btih:)'));
                }
                const minimalMagnet = `magnet:?xt=urn:btih:${parsed.infoHash}`;
                let torrent = this.findTorrent(parsed.infoHash);
                if (!torrent) {
                    try {
                        torrent = this.client.add(minimalMagnet, { path: downloadPath });
                    }
                    catch (addErr) {
                        try {
                            torrent = this.client.add(parsed.infoHash, { path: downloadPath });
                        }
                        catch (rawErr) {
                            const msg = rawErr instanceof Error ? rawErr.message : 'Engine add error';
                            logger.error('Client add exception:', rawErr);
                            return reject(AppError.badRequest(`Failed to add magnet link: ${msg}`));
                        }
                    }
                }
                if (torrent) {
                    if (parsed.trackers && parsed.trackers.length > 0 && typeof torrent.addTracker === 'function') {
                        for (const tr of parsed.trackers) {
                            try {
                                torrent.addTracker(tr);
                            }
                            catch {
                                // Ignore tracker addition errors
                            }
                        }
                    }
                    if (typeof torrent.on === 'function') {
                        torrent.on('infoHash', () => {
                            logger.info(`Resolved infoHash: ${torrent?.infoHash}`);
                        });
                        torrent.on('metadata', () => {
                            logger.info(`Fetched metadata for ${torrent?.name} (${torrent?.infoHash})`);
                        });
                        torrent.on('wire', () => {
                            logger.info(`Connected to P2P peer for ${torrent?.name} (Peers: ${torrent?.numPeers})`);
                        });
                        torrent.on('download', (bytes) => {
                            logger.debug(`Downloaded ${bytes} bytes for ${torrent?.name} (Progress: ${Math.round((torrent?.progress || 0) * 100)}%)`);
                        });
                        torrent.on('done', () => {
                            logger.info(`Completed torrent download: ${torrent?.name}`);
                        });
                        torrent.on('error', (err) => {
                            logger.error(`Torrent Engine Error (${parsed.infoHash}):`, err);
                        });
                    }
                }
                const canonicalHash = (torrent && torrent.infoHash) ? torrent.infoHash : parsed.infoHash;
                const canonicalName = (torrent && torrent.name) ? torrent.name : parsed.name;
                resolve(this.formatStatus(torrent, canonicalHash, canonicalName));
            }
            catch (err) {
                const message = err instanceof Error ? err.message : 'Unknown torrent engine error';
                logger.error(`Add Magnet Exception (${magnetURI}):`, err);
                reject(AppError.badRequest(`Failed to parse magnet link: ${message}`));
            }
        });
    }
    async addTorrentFile(userId, fileBuffer, downloadPath) {
        return new Promise((resolve, reject) => {
            try {
                let torrent = null;
                try {
                    torrent = this.client.add(fileBuffer, { path: downloadPath });
                }
                catch (addErr) {
                    const msg = addErr instanceof Error ? addErr.message : 'Torrent file parsing failed';
                    return reject(AppError.badRequest(`Failed to add .torrent file: ${msg}`));
                }
                if (torrent && typeof torrent.on === 'function') {
                    torrent.on('wire', () => {
                        logger.info(`Connected to P2P peer for ${torrent?.name}`);
                    });
                    torrent.on('error', (err) => {
                        logger.error('Torrent File Ingestion Error:', err);
                    });
                }
                setTimeout(() => {
                    const hash = (torrent && torrent.infoHash) ? torrent.infoHash : 'file_torrent';
                    const name = (torrent && torrent.name) ? torrent.name : 'Uploaded Torrent File';
                    resolve(this.formatStatus(torrent, hash, name));
                }, 200);
            }
            catch (err) {
                const message = err instanceof Error ? err.message : 'Unknown torrent engine error';
                reject(AppError.badRequest(`Failed to parse .torrent file buffer: ${message}`));
            }
        });
    }
    getStatus(infoHash) {
        try {
            if (!infoHash || infoHash === 'unknown')
                return null;
            const torrent = this.findTorrent(infoHash);
            if (!torrent)
                return null;
            return this.formatStatus(torrent, torrent.infoHash || infoHash, torrent.name);
        }
        catch {
            return null;
        }
    }
    async pauseTorrent(infoHash) {
        try {
            const torrent = this.findTorrent(infoHash);
            if (torrent) {
                torrent.pause();
                return true;
            }
        }
        catch {
            // Ignore lookup errors
        }
        return false;
    }
    async resumeTorrent(infoHash) {
        try {
            const torrent = this.findTorrent(infoHash);
            if (torrent) {
                torrent.resume();
                return true;
            }
        }
        catch {
            // Ignore lookup errors
        }
        return false;
    }
    async removeTorrent(infoHash, deleteData = false) {
        return new Promise((resolve) => {
            try {
                if (!infoHash || infoHash === 'unknown' || typeof infoHash !== 'string') {
                    resolve(true);
                    return;
                }
                const match = this.findTorrent(infoHash);
                if (!match) {
                    resolve(true);
                    return;
                }
                try {
                    this.client.remove(match, { destroyStore: deleteData }, (err) => {
                        if (err) {
                            logger.warn(`Notice while removing torrent ${infoHash}:`, err);
                        }
                        else {
                            logger.info(`Removed torrent ${infoHash} (deleteData: ${deleteData})`);
                        }
                        resolve(true);
                    });
                }
                catch (err) {
                    logger.warn(`Synchronous remove exception caught for ${infoHash}:`, err);
                    resolve(true);
                }
            }
            catch (err) {
                logger.warn(`Exception caught during removeTorrent ${infoHash}:`, err);
                resolve(true);
            }
        });
    }
    getActiveTorrents() {
        return this.client.torrents.map((torrent) => this.formatStatus(torrent, torrent.infoHash, torrent.name));
    }
    findTorrent(targetHashOrUri) {
        if (!targetHashOrUri)
            return null;
        const lowerTarget = targetHashOrUri.toLowerCase();
        for (const t of this.client.torrents) {
            if ((t.infoHash && t.infoHash.toLowerCase() === lowerTarget) ||
                (t.magnetURI && t.magnetURI.toLowerCase() === lowerTarget)) {
                return t;
            }
        }
        return null;
    }
    formatStatus(torrent, fallbackHash, fallbackName) {
        if (!torrent) {
            return {
                infoHash: fallbackHash,
                name: fallbackName || 'Fetching Metadata...',
                progress: 0,
                downloadSpeed: 0,
                uploadSpeed: 0,
                numPeers: 0,
                sizeBytes: 0,
                downloadedBytes: 0,
                status: 'downloading',
                files: [],
            };
        }
        const files = torrent.files
            ? torrent.files.map((file) => ({
                name: file.name,
                path: file.path,
                sizeBytes: file.length,
            }))
            : [];
        let status = 'downloading';
        if (torrent.done) {
            status = 'completed';
        }
        else if (torrent.paused) {
            status = 'paused';
        }
        return {
            infoHash: torrent.infoHash || fallbackHash,
            name: torrent.name || fallbackName || 'Fetching Metadata...',
            progress: torrent.progress || 0,
            downloadSpeed: torrent.downloadSpeed || 0,
            uploadSpeed: torrent.uploadSpeed || 0,
            numPeers: torrent.numPeers || 0,
            sizeBytes: torrent.length || 0,
            downloadedBytes: torrent.downloaded || 0,
            status,
            files,
        };
    }
}
