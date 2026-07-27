import WebTorrent, { Torrent, TorrentFile } from 'webtorrent';
import { ITorrentEngine, TorrentEngineStatus } from './ITorrentEngine.js';
import { parseMagnetURI } from '../../common/utils/magnet.js';
import { logger } from '../../common/logger/logger.js';
import { AppError } from '../../common/errors/AppError.js';

// Polyfill Buffer.from for uint8-util compatibility in Node 22+
const origBufferFrom = Buffer.from;
(Buffer as unknown as { from: (value: unknown, offset?: unknown, length?: unknown) => Buffer }).from = function (
  value: unknown,
  offset?: unknown,
  length?: unknown
): Buffer {
  if (value === undefined || value === null) {
    return origBufferFrom(new Uint8Array(0));
  }
  return (origBufferFrom as (v: unknown, o?: unknown, l?: unknown) => Buffer)(value, offset, length);
};

export class WebTorrentEngine implements ITorrentEngine {
  private client: WebTorrent;

  constructor() {
    this.client = new WebTorrent({
      dht: true,
      tracker: true,
    });
    logger.info('Initialized WebTorrent Engine core service');

    this.client.on('error', (err: Error) => {
      logger.error('WebTorrent Client Exception:', err);
    });
  }

  public async addMagnet(userId: string, magnetURI: string, downloadPath: string): Promise<TorrentEngineStatus> {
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
          } catch (addErr: unknown) {
            try {
              torrent = this.client.add(parsed.infoHash, { path: downloadPath });
            } catch (rawErr: unknown) {
              const msg = rawErr instanceof Error ? rawErr.message : 'Engine add error';
              logger.error('Client add exception:', rawErr);
              return reject(AppError.badRequest(`Failed to add magnet link: ${msg}`));
            }
          }
        }

        if (torrent) {
          if (parsed.trackers && parsed.trackers.length > 0 && typeof (torrent as unknown as { addTracker: (tr: string) => void }).addTracker === 'function') {
            for (const tr of parsed.trackers) {
              try {
                (torrent as unknown as { addTracker: (tr: string) => void }).addTracker(tr);
              } catch {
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
            torrent.on('error', (err: Error) => {
              logger.error(`Torrent Engine Error (${parsed.infoHash}):`, err);
            });
          }
        }

        const canonicalHash = (torrent && torrent.infoHash) ? torrent.infoHash : parsed.infoHash;
        const canonicalName = (torrent && torrent.name) ? torrent.name : parsed.name;

        resolve(this.formatStatus(torrent, canonicalHash, canonicalName));
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unknown torrent engine error';
        logger.error(`Add Magnet Exception (${magnetURI}):`, err);
        reject(AppError.badRequest(`Failed to parse magnet link: ${message}`));
      }
    });
  }

  public async addTorrentFile(userId: string, fileBuffer: Buffer, downloadPath: string): Promise<TorrentEngineStatus> {
    return new Promise((resolve, reject) => {
      try {
        let torrent: Torrent | null = null;
        try {
          torrent = this.client.add(fileBuffer, { path: downloadPath });
        } catch (addErr: unknown) {
          const msg = addErr instanceof Error ? addErr.message : 'Torrent file parsing failed';
          return reject(AppError.badRequest(`Failed to add .torrent file: ${msg}`));
        }

        if (torrent && typeof torrent.on === 'function') {
          torrent.on('wire', () => {
            logger.info(`Connected to P2P peer for ${torrent?.name}`);
          });
          torrent.on('error', (err: Error) => {
            logger.error('Torrent File Ingestion Error:', err);
          });
        }

        setTimeout(() => {
          const hash = (torrent && torrent.infoHash) ? torrent.infoHash : 'file_torrent';
          const name = (torrent && torrent.name) ? torrent.name : 'Uploaded Torrent File';
          resolve(this.formatStatus(torrent, hash, name));
        }, 200);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unknown torrent engine error';
        reject(AppError.badRequest(`Failed to parse .torrent file buffer: ${message}`));
      }
    });
  }

  public getStatus(infoHash: string): TorrentEngineStatus | null {
    try {
      if (!infoHash || infoHash === 'unknown') return null;
      const torrent = this.findTorrent(infoHash);
      if (!torrent) return null;
      return this.formatStatus(torrent, torrent.infoHash || infoHash, torrent.name);
    } catch {
      return null;
    }
  }

  public async pauseTorrent(infoHash: string): Promise<boolean> {
    try {
      const torrent = this.findTorrent(infoHash);
      if (torrent) {
        torrent.pause();
        return true;
      }
    } catch {
      // Ignore lookup errors
    }
    return false;
  }

  public async resumeTorrent(infoHash: string): Promise<boolean> {
    try {
      const torrent = this.findTorrent(infoHash);
      if (torrent) {
        torrent.resume();
        return true;
      }
    } catch {
      // Ignore lookup errors
    }
    return false;
  }

  public async removeTorrent(infoHash: string, deleteData = false): Promise<boolean> {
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
          this.client.remove(match, { destroyStore: deleteData }, (err?: Error | string) => {
            if (err) {
              logger.warn(`Notice while removing torrent ${infoHash}:`, err);
            } else {
              logger.info(`Removed torrent ${infoHash} (deleteData: ${deleteData})`);
            }
            resolve(true);
          });
        } catch (err) {
          logger.warn(`Synchronous remove exception caught for ${infoHash}:`, err);
          resolve(true);
        }
      } catch (err) {
        logger.warn(`Exception caught during removeTorrent ${infoHash}:`, err);
        resolve(true);
      }
    });
  }

  public getActiveTorrents(): TorrentEngineStatus[] {
    return this.client.torrents.map((torrent: Torrent) =>
      this.formatStatus(torrent, torrent.infoHash, torrent.name)
    );
  }

  private findTorrent(targetHashOrUri: string): Torrent | null {
    if (!targetHashOrUri) return null;
    const lowerTarget = targetHashOrUri.toLowerCase();

    for (const t of this.client.torrents) {
      if (
        (t.infoHash && t.infoHash.toLowerCase() === lowerTarget) ||
        (t.magnetURI && t.magnetURI.toLowerCase() === lowerTarget)
      ) {
        return t;
      }
    }
    return null;
  }

  private formatStatus(torrent: Torrent | null, fallbackHash: string, fallbackName: string): TorrentEngineStatus {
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
      ? torrent.files.map((file: TorrentFile) => ({
          name: file.name,
          path: file.path,
          sizeBytes: file.length,
        }))
      : [];

    let status: 'downloading' | 'completed' | 'paused' = 'downloading';
    if (torrent.done) {
      status = 'completed';
    } else if (torrent.paused) {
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
