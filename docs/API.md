# Kryptostorage API

Base URL: `/api`

Authenticated requests require `Authorization: Bearer <accessToken>`. Use `POST /auth/refresh` with a refresh token to rotate and receive a new token pair.

## Authentication

- `POST /auth/register` body: `{ fullName, email, password }`
  - Returns `{ user, accessToken, refreshToken, recoveryPhrase }`. The recovery phrase is shown only once.
- `POST /auth/login` body: `{ email, password }`
  - Returns `{ user, accessToken, refreshToken }`.
- `POST /auth/logout`
  - Requires `Authorization: Bearer <accessToken>`. Invalidates the stored refresh token for the current session.
- `POST /auth/logout-all`
  - Requires `Authorization: Bearer <accessToken>`. Increments the token version so existing access and refresh tokens stop working.
- `POST /auth/refresh` body: `{ refreshToken }`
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
