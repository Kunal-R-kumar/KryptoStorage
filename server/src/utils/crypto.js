import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';

export function createUserKeyPair(password) {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 4096,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
  });
  return { publicKey, encryptedPrivateKey: encryptPrivateKey(privateKey, password) };
}

export function encryptPrivateKey(privateKeyPem, password) {
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.pbkdf2Sync(`${password}${env.passwordPepper}`, salt, 310000, 32, 'sha256');
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(privateKeyPem, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return JSON.stringify({
    alg: 'PBKDF2-SHA256+A256GCM',
    salt: salt.toString('base64'),
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    data: ciphertext.toString('base64')
  });
}

export function decryptPrivateKey(encryptedPrivateKey, password) {
  const payload = JSON.parse(encryptedPrivateKey);
  const salt = Buffer.from(payload.salt, 'base64');
  const iv = Buffer.from(payload.iv, 'base64');
  const tag = Buffer.from(payload.tag, 'base64');
  const key = crypto.pbkdf2Sync(`${password}${env.passwordPepper}`, salt, 310000, 32, 'sha256');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(Buffer.from(payload.data, 'base64')), decipher.final()]).toString('utf8');
}

export function encryptAudioBuffer(buffer) {
  const aesKey = crypto.randomBytes(32);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', aesKey, iv);
  const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const tag = cipher.getAuthTag();
  return { encrypted, aesKey, iv: iv.toString('base64'), tag: tag.toString('base64') };
}

export function decryptAudioBuffer(buffer, aesKeyBase64, ivBase64, tagBase64) {
  const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(aesKeyBase64, 'base64'), Buffer.from(ivBase64, 'base64'));
  decipher.setAuthTag(Buffer.from(tagBase64, 'base64'));
  return Buffer.concat([decipher.update(buffer), decipher.final()]);
}

export function encryptKeyForPublicKey(aesKey, publicKeyPem) {
  return crypto.publicEncrypt(
    { key: publicKeyPem, padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' },
    aesKey
  ).toString('base64');
}

export function decryptKeyWithPrivateKey(encryptedKeyBase64, privateKeyPem) {
  return crypto.privateDecrypt(
    { key: privateKeyPem, padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' },
    Buffer.from(encryptedKeyBase64, 'base64')
  ).toString('base64');
}

export async function hashSecret(value) {
  return bcrypt.hash(`${value}${env.passwordPepper}`, 12);
}

export async function compareSecret(value, hash) {
  return bcrypt.compare(`${value}${env.passwordPepper}`, hash);
}
