# Account management and authentication

## Initial repository audit

StudyPulse is a React/Vite frontend and an Express 5/Mongoose backend. The backend uses ES modules, Zod request validation, Argon2id password hashing, JWT access tokens, and MongoDB-backed refresh sessions. There were no automated backend tests or account-management API docs when this work began; the backend's `test` script was a placeholder.

| Feature | Before this implementation | Implemented |
|---|---|---|
| Change Password | Not available; registration and login used Argon2id | Authenticated API and Settings form; current password required; existing sessions revoked |
| Forgot/Reset Password | No email service or recovery flow | Resend service, hashed one-time tokens, public pages, rate limits |
| Delete Account | Not available; listed in the MVP-C roadmap | Password-confirmed endpoint and Settings confirmation dialog; scoped removal of user-owned records |

### Existing authentication and frontend

- Registration normalizes email and hashes passwords with Argon2id.
- Login creates a 15-minute JWT access token and a 30-day refresh session. The refresh token is stored as a SHA-256 hash and rotated on refresh.
- The refresh credential is an HttpOnly cookie scoped to `/api/v1/auth`; production cookies are Secure and SameSite=None. Access tokens stay in JavaScript memory and are not stored in localStorage.
- Authenticated requests validate the JWT, live refresh-session record, and user's `tokenVersion`.
- Logout revokes the associated refresh session and clears the cookie. Settings are updated through the authenticated `PATCH /api/v1/users/me` endpoint.
- CORS allows configured frontend origins. Refresh and logout also reject browser requests with disallowed origins.
- The frontend already had a Login page, Settings page, auth context, reusable API client, and common form/card styling.

### MongoDB models and ownership

| Model / collection | Ownership and references |
|---|---|
| `User` | Account root; password hash is excluded from normal queries and JSON |
| `RefreshSession` | `userId` references `User`; refresh values are hashed; expiry TTL index |
| `Subject` | `ownerId` references `User` |
| `Task` | `ownerId` references `User`; `subjectId` references `Subject` |
| `StudySession` | `ownerId` references `User`; may reference a subject, task, and source timer |
| `ActiveTimer` | `ownerId` references `User`; may reference a subject and task |
| `TestResult` | `ownerId` references `User`; may reference sessions and tasks |
| `PasswordResetToken` | Added by this implementation; `userId` references `User`; stores only the SHA-256 token hash |

User-owned records use `ownerId` or `userId`; cross-record references do not cascade automatically. Account deletion explicitly scopes cleanup to the authenticated user's ID and leaves ordinary task-deletion behavior unchanged.

### Existing cleanup/security observations

- Passwords were already Argon2id-hashed, refresh tokens were already rotated and hashed, and the auth cookie was already HttpOnly.
- Access-token authentication already checked the backing refresh session, allowing password-change/reset session revocation to take effect immediately.
- A public temporary `/api/v1/debug-check` route was present and had no in-repository callers. It returns only a fixed diagnostic message and was left unchanged to avoid removing a potentially used deployment check.
- No real Resend key or verified sender was available for this implementation, so real email delivery has not been verified.

## Scope and implementation

Change Password and Delete Account correspond to P1 candidates in the original product scope. Forgot Password and Reset Password are an approved addition for this implementation; they are not represented as original PRD requirements.

### Change Password

The authenticated user ID comes only from `requireAuth`. The service loads the password hash explicitly, verifies the current password through the existing `User.comparePassword` method, hashes the new password with the same Argon2id helper used by registration, and atomically updates the hash plus `tokenVersion`. It revokes all refresh sessions, invalidates pending reset tokens, and clears the current refresh cookie. The frontend clears its in-memory access token and redirects to sign-in.

### Forgot Password and Reset Password

Forgot-password requests normalize email and always return the same `202` message whether the address exists or delivery is unavailable. The message does not claim that email was sent. Provider failure is logged with only a safe error type; the generated token record is removed after delivery failure.

