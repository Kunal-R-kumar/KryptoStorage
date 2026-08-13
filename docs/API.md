# Kryptostorage API

Base URL: `/api`

All mutating requests require the `x-csrf-token` header. Fetch a token with `GET /csrf-token`; the same value is also set in the `csrfToken` cookie.

## Authentication

- `POST /auth/register` body: `{ fullName, email, password }`
  - Returns `{ user, recoveryPhrase }`. The recovery phrase is shown only once.
- `POST /auth/login` body: `{ email, password }`
  - Sets HTTP-only access and refresh cookies.
- `POST /auth/logout`
- `POST /auth/refresh`
- `POST /auth/forgot-password` body: `{ email }`
- `POST /auth/reset-password` body: `{ email, recoveryPhrase, newPassword }`
- `POST /auth/change-password` body: `{ currentPassword, newPassword }`
- `DELETE /auth/account`

## Users

- `GET /users/me`
- `PUT /users/me` body: `{ fullName?, profileImage? }`
- `GET /users/search?q=term`

## Media

- `POST /audio/upload` multipart field: `audio`; accepts one or more files in the same request.
- `GET /audio?page=1&limit=12&sort=newest&q=voice`
- `GET /audio/:id`
- `DELETE /audio/:id`
- `POST /audio/decrypt` body: `{ shareId?, audioId?, password }`
  - Returns decrypted audio, image, or video bytes when the requesting user has a valid share.

## Sharing

- `POST /share` body: `{ audioId, receiverEmail, permission }`
- `GET /share/received`
- `GET /share/sent`
- `DELETE /share/:id`

## Admin

- `GET /admin/stats` requires the `admin` role.
