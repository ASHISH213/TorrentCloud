export interface TorrentEngineStatus {
  infoHash: string;
  name: string;
  progress: number;
  downloadSpeed: number;
  uploadSpeed: number;
  numPeers: number;
  sizeBytes: number;
  downloadedBytes: number;
  status: 'queued' | 'downloading' | 'paused' | 'completed' | 'error';
  files: Array<{ name: string; path: string; sizeBytes: number }>;
  errorMessage?: string;
}

export interface ITorrentEngine {
  addMagnet(userId: string, magnetURI: string, downloadPath: string): Promise<TorrentEngineStatus>;
  addTorrentFile(userId: string, fileBuffer: Buffer, downloadPath: string): Promise<TorrentEngineStatus>;
  getStatus(infoHash: string): TorrentEngineStatus | null;
  pauseTorrent(infoHash: string): Promise<boolean>;
  resumeTorrent(infoHash: string): Promise<boolean>;
  removeTorrent(infoHash: string, deleteData?: boolean): Promise<boolean>;
  getActiveTorrents(): TorrentEngineStatus[];
}