For registered accounts, the service generates 32 random bytes, stores only their SHA-256 hash and the user's current `tokenVersion`, and sends a 20-minute reset link using Resend. The token is placed in the URL fragment (`#token=...`) rather than the query string so it is not sent to the frontend host in the HTTP request or Referer header. The reset page reads and removes the fragment from browser history. The reset operation atomically consumes one unexpired token, changes the Argon2id hash, increments the user's `tokenVersion` (which also invalidates any remaining reset tokens), removes outstanding reset-token records, and revokes refresh sessions.

`PasswordResetToken` has an expiry index with MongoDB TTL cleanup. TTL deletion is asynchronous, so every reset query independently checks `expiresAt > now`.

### Delete Account

The endpoint verifies the current password and removes the authenticated user's records from `TestResult`, `StudySession`, `ActiveTimer`, `Task`, `Subject`, `PasswordResetToken`, and `RefreshSession`, then deletes the `User` document. Every collection deletion is filtered by the verified user's `ownerId`/`userId`; the user document is deleted last.

The backend checks transaction capability with a read-only MongoDB `hello` command. The configured MongoDB deployment reported transaction support during implementation, so deletion uses a MongoDB transaction there. If a standalone deployment is used, the same owner-scoped operations run sequentially and idempotently; refresh sessions and the user are removed last so interrupted cleanup can be retried after signing in again.

## API contract

All responses use the existing `{ success, message?, data?, error? }` style. Request bodies are validated with strict Zod schemas. Password values and reset tokens are never returned.

| Method and endpoint | Authentication | Request body | Success | Main errors |
|---|---|---|---|---|
| `POST /api/v1/auth/change-password` | Bearer access token | `{ currentPassword, newPassword, confirmPassword }`; new password 10–128 chars and confirmation must match | `200`; refresh cookie cleared | `400` validation, `401` wrong current password/session, `409` concurrent password change, `429` rate limit |
| `POST /api/v1/auth/forgot-password` | Public | `{ email }`; normalized and valid email | `202` generic response for registered, unknown, and email-delivery-failure cases | `400` invalid email, `429` rate limit |
| `POST /api/v1/auth/reset-password` | Public | `{ token, newPassword, confirmPassword }`; token format and password confirmation validated | `200`; all sessions and reset tokens invalidated | `400` invalid/expired/used token or invalid fields, `429` rate limit |
| `DELETE /api/v1/users/me` | Bearer access token | `{ currentPassword }` | `200`; refresh cookie cleared and owned data removed | `400` invalid body, `401` wrong current password/session, `429` rate limit |

Rate limits are five change-password and forgot-password attempts per 15 minutes, ten reset attempts per 15 minutes, and five account-deletion attempts per 15 minutes. They use the existing `express-rate-limit` in-memory store; multi-instance deployments should configure a shared store if a global limit is required.

## Environment and local use

Copy `backend/.env.example` to `backend/.env`, then set the normal database/JWT values for a development environment. The example defaults to local MongoDB at `127.0.0.1:27017/studypulse_dev`; replace `MONGODB_URI` with the commented Atlas SRV option to use a development Atlas cluster. Use a dedicated Atlas database user, URL-encode special characters in its password, and allow your development machine's IP in Atlas Network Access. Keep credentials only in the ignored `backend/.env`; never commit an Atlas URI or use production data for local/destructive testing. Connection options are left at the MongoDB driver's defaults apart from the existing 5-second server-selection timeout, which avoids arbitrary pool sizing for this low-volume development application.

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | Always | Backend database connection |
| `JWT_SECRET` | Always | Access-token signing secret, at least 32 characters |
| `PORT` | No; defaults to `5000` | Backend listener |
| `NODE_ENV` | No; defaults to `production` | Use `development` locally |
| `CLIENT_ORIGIN` | Always | Comma-separated allowed browser origins |
| `RESEND_API_KEY` | Required in production | Private Resend API key; never put in Vite variables |
| `RESEND_FROM_EMAIL` | Required in production | Sender using a verified Resend domain |
| `FRONTEND_URL` | Optional override | Reset-link fallback; otherwise use an HTTPS origin from `CLIENT_ORIGIN` in production. Browser requests use their allowed `Origin`. |

