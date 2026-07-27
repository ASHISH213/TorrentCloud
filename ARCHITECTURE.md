# TorrentCloud Architecture Blueprint

## System Overview
TorrentCloud is an educational, self-hosted, Seedr-inspired cloud torrent downloader and media streaming application. It allows authenticated users to submit magnet links or `.torrent` files, download torrent content server-side with live progress tracking, and stream media in-browser.

## High-Level Architecture
```
[ Client: React 19 + Vite ] 
       │ HTTP / WebSocket (Socket.IO)
       ▼
[ Server: Node.js + Express + TypeScript ]
       ├── Auth & User Service (JWT + MongoDB Atlas)
       ├── ITorrentEngine Interface -> WebTorrent Engine
       ├── IStorageService Interface -> Local Filesystem (Dev) / AWS S3 (Prod)
       └── Realtime Gateway (Socket.IO)
```

## Module Structure (`server/src/modules/`)
- `auth`: User authentication, password hashing, JWT access/refresh token issuing.
- `users`: User schema, role-based access control (Admin/User), per-user bandwidth & storage quotas.
- `torrent`: `ITorrentEngine` port interface and adapter handling torrent lifecycle (download, status, pause, resume).
- `storage`: `IStorageService` port interface and `LocalStorageService` adapter handling file persistence.
- `common`: Cross-cutting concern handlers (typed `AppError`, logger, API response wrappers, environment config).

## Client Architecture (`client/src/`)
- `context/AuthContext.tsx`: Manages user authentication state, JWT storage, and session lifecycle.
- `services/api.ts`: Centralized fetch wrapper adding `Authorization: Bearer <token>` headers.
- `components/Header.tsx`: Navigation bar with live storage quota progress meter.
- `components/AuthView.tsx`: Tabbed authentication interface for login and registration.
- `components/Dashboard.tsx`: Magnet input bar, quick-add preset triggers, and live download tracker.

## API Endpoints (`/api/v1`)
- **Auth**: `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `GET /auth/me`
- **Torrents**: `POST /torrents/magnet`, `GET /torrents`, `GET /torrents/:id`, `DELETE /torrents/:id`

## Database Schema (MongoDB Atlas)
- **Users**: `_id`, `email`, `passwordHash`, `role` (`user`|`admin`), `storageQuotaBytes`, `createdAt`.
- **Torrents**: `_id`, `userId`, `infoHash`, `name`, `status`, `progress`, `downloadSpeed`, `sizeBytes`, `storagePath`, `createdAt`.
