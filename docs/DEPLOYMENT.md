# Production Deployment Guide

1. Build the client with `npm run build --prefix client`.
2. Deploy the server to a Node.js host with HTTPS termination.
3. Deploy the built client to a static host or CDN.
4. Set environment variables from `server/.env.example` with production secrets.
5. Use `STORAGE_DRIVER=cloudinary` with Cloudinary credentials.
6. Use a managed MongoDB database with backup retention.
7. Set `CLIENT_URL` to the deployed frontend origin.
8. Enable secure cookies by running with `NODE_ENV=production`.
9. Monitor API errors, auth failures, storage failures, and audit logs.
10. Rotate secrets periodically and after suspected compromise.

Security controls included in the codebase:

- bcrypt password and recovery phrase hashing with a configurable pepper.
- HTTP-only token cookies and short-lived access tokens.
- Refresh token rotation and token version invalidation.
- SameSite cookies and CSRF token validation.
- Helmet, CORS allowlist, rate limiting, XSS sanitization, NoSQL sanitization, and HPP mitigation.
- AES-256-GCM file encryption before object storage.
- RSA-OAEP SHA-256 file-key wrapping for recipients.