Resend credentials may remain empty in local development. If either `RESEND_API_KEY` or `RESEND_FROM_EMAIL` is configured, both must be set. `CLIENT_ORIGIN` supplies the fallback reset-link origin; set `FRONTEND_URL` only when you need to override it. In production, `CLIENT_ORIGIN` must include an HTTPS frontend origin. Restart the backend after changing environment settings. Resend's `onboarding@resend.dev` test sender can only deliver to the email address verified on your Resend account. Sending to app users requires a sender on a domain verified with Resend.

The Settings interface currently has no data-export API contract, so JSON/CSV downloads remain unavailable. Password recovery is implemented through the existing Resend-backed forgot/reset endpoints and requires valid local or production mail-provider configuration for delivery.

## Deployment

1. In Resend, create an API key and verify the sender domain through the DNS records Resend provides.
2. In the existing backend hosting service (the deployment currently uses Render conventions), configure `RESEND_API_KEY` and `RESEND_FROM_EMAIL`. Keep `RESEND_API_KEY` only in backend environment settings.
3. Set `CLIENT_ORIGIN` to the deployed frontend origin; the backend derives its fallback reset-link URL from it. Optionally set `FRONTEND_URL` to override that fallback. Keep `MONGODB_URI`, `JWT_SECRET`, and `NODE_ENV=production` configured on the backend.
4. Configure the frontend's `VITE_API_BASE_URL` as `https://<backend-host>/api/v1`; do not add email credentials to any `VITE_` variable.
5. Redeploy, request a reset for a controlled account, confirm receipt from the verified sender, use the link once, and verify that a second use is rejected. This real-provider step was not executable here. Provider errors are logged server-side with the sanitized provider message and HTTP status; the public response stays generic to prevent account enumeration.

## File map

- Backend auth behavior is in `backend/src/modules/auth/auth.controller.js`, `auth.routes.js`, `auth.service.js`, `auth.validation.js`, and the new `auth.cookies.js`, `password.service.js`, and `password-reset.service.js`.
- Email sending is isolated in `backend/src/services/email/passwordResetEmail.js`; hashed reset records are defined in `backend/src/models/PasswordResetToken.js`.
- Account deletion and settings endpoints are in `backend/src/modules/users/`; transaction capability detection is in `backend/src/config/database.js`, and production mail configuration validation is in `backend/src/config/env.js`.
- Frontend flows are in `frontend/src/pages/ForgotPasswordPage.jsx`, `ResetPasswordPage.jsx`, `frontend/src/features/settings/AccountSecurity.jsx`, and the auth/settings API helpers. `AuthContext` clears local in-memory auth after revocation.
- `backend/tests/` contains service unit tests and an optional isolated MongoDB deletion integration test. `backend/.env.example`, `README.md`, and this document cover local setup, scope, APIs, and deployment.
- No files were removed. The temporary public `/api/v1/debug-check` route in `backend/src/app.js` had no in-repository callers, but was retained to avoid removing a potentially used deployment diagnostic.

## Tests and verification

The backend now uses Node's built-in test runner (`npm test`) because no test framework existed. Unit tests isolate Mongoose model calls with stubs and cover password validation/hash/login/session revocation, token hashing/expiry/single-use, Resend success/failure, and owner-scoped transactional/fallback deletion. An optional integration test seeds all user-owned collections and confirms another user's records remain. It requires `TEST_MONGODB_URI`, whose database name must contain `test`; it refuses the configured production host and uses a unique per-run database that it drops after the test.

The configured MongoDB transaction-capability check was read-only. No destructive tests were run against the configured database, and the optional integration test was skipped because no separate test URI was configured. To run it against a local test MongoDB, set `TEST_MONGODB_URI=mongodb://127.0.0.1:27017/studypulse_test` in the test process and run `npm test`. Real Resend delivery remains a deployment/testing step.

The backend dependency audit was clean after applying compatible production updates and pinning the affected Nodemon development release; `npm audit --omit=dev` reported zero vulnerabilities.

## Changelog

- **2026-12-05:** Added Change Password and permanent account deletion workflows, and implemented the approved Forgot Password/Reset Password scope addition using Resend. Added reset-token storage, environment configuration, API documentation, isolated service-level tests, and compatible dependency security updates.
