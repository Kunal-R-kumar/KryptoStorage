import request from 'supertest';
import { jest } from '@jest/globals';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { MysterySpellSession } from '../src/models/MysterySpellSession.js';
import { User } from '../src/models/User.js';
import { expireMysterySpellSessions } from '../src/services/mysterySpellService.js';
import { signAccessToken, signRefreshToken, tokenHash } from '../src/utils/tokens.js';
import { hashSecret } from '../src/utils/crypto.js';
import { setMysteryVideosPrivacy } from '../src/services/youtubeService.js';

let mongo;
let app;
let user;
let authorization;
let originalFetch;
let originalEnv;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await connectDb(mongo.getUri());
  app = createApp();

  originalFetch = globalThis.fetch;
  originalEnv = {
    mysterySpellHash: env.mysterySpellHash,
    youtube: { ...env.youtube }
  };
  env.mysterySpellHash = await hashSecret('open sesame');
  Object.assign(env.youtube, {
    clientId: 'client-id',
    clientSecret: 'client-secret',
    refreshToken: 'refresh-token',
    playlistId: 'PLplaylist'
  });

  user = await User.create({
    fullName: 'Mystery User',
    email: 'mystery@example.com',
    passwordHash: 'password-hash',
    recoveryHash: 'recovery-hash',
    publicKey: 'public-key',
    encryptedPrivateKey: 'encrypted-private-key'
  });
  authorization = `Bearer ${signAccessToken(user)}`;
});

beforeEach(() => {
  globalThis.fetch = jest.fn(async (url) => {
    let payload = {};
    if (url === 'https://oauth2.googleapis.com/token') {
      payload = { access_token: 'youtube-access-token', expires_in: 3600 };
    } else if (url.startsWith('https://www.googleapis.com/youtube/v3/playlistItems?')) {
      payload = {
        items: [{
          contentDetails: { videoId: 'dQw4w9WgXcQ' },
          snippet: {
            title: 'Mystery video',
            thumbnails: { medium: { url: 'https://example.com/thumbnail.jpg' } }
          }
        }]
      };
    }
    return { ok: true, status: 200, json: async () => payload };
  });
});

afterAll(async () => {
  globalThis.fetch = originalFetch;
  if (originalEnv) {
    env.mysterySpellHash = originalEnv.mysterySpellHash;
    Object.assign(env.youtube, originalEnv.youtube);
  }
  await disconnectDb();
  await mongo?.stop();
});

test('opens the playlist only after the spell matches and closes by restoring private status', async () => {
  const openedAt = Date.now();
  const open = await request(app)
    .post('/api/users/me/mystery-spell/open')
    .set('Authorization', authorization)
    .send({ magicspell: 'open sesame' });

  expect(open.status).toBe(200);
  expect(open.body.playlistId).toBe('PLplaylist');
  expect(open.body.playlistVideos).toEqual([{
    id: 'dQw4w9WgXcQ',
    title: 'Mystery video',
    thumbnail: 'https://example.com/thumbnail.jpg'
  }]);
  expect(new Date(open.body.expiresAt).getTime()).toBeGreaterThan(Date.now());
  expect(new Date(open.body.expiresAt).getTime()).toBeLessThanOrEqual(openedAt + 60 * 60 * 1000 + 15000);
  expect(globalThis.fetch).toHaveBeenCalledWith(
    expect.stringContaining('/youtube/v3/playlistItems?'),
    expect.objectContaining({ headers: { Authorization: 'Bearer youtube-access-token' } })
  );
  expect(globalThis.fetch).toHaveBeenCalledWith(
    'https://www.googleapis.com/youtube/v3/videos?part=status',
    expect.objectContaining({
      method: 'PUT',
      body: JSON.stringify({ id: 'dQw4w9WgXcQ', status: { privacyStatus: 'unlisted', embeddable: true } })
    })
  );

  const close = await request(app)
    .post('/api/users/me/mystery-spell/close')
    .type('form')
    .send({ sessionId: open.body.sessionId });

  expect(close.status).toBe(204);
  expect(globalThis.fetch).toHaveBeenLastCalledWith(
    'https://www.googleapis.com/youtube/v3/videos?part=status',
    expect.objectContaining({
      method: 'PUT',
      body: JSON.stringify({ id: 'dQw4w9WgXcQ', status: { privacyStatus: 'private', embeddable: true } })
    })
  );
  await expect(MysterySpellSession.countDocuments()).resolves.toBe(0);
}, 20000);

