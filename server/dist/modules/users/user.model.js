import { Schema, model } from 'mongoose';
import bcrypt from 'bcryptjs';
const userSchema = new Schema({
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        lowercase: true,
        trim: true,
    },
    passwordHash: {
        type: String,
        required: [true, 'Password hash is required'],
        select: false,
    },
    role: {
        type: String,
        enum: ['user', 'admin'],
        default: 'user',
    },
    storageQuotaBytes: {
        type: Number,
        default: 5 * 1024 * 1024 * 1024, // Default 5 GB per user
    },
    storageUsedBytes: {
        type: Number,
        default: 0,
    },
}, {
    timestamps: true,
});
userSchema.methods.comparePassword = async function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.passwordHash);
};
export const User = model('User', userSchema);
