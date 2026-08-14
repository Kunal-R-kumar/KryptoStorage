import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { env } from '../config/env.js';

export function signAccessToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, tokenVersion: user.tokenVersion },
    env.jwtAccessSecret,
    { expiresIn: env.accessTokenTtl }
  );
}

export function signRefreshToken(user, tokenVersion) {
  return jwt.sign({ sub: user.id, tokenVersion }, env.jwtRefreshSecret, { expiresIn: env.refreshTokenTtl });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtAccessSecret);
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, env.jwtRefreshSecret);
}

export function tokenHash(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}
