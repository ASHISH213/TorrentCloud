import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';

export const useSocket = (onProgress?: (data: unknown) => void) => {
  const { token } = useAuth();
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!token) return;

    const socket = io('http://localhost:5000', {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('[Socket.IO] Connected to real-time gateway');
    });

    if (onProgress) {
      socket.on('torrent:progress', onProgress);
    }

    return () => {
      socket.disconnect();
    };
  }, [token, onProgress]);

  return socketRef.current;
};
