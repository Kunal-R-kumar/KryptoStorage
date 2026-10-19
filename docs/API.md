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
- `POST /users/me/mystery-spell/open` body: `{ magicspell }`
  - Verifies `magicspell` against the server-side bcrypt hash, makes the configured playlist's videos unlisted, and returns `{ sessionId, expiresAt, playlistId, playlistVideos }`. Each playlist video includes `{ id, title, thumbnail }` for the profile's playlist tab.
- `POST /users/me/mystery-spell/close` body: `{ sessionId }`
  - Closes the access session identified by its unguessable `sessionId` revoke token and makes the videos private when no other access sessions remain. This close-only endpoint does not require a login so browsers can send it during tab exit.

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

## Mystery playlist configuration

Set `MYSTERY_SPELL_HASH`, YouTube OAuth client credentials and refresh token, and `MYSTERY_YOUTUBE_PLAYLIST_ID` in the server environment. The backend gets video IDs directly from the playlist. Generate the spell hash from the server directory with `npm run hash:mystery-spell`; the script uses `PASSWORD_PEPPER`, so configure it first. Do not put the spell itself in frontend environment variables.

The OAuth refresh token must belong to the YouTube channel that owns the configured playlist and include the `https://www.googleapis.com/auth/youtube.force-ssl` scope. The server discovers every video currently in that playlist using YouTube Data API `playlistItems.list` (including all result pages), then uses `videos.update` to set those videos to `unlisted` after a valid spell and back to `private` when the last session closes or reaches its one-hour expiry. No individual video IDs are needed in the environment. The profile page sends a best-effort close request on tab exit; the persisted server-side expiry is the fallback if the browser or computer closes without delivering that request. Expired sessions are reconciled every 15 seconds while the server is running. When an app user refreshes their app token, logs out, logs out all devices, changes/resets their password, or deletes their account, their mystery sessions are ended and the playlist is made private if no other active user's session remains. The backend and database must remain online to make the timed YouTube API call; if the backend is offline at expiry, it will restore privacy after it starts again.
