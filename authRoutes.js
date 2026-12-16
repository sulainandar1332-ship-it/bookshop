import { Router } from 'express';
import { currentUser, login, logout, register } from '../controllers/authController.js';
import { requireAuth } from '../middleware/requireAuth.js';

export const authRouter = Router();

authRouter.post('/auth/register', register);
authRouter.post('/auth/login', login);
authRouter.get('/auth/me', requireAuth, currentUser);
authRouter.post('/auth/logout', requireAuth, logout);
