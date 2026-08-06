import express from 'express';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import morgan from 'morgan';
import path from 'path';
import { env } from './config/env.js';
import { authRouter } from './routes/authRoutes.js';
import { userRouter } from './routes/userRoutes.js';
import { audioRouter } from './routes/audioRoutes.js';
import { shareRouter } from './routes/shareRoutes.js';
import { adminRouter } from './routes/adminRoutes.js';
import { apiLimiter, corsMiddleware, helmetMiddleware, sanitizeMiddleware } from './middlewares/security.js';
import { errorHandler, notFound } from './middlewares/errorHandler.js';
import { csrfGuard, issueCsrfToken } from './middlewares/csrf.js';
import { requireAuth } from './middlewares/auth.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmetMiddleware);
  app.use(corsMiddleware);
  app.use(compression());
  app.use(cookieParser(env.cookieSecret));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(...sanitizeMiddleware);
  app.use(apiLimiter);
  if (env.nodeEnv !== 'test') app.use(morgan('combined'));

  app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'AudioLock Share' }));
  app.get('/api/csrf-token', issueCsrfToken);
  app.use('/api/files', requireAuth, express.static(path.resolve('uploads/encrypted')));
  app.use('/api', csrfGuard);
  app.use('/api/auth', authRouter);
  app.use('/api/users', userRouter);
  app.use('/api/audio', audioRouter);
  app.use('/api/share', shareRouter);
  app.use('/api/admin', adminRouter);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
