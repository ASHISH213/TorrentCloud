import { Schema, model } from 'mongoose';
const torrentFileSchema = new Schema({
    name: { type: String, required: true },
    path: { type: String, required: true },
    sizeBytes: { type: Number, required: true, default: 0 },
});
const torrentSchema = new Schema({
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
}, {
    timestamps: true,
});
export const Torrent = model('Torrent', torrentSchema);
