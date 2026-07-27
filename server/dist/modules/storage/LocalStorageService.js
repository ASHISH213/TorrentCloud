import fs from 'fs';
import path from 'path';
import { env } from '../../config/env.js';
import { logger } from '../../common/logger/logger.js';
import { AppError } from '../../common/errors/AppError.js';
export class LocalStorageService {
    baseDir;
    constructor() {
        this.baseDir = path.resolve(process.cwd(), env.LOCAL_STORAGE_DIR);
        if (!fs.existsSync(this.baseDir)) {
            fs.mkdirSync(this.baseDir, { recursive: true });
            logger.info(`Created local storage directory at ${this.baseDir}`);
        }
    }
    getUserDir(userId) {
        const userDir = path.join(this.baseDir, userId);
        if (!fs.existsSync(userDir)) {
            fs.mkdirSync(userDir, { recursive: true });
        }
        return userDir;
    }
    getStoragePath(userId, filename) {
        return path.join(this.getUserDir(userId), filename);
    }
    async saveFileStream(userId, filename, inputStream) {
        const targetPath = this.getStoragePath(userId, filename);
        const writeStream = fs.createWriteStream(targetPath);
        return new Promise((resolve, reject) => {
            inputStream.pipe(writeStream);
            writeStream.on('finish', () => resolve(targetPath));
            writeStream.on('error', (err) => reject(new AppError(`Failed to save file: ${err.message}`, 500)));
        });
    }
    async getFileStream(userId, filename, start, end) {
        const filePath = this.getStoragePath(userId, filename);
        if (!fs.existsSync(filePath)) {
            throw AppError.notFound(`File not found: ${filename}`);
        }
        const options = {};
        if (typeof start === 'number')
            options.start = start;
        if (typeof end === 'number')
            options.end = end;
        return fs.createReadStream(filePath, options);
    }
    async deleteFile(userId, filename) {
        const filePath = this.getStoragePath(userId, filename);
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            return true;
        }
        return false;
    }
    async getUserStorageUsage(userId) {
        const userDir = this.getUserDir(userId);
        let totalSize = 0;
        const calculateDirSize = (dirPath) => {
            const files = fs.readdirSync(dirPath);
            for (const file of files) {
                const filePath = path.join(dirPath, file);
                const stats = fs.statSync(filePath);
                if (stats.isDirectory()) {
                    calculateDirSize(filePath);
                }
                else {
                    totalSize += stats.size;
                }
            }
        };
        if (fs.existsSync(userDir)) {
            calculateDirSize(userDir);
        }
        return totalSize;
    }
}
