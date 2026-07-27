import React from 'react';
import { X, Folder, File, Play, Download } from 'lucide-react';

export interface TorrentFileItem {
  name: string;
  path: string;
  sizeBytes: number;
}

interface FileBrowserModalProps {
  torrentId: string;
  torrentName: string;
  files: TorrentFileItem[];
  token: string;
  onClose: () => void;
  onStreamFile: (fileIndex: number, fileName: string) => void;
}

export const FileBrowserModal: React.FC<FileBrowserModalProps> = ({
  torrentId,
  torrentName,
  files,
  token,
  onClose,
  onStreamFile,
}) => {
  const formatBytes = (bytes: number): string => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.85)',
        backdropFilter: 'blur(8px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}
    >
      <div
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '720px',
          padding: '24px',
          maxHeight: '80vh',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Folder size={22} color="#00f2fe" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#f1f5f9' }}>{torrentName}</h3>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '6px' }}
          >
            <X size={24} />
          </button>
        </div>

        <div style={{ fontSize: '13px', color: '#94a3b8' }}>
          {files.length} {files.length === 1 ? 'file' : 'files'} included in this torrent payload
        </div>

        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', paddingRight: '4px' }}>
          {files.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px 0', color: '#94a3b8' }}>
              Fetching file tree metadata...
            </div>
          ) : (
            files.map((file, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 16px',
                  background: 'rgba(10, 15, 26, 0.6)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '10px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', overflow: 'hidden' }}>
                  <File size={18} color="#94a3b8" />
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: '500', color: '#f1f5f9' }}>{file.name}</div>
                    <div style={{ fontSize: '12px', color: '#94a3b8' }}>{formatBytes(file.sizeBytes)}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    onClick={() => onStreamFile(idx, file.name)}
                    style={{
                      background: 'rgba(0, 242, 254, 0.15)',
                      border: '1px solid rgba(0, 242, 254, 0.4)',
                      color: '#00f2fe',
                      padding: '6px 10px',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '12px',
                    }}
                  >
                    <Play size={12} />
                    <span>Stream</span>
                  </button>
                  <a
                    href={`http://localhost:5000/api/v1/stream/${torrentId}/${idx}?token=${token}`}
                    download={file.name}
                    style={{
                      background: 'rgba(255, 255, 255, 0.08)',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      color: '#f1f5f9',
                      padding: '6px 10px',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '12px',
                      textDecoration: 'none',
                    }}
                  >
                    <Download size={12} />
                    <span>Download</span>
                  </a>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
