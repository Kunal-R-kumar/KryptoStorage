import { jest } from '@jest/globals';
import { env } from '../src/config/env.js';
import { errorHandler } from '../src/middlewares/errorHandler.js';
import { classifyBackendError, notifyBackendError } from '../src/services/errorNotificationService.js';

const originalEmailJs = { ...env.emailJs };
const originalFetch = globalThis.fetch;

beforeEach(() => {
  Object.assign(env.emailJs, {
    serviceId: 'service-id',
    templateId: 'template-id',
    publicKey: 'public-key',
    privateKey: 'private-key',
    recipient: 'alerts@example.com',
    enabled: true,
    mongoYoutubeOnly: false
  });
  globalThis.fetch = jest.fn(async () => ({ ok: true, status: 200 }));
});

afterEach(() => {
  Object.assign(env.emailJs, originalEmailJs);
  globalThis.fetch = originalFetch;
});

test('sends backend error details to the configured EmailJS template', async () => {
  const error = new Error('Database unavailable');

  await expect(notifyBackendError({ error, context: 'HTTP 500 GET /api/files' })).resolves.toBe(true);

  expect(globalThis.fetch).toHaveBeenCalledWith(
    'https://api.emailjs.com/api/v1.0/email/send',
    expect.objectContaining({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: expect.any(String)
    })
  );
  const [, options] = globalThis.fetch.mock.calls[0];
  const payload = JSON.parse(options.body);
  expect(payload.service_id).toBe('service-id');
  expect(payload.accessToken).toBe('private-key');
  expect(payload.template_params).toEqual(expect.objectContaining({
    to_email: 'alerts@example.com',
    error_message: 'Database unavailable',
    context: 'HTTP 500 GET /api/files'
  }));
});

test('does not send when EmailJS alerts are disabled', async () => {
  env.emailJs.enabled = false;

  await expect(notifyBackendError({ error: new Error('ignored'), context: 'test' })).resolves.toBe(false);
  expect(globalThis.fetch).not.toHaveBeenCalled();
});

test('reports a rejected EmailJS request', async () => {
  globalThis.fetch = jest.fn(async () => ({ ok: false, status: 429 }));

  await expect(notifyBackendError({ error: new Error('Database unavailable'), context: 'startup' }))
    .rejects.toThrow('EmailJS error alert request failed with status 429');
});

test('emails HTTP 5xx diagnostics without request bodies', async () => {
  const response = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn()
  };
  const error = new Error('Database unavailable');

  errorHandler(error, {
    method: 'POST',
    path: '/api/audio',
    body: { password: 'never-email-this' }
  }, response, jest.fn());
  await new Promise((resolve) => setImmediate(resolve));

  expect(response.status).toHaveBeenCalledWith(500);
  const [, options] = globalThis.fetch.mock.calls[0];
  const alert = JSON.parse(options.body).template_params;
  expect(alert.context).toBe('HTTP 500 POST /api/audio');
  expect(alert.message).not.toContain('never-email-this');
});

test('does not email expected HTTP 4xx errors', () => {
  const response = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn()
  };

  errorHandler(Object.assign(new Error('Invalid input'), { statusCode: 400 }), {
    method: 'POST',
    path: '/api/audio',
    body: { value: 'ignored' }
  }, response, jest.fn());

  expect(response.status).toHaveBeenCalledWith(400);
  expect(globalThis.fetch).not.toHaveBeenCalled();
});

test('classifies MongoDB and YouTube errors only', () => {
  expect(classifyBackendError(new Error('MongoServerSelectionError: server unavailable'))).toBe('MongoDB');
  expect(classifyBackendError(new Error('Could not authenticate with YouTube'))).toBe('YouTube');
  expect(classifyBackendError(new Error('Invalid password'))).toBeNull();
});

test('with the filter enabled, emails MongoDB and YouTube errors but filters unrelated failures', async () => {
  env.emailJs.mongoYoutubeOnly = true;

  await expect(notifyBackendError({
    error: new Error('MongoServerSelectionError: server unavailable'),
    context: 'startup'
  })).resolves.toBe(true);
  expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  expect(JSON.parse(globalThis.fetch.mock.calls[0][1].body).template_params.category).toBe('MongoDB');

  await expect(notifyBackendError({
    error: Object.assign(new Error('Could not authenticate with YouTube'), { statusCode: 502 }),
    context: 'HTTP 502 POST /api/users/me/mystery-spell/open',
    statusCode: 502
  })).resolves.toBe(true);
  expect(globalThis.fetch).toHaveBeenCalledTimes(2);
  expect(JSON.parse(globalThis.fetch.mock.calls[1][1].body).template_params.category).toBe('YouTube');

  await expect(notifyBackendError({
    error: new Error('Unexpected backend failure'),
    context: 'HTTP 500 POST /api/audio',
    statusCode: 500
  })).resolves.toBe(false);
  expect(globalThis.fetch).toHaveBeenCalledTimes(2);
});

test('with the filter enabled, sends YouTube 4xx errors but not unrelated 4xx errors', async () => {
  env.emailJs.mongoYoutubeOnly = true;

  await expect(notifyBackendError({
    error: Object.assign(new Error('The configured YouTube playlist has no videos'), { statusCode: 422 }),
    context: 'HTTP 422 POST /api/users/me/mystery-spell/open',
    statusCode: 422
  })).resolves.toBe(true);
  expect(globalThis.fetch).toHaveBeenCalledTimes(1);

  await expect(notifyBackendError({
    error: Object.assign(new Error('Invalid input'), { statusCode: 400 }),
    context: 'HTTP 400 POST /api/audio',
    statusCode: 400
  })).resolves.toBe(false);
  expect(globalThis.fetch).toHaveBeenCalledTimes(1);
});
