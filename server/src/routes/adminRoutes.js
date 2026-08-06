import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { User } from '../models/User.js';
import { AudioFile } from '../models/AudioFile.js';
import { Share } from '../models/Share.js';
import { AuditLog } from '../models/AuditLog.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole('admin'));
adminRouter.get('/stats', asyncHandler(async (_req, res) => {
  const [users, files, shares, recentAudit] = await Promise.all([
    User.countDocuments(),
    AudioFile.countDocuments({ deleted: false }),
    Share.countDocuments(),
    AuditLog.find().sort('-createdAt').limit(25).populate('actor', 'email fullName')
  ]);
  res.json({ users, files, shares, recentAudit });
}));