test('restores privacy and removes the user mystery session on app token refresh', async () => {
  const refreshToken = signRefreshToken(user, user.tokenVersion);
  user.refreshTokenHash = tokenHash(refreshToken);
  await user.save();
  await MysterySpellSession.create({
    sessionId: 'refresh-session',
    userId: user.id,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000)
  });

  const response = await request(app)
    .post('/api/auth/refresh')
    .send({ refreshToken });

  expect(response.status).toBe(200);
  expect(response.body.mysterySessionClosed).toBe(true);
  await expect(MysterySpellSession.countDocuments({ userId: user.id })).resolves.toBe(0);
  expect(globalThis.fetch).toHaveBeenLastCalledWith(
    'https://www.googleapis.com/youtube/v3/videos?part=status',
    expect.objectContaining({
      method: 'PUT',
      body: JSON.stringify({ id: 'dQw4w9WgXcQ', status: { privacyStatus: 'private', embeddable: true } })
    })
  );
});

test('restores privacy and removes the user mystery session on logout', async () => {
  await MysterySpellSession.create({
    sessionId: 'logout-session',
    userId: user.id,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000)
  });

  const response = await request(app)
    .post('/api/auth/logout')
    .set('Authorization', authorization);

  expect(response.status).toBe(204);
  await expect(MysterySpellSession.countDocuments({ userId: user.id })).resolves.toBe(0);
  expect(globalThis.fetch).toHaveBeenLastCalledWith(
    'https://www.googleapis.com/youtube/v3/videos?part=status',
    expect.objectContaining({
      method: 'PUT',
      body: JSON.stringify({ id: 'dQw4w9WgXcQ', status: { privacyStatus: 'private', embeddable: true } })
    })
  );
});

test('updates every unique video discovered across all playlist pages', async () => {
  globalThis.fetch.mockImplementation(async (url) => {
    if (url === 'https://oauth2.googleapis.com/token') {
      return { ok: true, status: 200, json: async () => ({ access_token: 'youtube-access-token', expires_in: 3600 }) };
    }
    if (url.startsWith('https://www.googleapis.com/youtube/v3/playlistItems?')) {
      const pageToken = new URL(url).searchParams.get('pageToken');
      const items = pageToken
        ? [{ contentDetails: { videoId: 'video-id-003' }, snippet: { title: 'Third' } }]
        : [
            { contentDetails: { videoId: 'video-id-001' }, snippet: { title: 'First' } },
            { contentDetails: { videoId: 'video-id-002' }, snippet: { title: 'Second' } }
          ];
      return {
        ok: true,
        status: 200,
        json: async () => pageToken ? { items } : { items, nextPageToken: 'page-two' }
      };
    }
    return { ok: true, status: 200, json: async () => ({}) };
  });

  await setMysteryVideosPrivacy('unlisted');

  const updates = globalThis.fetch.mock.calls
    .filter(([url]) => url === 'https://www.googleapis.com/youtube/v3/videos?part=status')
    .map(([, options]) => JSON.parse(options.body).id);
  expect(updates).toEqual(['video-id-001', 'video-id-002', 'video-id-003']);
});

test('rejects an incorrect spell without contacting YouTube', async () => {
  const response = await request(app)
    .post('/api/users/me/mystery-spell/open')
    .set('Authorization', authorization)
    .send({ magicspell: 'not the spell' });

  expect(response.status).toBe(401);
  expect(globalThis.fetch).not.toHaveBeenCalled();
});

test('does not hide playlist videos while another user still has an active mystery session', async () => {
  const otherUser = await User.create({
    fullName: 'Another User',
    email: 'another@example.com',
    passwordHash: 'password-hash',
    recoveryHash: 'recovery-hash',
    publicKey: 'public-key',
    encryptedPrivateKey: 'encrypted-private-key'
  });
  await MysterySpellSession.create([
    {
      sessionId: 'logout-with-another-active-session',
      userId: user.id,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000)
    },
    {
      sessionId: 'other-user-active-session',
      userId: otherUser.id,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000)
    }
  ]);

  const response = await request(app)
    .post('/api/auth/logout')
    .set('Authorization', authorization);

  expect(response.status).toBe(204);
  await expect(MysterySpellSession.countDocuments({ userId: user.id })).resolves.toBe(0);
  await expect(MysterySpellSession.countDocuments({ userId: otherUser.id })).resolves.toBe(1);
  expect(globalThis.fetch).not.toHaveBeenCalled();
  await MysterySpellSession.deleteMany({ userId: otherUser.id });
});

test('restores privacy and removes sessions after their expiry', async () => {
  await MysterySpellSession.create({
    sessionId: 'expired-session',
    userId: user.id,
    expiresAt: new Date(Date.now() - 1000)
  });

  await expireMysterySpellSessions();

  expect(globalThis.fetch).toHaveBeenLastCalledWith(
    'https://www.googleapis.com/youtube/v3/videos?part=status',
    expect.objectContaining({
      method: 'PUT',
      body: JSON.stringify({ id: 'dQw4w9WgXcQ', status: { privacyStatus: 'private', embeddable: true } })
    })
  );
  await expect(MysterySpellSession.countDocuments()).resolves.toBe(0);
});
