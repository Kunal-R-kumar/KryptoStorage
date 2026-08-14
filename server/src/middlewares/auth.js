import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { verifyAccessToken } from '../utils/tokens.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = req.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) throw new AppError('Authentication required', 401);
  const payload = verifyAccessToken(token);
  const user = await User.findById(payload.sub);
  if (!user) throw new AppError('User no longer exists', 401);
  if (user.tokenVersion !== payload.tokenVersion) throw new AppError('Session expired', 401);
  req.user = user;
  next();
});

export function requireRole(role) {
  return (req, _res, next) => {
    if (req.user?.role !== role) throw new AppError('Insufficient permissions', 403);
    next();
  };
}
