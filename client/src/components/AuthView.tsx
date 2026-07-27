import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, ArrowRight } from 'lucide-react';

export const AuthView: React.FC = () => {
  const [isLogin, setIsLogin] = useState<boolean>(true);
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const { login, register } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await register(email, password);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '440px', margin: '60px auto', padding: '36px' }} className="glass-panel">
      <div style={{ textAlign: 'center', marginBottom: '28px' }}>
        <h2 style={{ fontSize: '24px', fontWeight: '800', marginBottom: '8px' }}>
          {isLogin ? 'Welcome Back' : 'Create Account'}
        </h2>
        <p style={{ color: '#94a3b8', fontSize: '14px' }}>
          {isLogin ? 'Sign in to access your cloud torrent workspace' : 'Register to start cloud torrent downloading'}
        </p>
      </div>

      {error && (
        <div style={{ background: 'rgba(255, 82, 82, 0.1)', border: '1px solid #ff5252', color: '#ff5252', padding: '12px', borderRadius: '10px', fontSize: '14px', marginBottom: '20px' }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '13px', color: '#94a3b8', marginBottom: '6px' }}>Email Address</label>
          <div style={{ position: 'relative' }}>
            <Mail size={18} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '12px' }} />
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="user@example.com" style={{ paddingLeft: '40px' }} />
          </div>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '13px', color: '#94a3b8', marginBottom: '6px' }}>Password</label>
          <div style={{ position: 'relative' }}>
            <Lock size={18} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '12px' }} />
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} placeholder="••••••••" style={{ paddingLeft: '40px' }} />
          </div>
        </div>

        <button type="submit" disabled={isSubmitting} className="glow-btn" style={{ marginTop: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
          <span>{isSubmitting ? 'Processing...' : isLogin ? 'Sign In' : 'Create Account'}</span>
          <ArrowRight size={18} />
        </button>
      </form>

      <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '14px', color: '#94a3b8' }}>
        {isLogin ? "Don't have an account?" : "Already registered?"}{' '}
        <button onClick={() => setIsLogin(!isLogin)} style={{ background: 'none', border: 'none', color: '#00f2fe', cursor: 'pointer', fontWeight: '600' }}>
          {isLogin ? 'Register' : 'Sign In'}
        </button>
      </div>
    </div>
  );
};
