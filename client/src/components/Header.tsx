import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Cloud, HardDrive, LogOut, ShieldCheck } from 'lucide-react';

export const Header: React.FC = () => {
  const { user, logout } = useAuth();

  const formatBytes = (bytes: number): string => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const storageUsed = user ? user.storageUsedBytes || 0 : 0;
  const storageQuota = user ? user.storageQuotaBytes || 5 * 1024 * 1024 * 1024 : 5 * 1024 * 1024 * 1024;
  const storageFree = Math.max(0, storageQuota - storageUsed);
  const quotaPercent = Math.min(100, Math.round((storageUsed / storageQuota) * 100));

  return (
    <header className="glass-panel" style={{ padding: '16px 28px', marginBottom: '28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{ background: 'linear-gradient(135deg, #00f2fe, #7f00ff)', padding: '10px', borderRadius: '12px', display: 'flex' }}>
          <Cloud size={24} color="#fff" />
        </div>
        <div>
          <h1 style={{ fontSize: '20px', fontWeight: '800', background: 'linear-gradient(90deg, #fff, #94a3b8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            TorrentCloud
          </h1>
          <span style={{ fontSize: '12px', color: '#94a3b8' }}>Educational Seedr Downloader</span>
        </div>
      </div>

      {user && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
          {/* Enhanced Storage Quota Indicator */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'rgba(10, 15, 26, 0.7)', padding: '10px 18px', borderRadius: '14px', border: '1px solid var(--border-color)' }}>
            <HardDrive size={22} color="#00f2fe" />
            <div>
              <div style={{ fontSize: '13px', fontWeight: '700', color: '#f1f5f9' }}>
                {formatBytes(storageFree)} Free <span style={{ color: '#94a3b8', fontWeight: '400', fontSize: '12px' }}>(of {formatBytes(storageQuota)})</span>
              </div>
              <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>
                Used: {formatBytes(storageUsed)} ({quotaPercent}%)
              </div>
              <div style={{ width: '160px', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden', marginTop: '6px' }}>
                <div
                  style={{
                    width: `${quotaPercent}%`,
                    height: '100%',
                    background: quotaPercent > 90 ? 'linear-gradient(90deg, #ff5252, #ff793f)' : 'linear-gradient(90deg, #00f2fe, #7f00ff)',
                    borderRadius: '4px',
                    transition: 'width 0.3s ease',
                  }}
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={18} color="#00e676" />
            <span style={{ fontSize: '14px', fontWeight: '500' }}>{user.email}</span>
          </div>

          <button onClick={logout} style={{ background: 'transparent', border: '1px solid var(--border-color)', color: '#ff5252', padding: '8px 14px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      )}
    </header>
  );
};
