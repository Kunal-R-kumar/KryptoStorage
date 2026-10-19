import { env } from '../config/env.js';
import { notifyBackendError } from '../services/errorNotificationService.js';

export function notFound(req, _res, next) {
  const err = new Error(`Route not found: ${req.originalUrl}`);
  err.statusCode = 404;
  next(err);
}

export function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || 500;
  const context = `HTTP ${statusCode} ${req.method} ${req.path}`;
  notifyBackendError({ error: err, context, statusCode }).catch((notificationError) => {
    console.error('EmailJS backend error alert failed', notificationError.message);
  });
  const payload = {
    message: statusCode >= 500 ? 'Internal server error' : err.message,
    details: err.details
  };
  if (env.nodeEnv !== 'production') payload.stack = err.stack;
  res.status(statusCode).json(payload);
}
