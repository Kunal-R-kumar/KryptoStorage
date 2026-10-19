# Production Deployment Guide

1. Build the client with `npm run build --prefix client`.
2. Deploy the server to a Node.js host with HTTPS termination.
3. Deploy the built client to a static host or CDN.
4. Set environment variables from `server/.env.example` with production secrets.
5. Use `STORAGE_DRIVER=cloudinary` with Cloudinary credentials.
6. Use a managed MongoDB database with backup retention.
7. Set `CLIENT_URL` to the deployed frontend origin.
8. Monitor API errors, auth failures, storage failures, and audit logs.
9. Rotate secrets periodically and after suspected compromise.

## Search visibility and branding

- Set `VITE_SITE_URL` to the canonical HTTPS origin before building the client. The landing page uses it for its canonical and social-share URLs; authenticated and account pages are marked `noindex`.
- Set `VITE_LOGO_URL` to the public path or absolute URL of your logo (for example, `/logo.svg`) and include that asset in the client `public` directory. Without it, the existing shield icon remains in use.
- Submit the deployed HTTPS site to Google Search Console and request indexing after verifying ownership. Search ranking cannot be guaranteed by metadata alone.

## Backend error email alerts

- Create an EmailJS service and an email template. Set the template recipient to `{{to_email}}` and include `{{message}}` in the email body.
- Set `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY`, `EMAILJS_PRIVATE_KEY`, and `ERROR_ALERT_TO_EMAIL` on the server. Keep the private key server-side; never add it to the client environment.
- Set `ERROR_ALERTS_MONGO_YOUTUBE_ONLY=true` (default) to email only errors identified as MongoDB/Mongoose or YouTube-related; other backend errors are filtered out. Set it to `false` to restore alerts for all HTTP 5xx responses, startup failures, uncaught exceptions, and unhandled promise rejections. Expected 4xx responses remain excluded when filtering is off. If any EmailJS setting is present, all five are required; when none are set, the server logs that alerts are disabled.

Security controls included in the codebase:

- bcrypt password and recovery phrase hashing with a configurable pepper.
- Bearer-token authorization and short-lived access tokens.
- Refresh token rotation and token version invalidation.
- Helmet, CORS allowlist, rate limiting, XSS sanitization, NoSQL sanitization, and HPP mitigation.
- AES-256-GCM file encryption before object storage.
- RSA-OAEP SHA-256 file-key wrapping for recipients.
