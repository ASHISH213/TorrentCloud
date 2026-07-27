import mongoose from 'mongoose';
import dns from 'dns';
import { env } from './env.js';
import { logger } from '../common/logger/logger.js';
// Configure Node.js DNS to use Google & Cloudflare DNS servers for resolving MongoDB Atlas SRV records
try {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
}
catch (e) {
    logger.warn('Could not set custom DNS servers:', e);
}
export const connectDatabase = async () => {
    try {
        mongoose.set('strictQuery', true);
        await mongoose.connect(env.MONGODB_URI, {
            serverSelectionTimeoutMS: 5000,
        });
        logger.info('Successfully connected to MongoDB Atlas database');
    }
    catch (error) {
        logger.error('Failed to connect to MongoDB Atlas database:', error);
        if (env.NODE_ENV === 'production') {
            process.exit(1);
        }
    }
};
mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB Atlas disconnected');
});
mongoose.connection.on('error', (err) => {
    logger.error('MongoDB connection error:', err);
});
