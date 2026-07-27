# ⚡ TorrentCloud

> **Modern, High-Performance Cloud BitTorrent Downloader & Streaming Suite**

TorrentCloud is a full-stack, cloud-native web application that allows users to download BitTorrent payloads (via Magnet Links or `.torrent` files), stream video and audio directly in their browser using HTTP Range Requests, and manage cloud storage quotas in real time.

---

## 🌟 Key Features

- ⚡ **Instant Magnet & `.torrent` Upload Ingestion**: Supports standard BitTorrent magnet URIs, Base32/Hex BTIH infoHashes, and `.torrent` file drag-and-drop uploads.
- 🎬 **In-Browser Video & Audio Streaming**: Stream high-definition video (`.mp4`, `.webm`, `.mkv`) and audio (`.mp3`, `.m4a`) in real time using HTTP 206 Partial Content range requests.
- 📡 **Socket.IO Real-Time Gateway**: Live WebSocket progress, download speeds, and peer swarm metrics delivered directly to the client without HTTP polling latency.
- 📁 **Interactive Multi-File Tree Browser**: Browse nested folder structures, inspect file sizes, and download or stream individual payload files.
- ⏱️ **Download Queue & Throttling Manager**: Limits concurrent active downloads (max 3 per user) and automatically promotes queued torrents as slots open up.
- 🔒 **Secure User Authentication**: JWT token authentication with bcrypt password hashing and 5 GB default user storage quotas.
- 🗄️ **MongoDB Atlas Integration**: Cloud database persistence for users, torrent metadata, and quota tracking with Node.js DNS SRV resolution guards.

---

## 🏗️ Architecture & Technology Stack

### Backend (`server/`)
- **Runtime**: Node.js & TypeScript
- **Framework**: Express.js
- **Database**: MongoDB Atlas (Mongoose ODM)
- **Torrent Engine**: WebTorrent Core Service
- **Real-Time Gateway**: Socket.IO
- **Storage**: Isolated Local File Storage (`./downloads/<userId>/`) with S3-compatible interface

### Frontend (`client/`)
- **Framework**: React 19 + TypeScript (Vite)
- **Design System**: Glassmorphism Obsidian Dark Mode with CSS Variables & Micro-animations
- **Iconography**: Lucide React Icons
- **Real-Time Client**: Socket.IO Client

---

## 🚀 Getting Started

### Prerequisites
- **Node.js**: v18.x or higher
- **npm**: Package Manager
- **MongoDB Atlas URI**: Cloud Database Connection String

### 1. Environment Configuration

Create `.env` inside `server/`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://curiousraj01_db_user:WcAFtAMh0aYvqiQh@cluster0.1l7fv71.mongodb.net/torrentcloud?retryWrites=true&w=majority
JWT_SECRET=torrentcloud_super_secret_jwt_key_2026
JWT_EXPIRES_IN=7d
STORAGE_PATH=./downloads
```

### 2. Installation & Server Setup

```bash
# Clone the repository
git clone https://github.com/ASHISH213/TorrentCloud.git
cd TorrentCloud

# Install backend dependencies & start dev server
cd server
npm install
npm run dev

# In a separate terminal, install frontend dependencies & start dev server
cd ../client
npm install
npm run dev
```

The application will be accessible at:
- **Frontend App**: [http://localhost:3000](http://localhost:3000)
- **Backend API**: [http://localhost:5000/api/v1](http://localhost:5000/api/v1)
- **Health Check**: [http://localhost:5000/health](http://localhost:5000/health)

---

## 📄 API Documentation Summary

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Register new user account | No |
| `POST` | `/api/v1/auth/login` | User login & JWT issuance | No |
| `GET` | `/api/v1/auth/me` | Fetch authenticated profile & quota | Yes |
| `GET` | `/api/v1/torrents` | List active & completed user torrents | Yes |
| `POST` | `/api/v1/torrents/magnet` | Ingest magnet URI for cloud download | Yes |
| `POST` | `/api/v1/torrents/upload` | Upload `.torrent` file buffer | Yes |
| `DELETE`| `/api/v1/torrents/:id` | Remove torrent document & disk storage | Yes |
| `GET` | `/api/v1/stream/:torrentId/:fileIndex` | Stream media via HTTP Range Requests | Token in query/header |

---

## 📜 License

MIT License © 2026 [ASHISH213](https://github.com/ASHISH213)
