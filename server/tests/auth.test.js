import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { connectDb, disconnectDb } from '../src/config/db.js';

let mongo;
let app;
let csrf;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await connectDb(mongo.getUri());
  app = createApp();
  const res = await request(app).get('/api/csrf-token');
  csrf = res.body.csrfToken;
});

afterAll(async () => {
  await disconnectDb();
  await mongo.stop();
});

test('registers a user and returns recovery phrase once', async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .set('x-csrf-token', csrf)
    .set('Cookie', [`csrfToken=${csrf}`])
    .send({ fullName: 'Test User', email: 'test@example.com', password: 'StrongPass#123' });
  expect(res.status).toBe(201);
  expect(res.body.recoveryPhrase.split(' ')).toHaveLength(12);
  expect(res.body.user.email).toBe('test@example.com');
});
