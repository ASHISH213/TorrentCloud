import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import { MediaPlayerModal } from './MediaPlayerModal';
import { FileBrowserModal, TorrentFileItem } from './FileBrowserModal';
import { Link2, Download, Trash2, ArrowDown, ArrowUp, Users, RefreshCw, Zap, Upload, FileText, Play, Folder } from 'lucide-react';

export interface TorrentItem {
  _id: string;
  infoHash: string;
  name: string;
  status: 'queued' | 'downloading' | 'paused' | 'completed' | 'error';
  progress: number;
  downloadSpeed: number;
  uploadSpeed: number;
  numPeers: number;
  sizeBytes: number;
  downloadedBytes: number;
  files?: TorrentFileItem[];
  createdAt: string;
}

const PRESET_UBUNTU_ISO = 'magnet:?xt=urn:btih:073b648c697858c287955519119616259e847703&dn=ubuntu-24.04-live-server-amd64.iso';

export const Dashboard: React.FC = () => {
  const { token } = useAuth();
  const [magnetURI, setMagnetURI] = useState<string>('');
  const [torrents, setTorrents] = useState<TorrentItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Active Modals State
  const [activeMedia, setActiveMedia] = useState<{ title: string; streamUrl: string; isAudio: boolean } | null>(null);
  const [activeBrowserTorrent, setActiveBrowserTorrent] = useState<TorrentItem | null>(null);

  const fetchTorrents = useCallback(async () => {
    if (!token) return;
    try {
      const res = await apiRequest<{ torrents: TorrentItem[] }>('/torrents', { method: 'GET' }, token);
      setTorrents(res.torrents);
    } catch (err) {
      console.error('Fetch torrents error:', err);
    }
  }, [token]);

  useEffect(() => {
    fetchTorrents();
    const interval = setInterval(fetchTorrents, 3000);
    return () => clearInterval(interval);
  }, [fetchTorrents]);

  const handleAddMagnet = async (uriToAdd?: string) => {
    const targetMagnet = uriToAdd || magnetURI;
    if (!targetMagnet) return;

    setError('');
    setIsSubmitting(true);
    try {
      await apiRequest('/torrents/magnet', {
        method: 'POST',
        body: JSON.stringify({ magnetURI: targetMagnet }),
      }, token);
      setMagnetURI('');
      fetchTorrents();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to add magnet link');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!file || !file.name.endsWith('.torrent')) {
      setError('Only .torrent files are supported');
      return;
    }

    setError('');
    setIsSubmitting(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('http://localhost:5000/api/v1/torrents/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error?.message || 'Failed to upload torrent file');
      }

      fetchTorrents();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to upload .torrent file');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/torrents/${id}`, { method: 'DELETE' }, token);
      fetchTorrents();
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  const handlePlayMedia = (torrent: TorrentItem, fileIndex = 0, fileNameOverride?: string) => {
    const streamUrl = `http://localhost:5000/api/v1/stream/${torrent._id}/${fileIndex}?token=${token}`;
    const nameToTest = (fileNameOverride || torrent.name).toLowerCase();
    const isAudio = nameToTest.endsWith('.mp3') || nameToTest.endsWith('.m4a') || nameToTest.endsWith('.aac') || nameToTest.endsWith('.flac');
    setActiveMedia({
      title: fileNameOverride || torrent.name,
      streamUrl,
      isAudio,
    });
  };

  const formatSpeed = (bytesPerSec: number): string => {
    if (bytesPerSec === 0) return '0 B/s';
    const k = 1024;
    const sizes = ['B/s', 'KB/s', 'MB/s', 'GB/s'];
    const i = Math.floor(Math.log(bytesPerSec) / Math.log(k));
    return parseFloat((bytesPerSec / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Media Player Streaming Modal */}
      {activeMedia && (
        <MediaPlayerModal
          title={activeMedia.title}
          streamUrl={activeMedia.streamUrl}
          isAudio={activeMedia.isAudio}
          onClose={() => setActiveMedia(null)}
        />
      )}

      {/* File Tree Browser Modal */}
      {activeBrowserTorrent && (
        <FileBrowserModal
          torrentId={activeBrowserTorrent._id}
          torrentName={activeBrowserTorrent.name}
          files={activeBrowserTorrent.files || []}
          token={token || ''}
          onClose={() => setActiveBrowserTorrent(null)}
          onStreamFile={(idx, name) => handlePlayMedia(activeBrowserTorrent, idx, name)}
        />
      )}

      {/* Magnet Link & .torrent File Ingestion Panel */}
      <div className="glass-panel" style={{ padding: '28px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Link2 size={20} color="#00f2fe" />
          <span>Add Torrent via Magnet Link or .torrent File</span>
        </h2>

        {error && (
          <div style={{ background: 'rgba(255, 82, 82, 0.1)', border: '1px solid #ff5252', color: '#ff5252', padding: '12px', borderRadius: '10px', fontSize: '14px', marginBottom: '16px' }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
          <input
            type="text"
            placeholder="Paste magnet:?xt=urn:btih:... link here"
            value={magnetURI}
            onChange={(e) => setMagnetURI(e.target.value)}
          />
          <button
            onClick={() => handleAddMagnet()}
            disabled={isSubmitting || !magnetURI}
            className="glow-btn"
            style={{ display: 'flex', alignItems: 'center', gap: '8px', whiteSpace: 'nowrap' }}
          >
            <Download size={18} />
            <span>{isSubmitting ? 'Adding...' : 'Download Cloud'}</span>
          </button>
        </div>

        {/* .torrent File Dropzone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
              handleFileUpload(e.dataTransfer.files[0]);
            }
          }}
          style={{
            border: `2px dashed ${isDragging ? '#00f2fe' : 'rgba(255, 255, 255, 0.15)'}`,
            background: isDragging ? 'rgba(0, 242, 254, 0.05)' : 'rgba(10, 15, 26, 0.4)',
            padding: '24px',
            borderRadius: '12px',
            textAlign: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            marginBottom: '16px',
          }}
          onClick={() => {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.torrent';
            input.onchange = (e: Event) => {
              const target = e.target as HTMLInputElement;
              if (target.files && target.files[0]) {
                handleFileUpload(target.files[0]);
              }
            };
            input.click();
          }}
        >
          <Upload size={28} color={isDragging ? '#00f2fe' : '#94a3b8'} style={{ marginBottom: '8px' }} />
          <div style={{ fontSize: '14px', color: '#f1f5f9', fontWeight: '500' }}>
            Drag & drop a <span style={{ color: '#00f2fe' }}>.torrent file</span> here or click to browse
          </div>
          <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px' }}>
            Supports standard BitTorrent files up to 10 MB
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '13px', color: '#94a3b8' }}>
          <Zap size={16} color="#00f2fe" />
          <span>Test Preset:</span>
          <button
            onClick={() => handleAddMagnet(PRESET_UBUNTU_ISO)}
            style={{ background: 'rgba(0, 242, 254, 0.1)', border: '1px solid rgba(0, 242, 254, 0.3)', color: '#00f2fe', padding: '4px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' }}
          >
            + Ubuntu 24.04 ISO Magnet
          </button>
        </div>
      </div>

      {/* Active Torrents List */}
      <div className="glass-panel" style={{ padding: '28px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '700' }}>Active Cloud Downloads</h2>
          <button onClick={fetchTorrents} style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <RefreshCw size={16} />
            <span>Refresh</span>
          </button>
        </div>

        {torrents.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 0', color: '#94a3b8' }}>
            <FileText size={48} color="rgba(255,255,255,0.1)" style={{ marginBottom: '12px' }} />
            <p>No active torrent downloads. Paste a magnet link or drop a .torrent file above to start downloading.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {torrents.map((t) => (
              <div key={t._id} style={{ background: 'rgba(10, 15, 26, 0.5)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '4px' }}>{t.name}</h3>
                      {t.status === 'queued' && (
                        <span style={{ background: 'rgba(255, 170, 0, 0.2)', border: '1px solid #ffaa00', color: '#ffaa00', fontSize: '11px', padding: '2px 8px', borderRadius: '4px' }}>
                          QUEUED
                        </span>
                      )}
                    </div>
                    <span style={{ fontSize: '12px', color: '#94a3b8' }}>InfoHash: {t.infoHash}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      onClick={() => setActiveBrowserTorrent(t)}
                      style={{
                        background: 'rgba(255, 255, 255, 0.08)',
                        border: '1px solid rgba(255, 255, 255, 0.15)',
                        color: '#f1f5f9',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontSize: '13px',
                      }}
                    >
                      <Folder size={14} />
                      <span>Browse Files</span>
                    </button>
                    <button
                      onClick={() => handlePlayMedia(t)}
                      style={{
                        background: 'rgba(0, 242, 254, 0.15)',
                        border: '1px solid rgba(0, 242, 254, 0.4)',
                        color: '#00f2fe',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontSize: '13px',
                        fontWeight: '600',
                      }}
                    >
                      <Play size={14} />
                      <span>Stream Media</span>
                    </button>
                    <button onClick={() => handleDelete(t._id)} style={{ background: 'transparent', border: 'none', color: '#ff5252', cursor: 'pointer', padding: '6px' }}>
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden', marginBottom: '12px' }}>
                  <div
                    style={{
                      width: `${Math.min(100, Math.round(t.progress * 100))}%`,
                      height: '100%',
                      background: t.status === 'completed' ? 'linear-gradient(90deg, #00e676, #00f2fe)' : 'linear-gradient(90deg, #00f2fe, #7f00ff)',
                      transition: 'width 0.4s ease',
                    }}
                  />
                </div>

                {/* Stats Metrics Footer */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', color: '#94a3b8' }}>
                  <div style={{ display: 'flex', gap: '20px' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <ArrowDown size={14} color="#00f2fe" /> {formatSpeed(t.downloadSpeed)}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <ArrowUp size={14} color="#7f00ff" /> {formatSpeed(t.uploadSpeed)}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Users size={14} color="#00e676" /> {t.numPeers} peers
                    </span>
                  </div>

                  <div>
                    {formatBytes(t.downloadedBytes)} / {formatBytes(t.sizeBytes)} ({Math.round(t.progress * 100)}%)
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
