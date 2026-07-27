import { Schema, model, Document, Types } from 'mongoose';

export interface ITorrentFile {
  name: string;
  path: string;
  sizeBytes: number;
}

export interface ITorrent extends Document {
  userId: Types.ObjectId;
  infoHash: string;
  magnetURI: string;
  name: string;
  status: 'queued' | 'downloading' | 'paused' | 'completed' | 'error';
  progress: number;
  downloadSpeed: number;
  uploadSpeed: number;
  numPeers: number;
  sizeBytes: number;
  downloadedBytes: number;
  files: ITorrentFile[];
  storagePath: string;
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

const torrentFileSchema = new Schema<ITorrentFile>({
  name: { type: String, required: true },
  path: { type: String, required: true },
  sizeBytes: { type: Number, required: true, default: 0 },
});

const torrentSchema = new Schema<ITorrent>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    infoHash: { type: String, required: true, index: true },
    magnetURI: { type: String, required: true },
    name: { type: String, required: true, default: 'Fetching Metadata...' },
    status: {
      type: String,
      enum: ['queued', 'downloading', 'paused', 'completed', 'error'],
      default: 'queued',
    },
    progress: { type: Number, default: 0 },
    downloadSpeed: { type: Number, default: 0 },
    uploadSpeed: { type: Number, default: 0 },
    numPeers: { type: Number, default: 0 },
    sizeBytes: { type: Number, default: 0 },
    downloadedBytes: { type: Number, default: 0 },
    files: [torrentFileSchema],
    storagePath: { type: String, default: '' },
    errorMessage: { type: String },
  },
  {
    timestamps: true,
  }
);

export const Torrent = model<ITorrent>('Torrent', torrentSchema);
