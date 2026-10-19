# Kryptostorage

Kryptostorage is a full-stack encrypted media sharing app built with React, Vite, Express, MongoDB, JWT bearer tokens, bcrypt, RSA-4096 key pairs, and AES-256-GCM encrypted storage.

## Features

- Account registration, login, logout, refresh tokens, password reset with a one-time recovery phrase, password change, and account deletion.
- Access and refresh JWTs, bearer-token authorization, Helmet, CORS, rate limiting, request sanitization, HPP protection, bcrypt hashing, and audit logs.
- Per-user RSA-4096 public/private keys. Private keys are encrypted with a password-derived AES-256-GCM key.
- Audio, image, and video files can be uploaded in batches and are encrypted before storage with a random AES-256-GCM key per file.
- Sharing wraps the file key for the recipient using RSA-OAEP SHA-256.
- Upload, drag-and-drop, listing, sorting, search, sent/received shares, decrypt/view/play/download, profile, settings, admin stats, dark mode, toasts, confirmation dialogs, empty states, and responsive UI.
- The profile mystery card can unlock a configured YouTube playlist after server-side spell verification; the configured videos are made unlisted temporarily and restored to private when access ends or expires.

## Prerequisites

- Node.js 22+
- MongoDB 7+
- Cloudinary account for production object storage

## Run Locally

```bash
npm run install:all
cp server/.env.example server/.env
cp client/.env.example client/.env
npm run dev
```

Frontend: `http://localhost:5173`
Backend: `http://localhost:5000/api`

## Seed Data

```bash
npm run seed --prefix server
```

Seeded users:

- `asha@example.com`
- `dev@example.com`

Password: `Kryptostorage#2026`
Recovery phrase: `anchor brisk copper dawn ember frost garden harbor ivory jungle keystone lantern`

## Production Notes

- Set long random `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `PASSWORD_PEPPER`.
- Configure the mystery playlist's spell hash and YouTube OAuth credentials in `server/.env`; see [Mystery playlist configuration](./docs/API.md#mystery-playlist-configuration).
- Set `STORAGE_DRIVER=cloudinary` and Cloudinary credentials.
- Serve both apps over HTTPS so tokens and media bytes are protected in transit.
- Keep the backend online for mystery playlist expirations to be applied on schedule.
- Configure `CLIENT_URL` to the exact frontend origin.
- Use MongoDB Atlas or a managed MongoDB instance with backups and network restrictions.

## Docker

```bash
docker compose up --build
```

## Tests

```bash
npm test --prefix server
npm test --prefix client
```
