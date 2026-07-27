import { Router } from 'express';
import { register, login, refresh, getMe } from './auth.controller.js';
import { authenticateToken } from '../../common/middleware/auth.js';

export const authRouter = Router();

authRouter.post('/register', register);
authRouter.post('/login', login);
authRouter.post('/refresh', refresh);
authRouter.get('/me', authenticateToken, getMe);
