import { AuditLog } from '../models/AuditLog.js';

export async function audit(req, action, metadata = {}) {
  await AuditLog.create({
    actor: req.user?.id,
    action,
    ip: req.ip,
    userAgent: req.get('user-agent'),
    metadata
  });
}
