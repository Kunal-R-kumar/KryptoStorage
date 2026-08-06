import { createUserKeyPair, decryptPrivateKey, encryptAudioBuffer, decryptAudioBuffer } from '../src/utils/crypto.js';

test('encrypts and decrypts a private key with password-derived AES-GCM', () => {
  const keys = createUserKeyPair('StrongPass#123');
  const privateKey = decryptPrivateKey(keys.encryptedPrivateKey, 'StrongPass#123');
  expect(privateKey).toContain('PRIVATE KEY');
});

test('encrypts and decrypts audio buffers with AES-256-GCM', () => {
  const source = Buffer.from('audio-bytes');
  const encrypted = encryptAudioBuffer(source);
  const plain = decryptAudioBuffer(encrypted.encrypted, encrypted.aesKey.toString('base64'), encrypted.iv, encrypted.tag);
  expect(plain.toString()).toBe('audio-bytes');
});
