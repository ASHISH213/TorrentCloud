import dotenv from 'dotenv';
import path from 'path';
// Load .env from root or server directory
dotenv.config({ path: path.resolve(process.cwd(), '../.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
export const env = {
    PORT: parseInt(process.env.PORT || '5000', 10),
    NODE_ENV: process.env.NODE_ENV || 'development',
    MONGODB_URI: process.env.MONGODB_URI || 'mongodb+srv://demo:demo@cluster.mongodb.net/torrentcloud',
    JWT_SECRET: process.env.JWT_SECRET || 'fallback_jwt_secret_dev_only_123',
    JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'fallback_refresh_secret_dev_only_456',
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '15m',
    JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    STORAGE_TYPE: process.env.STORAGE_TYPE || 'local',
    LOCAL_STORAGE_DIR: process.env.LOCAL_STORAGE_DIR || './downloads',
};
