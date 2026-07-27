import bcrypt from 'bcryptjs';
import { User } from '../users/user.model.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from './jwt.js';
import { LocalStorageService } from '../storage/LocalStorageService.js';
import { AppError } from '../../common/errors/AppError.js';
const storageService = new LocalStorageService();
export const register = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        if (!email || !password || password.length < 6) {
            throw AppError.badRequest('Valid email and password (min 6 chars) are required');
        }
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            throw AppError.conflict('User with this email already exists');
        }
        const passwordHash = await bcrypt.hash(password, 10);
        const newUser = await User.create({
            email,
            passwordHash,
            role: 'user',
        });
        const tokenPayload = { userId: String(newUser._id), email: newUser.email, role: newUser.role };
        const accessToken = generateAccessToken(tokenPayload);
        const refreshToken = generateRefreshToken(tokenPayload);
        res.status(201).json({
            success: true,
            data: {
                accessToken,
                refreshToken,
                user: {
                    id: newUser._id,
                    email: newUser.email,
                    role: newUser.role,
                    storageQuotaBytes: newUser.storageQuotaBytes,
                    storageUsedBytes: 0,
                },
            },
        });
    }
    catch (err) {
        next(err);
    }
};
export const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            throw AppError.badRequest('Email and password are required');
        }
        const user = await User.findOne({ email }).select('+passwordHash');
        if (!user) {
            throw AppError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
        }
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            throw AppError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
        }
        const storageUsedBytes = await storageService.getUserStorageUsage(String(user._id));
        user.storageUsedBytes = storageUsedBytes;
        await user.save();
        const tokenPayload = { userId: String(user._id), email: user.email, role: user.role };
        const accessToken = generateAccessToken(tokenPayload);
        const refreshToken = generateRefreshToken(tokenPayload);
        res.status(200).json({
            success: true,
            data: {
                accessToken,
                refreshToken,
                user: {
                    id: user._id,
                    email: user.email,
                    role: user.role,
                    storageQuotaBytes: user.storageQuotaBytes,
                    storageUsedBytes,
                },
            },
        });
    }
    catch (err) {
        next(err);
    }
};
export const refresh = async (req, res, next) => {
    try {
        const { refreshToken } = req.body;
        if (!refreshToken) {
            throw AppError.badRequest('Refresh token is required');
        }
        const decoded = verifyRefreshToken(refreshToken);
        const user = await User.findById(decoded.userId);
        if (!user) {
            throw AppError.unauthorized('User no longer exists', 'USER_NOT_FOUND');
        }
        const tokenPayload = { userId: String(user._id), email: user.email, role: user.role };
        const newAccessToken = generateAccessToken(tokenPayload);
        res.status(200).json({
            success: true,
            data: {
                accessToken: newAccessToken,
            },
        });
    }
    catch (err) {
        next(AppError.unauthorized('Invalid or expired refresh token'));
    }
};
export const getMe = async (req, res, next) => {
    try {
        const userId = req.user?.userId;
        if (!userId)
            throw AppError.unauthorized();
        const user = await User.findById(userId);
        if (!user) {
            throw AppError.notFound('User not found');
        }
        const storageUsedBytes = await storageService.getUserStorageUsage(String(user._id));
        user.storageUsedBytes = storageUsedBytes;
        await user.save();
        res.status(200).json({
            success: true,
            data: {
                user: {
                    id: user._id,
                    email: user.email,
                    role: user.role,
                    storageQuotaBytes: user.storageQuotaBytes,
                    storageUsedBytes,
                },
            },
        });
    }
    catch (err) {
        next(err);
    }
};
