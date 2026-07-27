import { Readable } from 'stream';

export interface StorageFileMetadata {
  filename: string;
  sizeBytes: number;
  mimeType?: string;
}

export interface IStorageService {
  saveFileStream(userId: string, filename: string, inputStream: Readable): Promise<string>;
  getFileStream(userId: string, filename: string, start?: number, end?: number): Promise<Readable>;
  deleteFile(userId: string, filename: string): Promise<boolean>;
  getStoragePath(userId: string, filename: string): string;
  getUserStorageUsage(userId: string): Promise<number>;
}
