import React from 'react';
import { X, Film, Music } from 'lucide-react';

interface MediaPlayerModalProps {
  title: string;
  streamUrl: string;
  isAudio?: boolean;
  onClose: () => void;
}

export const MediaPlayerModal: React.FC<MediaPlayerModalProps> = ({
  title,
  streamUrl,
  isAudio = false,
  onClose,
}) => {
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
          maxWidth: '840px',
          padding: '24px',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {isAudio ? <Music size={22} color="#00f2fe" /> : <Film size={22} color="#00f2fe" />}
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#f1f5f9' }}>{title}</h3>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              padding: '6px',
            }}
          >
            <X size={24} />
          </button>
        </div>

        <div
          style={{
            borderRadius: '12px',
            overflow: 'hidden',
            background: '#000',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            minHeight: isAudio ? '120px' : '380px',
          }}
        >
          {isAudio ? (
            <audio controls autoPlay src={streamUrl} style={{ width: '90%' }}>
              Your browser does not support HTML5 audio streaming.
            </audio>
          ) : (
            <video controls autoPlay src={streamUrl} style={{ width: '100%', maxHeight: '520px' }}>
              Your browser does not support HTML5 video streaming.
            </video>
          )}
        </div>
      </div>
    </div>
  );
};
