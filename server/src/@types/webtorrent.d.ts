declare module 'webtorrent' {
  import { EventEmitter } from 'events';

  export interface TorrentFile {
    name: string;
    path: string;
    length: number;
    downloaded: number;
    progress: number;
    createReadStream(opts?: { start?: number; end?: number }): NodeJS.ReadableStream;
  }

  export interface Torrent extends EventEmitter {
    infoHash: string;
    name: string;
    magnetURI?: string;
    progress: number;
    downloadSpeed: number;
    uploadSpeed: number;
    numPeers: number;
    length: number;
    downloaded: number;
    done: boolean;
    paused: boolean;
    files: TorrentFile[];
    pause(): void;
    resume(): void;
    destroy(cb?: (err?: Error) => void): void;
  }

  export interface Options {
    path?: string;
    dht?: boolean;
    tracker?: boolean;
    maxConns?: number;
    announce?: string[];
  }

  export default class WebTorrent extends EventEmitter {
    constructor(opts?: Options);
    add(
      torrentId: string | Buffer,
      opts?: Options | ((torrent: Torrent) => void),
      cb?: (torrent: Torrent) => void
    ): Torrent;
    get(torrentId: string | Buffer): Torrent | null;
    remove(
      torrentId: string | Buffer | Torrent,
      opts?: { destroyStore?: boolean },
      cb?: (err?: Error | string) => void
    ): void;
    destroy(cb?: (err?: Error) => void): void;
    torrents: Torrent[];
  }
}
