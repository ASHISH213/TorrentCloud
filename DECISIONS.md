# TorrentCloud Architectural Decision Records (ADR)

## ADR-001: Use Isolated Interfaces for Torrent Engine and Storage
- **Status**: Accepted
- **Context**: The application must run locally during development and deploy to AWS in production without code rewrites.
- **Decision**: Define `ITorrentEngine` and `IStorageService` TypeScript interfaces. Development uses `LocalStorageService`; production will swap in `S3StorageService` via dependency injection and configuration without modifying core domain logic.

## ADR-002: Cloud Database Strategy (MongoDB Atlas)
- **Status**: Accepted
- **Context**: Local MongoDB instance is not installed on the host development system.
- **Decision**: Use free-tier **MongoDB Atlas** cloud database URI configured via `MONGODB_URI` environment variable in `.env`.

## ADR-003: Package Manager Choice
- **Status**: Accepted
- **Context**: Choosing between `npm` and `pnpm` for project dependency management.
- **Decision**: Use `npm` for standard compatibility across Windows and dev toolchains.

## ADR-004: Versioned API Prefix
- **Status**: Accepted
- **Context**: Protecting against breaking API changes as client and server evolve.
- **Decision**: All REST endpoints are prefixed with `/api/v1`.

## ADR-005: JWT Auth with Dual Token Strategy & Storage Quota Default
- **Status**: Accepted
- **Context**: Secure authentication with stateless authorization and per-user storage management.
- **Decision**: Issue short-lived Access Tokens (15 min) and long-lived Refresh Tokens (7 days). Store user credentials in MongoDB Atlas with bcrypt password hashing and default 5 GB storage quota.

## ADR-006: WebTorrent Engine Wrapper and Storage Service Interface
- **Status**: Accepted
- **Context**: Isolating P2P downloading mechanics and file system interaction from REST API controllers.
- **Decision**: Wrap WebTorrent behind `ITorrentEngine` interface and encapsulate local filesystem IO in `LocalStorageService`. Ensures AWS S3 storage and alternative torrent engines (aria2, transmission) can be plugged in without modifying application domain logic.

## ADR-007: Multer Memory Storage for .torrent File Uploads
- **Status**: Accepted
- **Context**: Supporting BitTorrent `.torrent` file uploads alongside magnet link strings.
- **Decision**: Use `multer` memory storage buffer handling (`POST /api/v1/torrents/upload`). The in-memory buffer is passed directly into `ITorrentEngine.addTorrentFile()`, bypassing disk writes for temporary torrent files.

## ADR-008: HTTP Range Request Media Streaming with Query Token Authentication
- **Status**: Accepted
- **Context**: Enabling smooth in-browser video and audio playback with instant seeking and scrubbing.
- **Decision**: Implement `GET /api/v1/stream/:torrentId/:fileIndex`. The controller parses `Range: bytes=X-Y` headers, returning HTTP `206 Partial Content` with `Content-Range`. Query parameter token support (`?token=<JWT>`) allows native HTML5 `<video src="...">` and `<audio src="...">` elements to stream media without custom headers.

## ADR-009: Socket.IO Real-Time Gateway with JWT Auth
- **Status**: Accepted
- **Context**: Eliminating client HTTP polling overhead for progress and speed updates.
- **Decision**: Wrap the Express HTTP server with `socket.io`. Connections authenticate via JWT token in handshake auth, joining `user:<userId>` room. WebTorrent engine events broadcast directly to the user's room.

## ADR-010: Multi-file Tree Inspection & Individual File Streaming
- **Status**: Accepted
- **Context**: Multi-file torrent payloads require inspecting file hierarchies and selecting single files to download or stream.
- **Decision**: Added `FileBrowserModal.tsx` and updated stream route (`/api/v1/stream/:torrentId/:fileIndex`) to allow individual file selection and streaming directly from multi-file torrents.

## ADR-011: Concurrent Download Throttling & Priority Queue Manager
- **Status**: Accepted
- **Context**: Preventing server resource exhaustion when users add multiple concurrent torrent downloads.
- **Decision**: Implemented `TorrentQueueManager.ts` enforcing max 3 active downloading torrents per user account. Excess torrents are automatically queued (`'queued'` status) and promoted when active slots open up.
