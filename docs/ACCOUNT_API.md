# HaRemoteLab Account API — contract draft

Status: design specification plus an initial health-check-only deployment scaffold. No account registration or licensing endpoint is deployed. The Home Assistant integration must not present registration, login, trial or purchase routes as working until a production service implements and publishes this contract.

## Product rules

- The HaRemoteLab account is the licensing identity.
- A Premium trial lasts 48 hours and can be granted once per account.
- Trial registration asks only for email and password. No payment details are collected.
- One account can use its entitlement on multiple client devices. Any future concurrent-session policy must be explicit and enforced by the service.
- Trial expiry disables Premium-only features but never deletes preferences or disables core Home Assistant controls.
- A later one-time purchase can grant a durable entitlement to the same account.

## Current implementation status

The `account-api/` directory contains a FastAPI service and isolated PostgreSQL Compose deployment. Only `GET /health/live` and `GET /health/ready` exist. No account data schema, registration, password handling, email delivery, sessions, trials, entitlement, or payment processing has been implemented. See [deployment guide](ACCOUNT_API_DEPLOYMENT.md).

## Transport and common rules

- HTTPS only; reject cleartext HTTP in production.
- JSON request and response bodies, UTF-8.
- Version routes under `/v1`.
- Never transmit Home Assistant entity states, entity names, history, long-lived access tokens, or service credentials to the licensing service.
- Never put account passwords, access tokens, refresh tokens, or payment secrets in logs.
- Apply rate limits to registration, login, password reset, and token refresh.
- Use generic authentication errors so the API does not reveal whether an email address is registered.
- Passwords are processed by the account service using a modern password-hashing scheme (Argon2id or an equivalently appropriate managed identity provider). Plaintext passwords are never persisted.
- Verify email ownership before allowing account recovery or purchase operations.

## Endpoints

### Register account

`POST /v1/accounts`

Request:
```json
{ "email": "user@example.com", "password": "user-chosen-password" }
```

Creates an account in an unverified state and sends an email verification link. Registration itself does not require or request billing information.

Response (illustrative):
```json
{ "account_id": "opaque-id", "email_verification_required": true }
```

Do not automatically grant a trial until the account has passed the service's email-verification and abuse-prevention checks.

### Verify email

`POST /v1/accounts/verify-email`

Request:
```json
{ "verification_token": "single-use-token" }
```

A successful verification marks the account verified. Tokens must be single-use and expire.

### Start 48-hour trial

`POST /v1/trials`

Requires an authenticated, verified account. No payment method is requested.

Response:
```json
{
  "plan": "premium_trial",
  "trial_status": "active",
  "started_at": "2026-01-01T12:00:00Z",
  "expires_at": "2026-01-03T12:00:00Z",
  "premium": true
}
```

A second attempt for the same account must return the existing trial/entitlement state or a stable `trial_already_used` result. It must never reset or extend the 48-hour period.

### Login

`POST /v1/sessions`

Request:
```json
{ "email": "user@example.com", "password": "user-chosen-password" }
```

Response:
```json
{
  "access_token": "short-lived-token",
  "refresh_token": "rotating-refresh-token",
  "token_type": "Bearer",
  "expires_in": 900
}
```

Use short-lived access tokens and rotating, revocable refresh tokens. Store tokens in Home Assistant's protected config-entry storage, never in the frontend or repository. If the supported Home Assistant storage model cannot protect a value adequately, use a server-side session design rather than browser localStorage.

### Current entitlement

`GET /v1/me/entitlement`

Requires an authenticated session.

Response:
```json
{
  "account_id": "opaque-id",
  "plan": "free",
  "premium": false,
  "trial_status": "expired",
  "trial_expires_at": "2026-01-03T12:00:00Z",
  "features": [],
  "license_status": "none"
}
```

The service is authoritative for plan, trial expiry, and feature entitlements. Clients must not infer entitlement from a locally editable flag.

### Refresh session

`POST /v1/sessions/refresh`

Rotates the refresh token and returns a new short-lived access token. Reuse of a previously rotated token must revoke the affected token family and require reauthentication.

### Logout / revoke session

`DELETE /v1/sessions/current`

Revokes the current refresh session. Account-wide session revocation should also be available through account security controls.

### Purchase and restore

Purchase checkout and payment-provider webhooks are intentionally not specified until a provider, merchant jurisdiction, tax handling, refund policy, and customer-support process are selected. Payment provider secrets and webhook signing keys remain server-side only.

After confirmed payment, the service updates the account entitlement. The integration then reads the new entitlement; reinstalling Home Assistant or recreating the account is not required.

## Home Assistant integration behavior

- Account registration/login UI is shown only when the user explicitly chooses to connect an account or start the trial.
- Trial activation requires a verified account and a successful server response.
- The integration periodically refreshes entitlement and also refreshes after login, trial activation, purchase restore, and Home Assistant startup.
- A server-reported expiry disables only Premium capabilities. It does not erase any data or settings.
- If the licensing API is temporarily unavailable, retain the last signed/validated entitlement for a bounded grace period, show a clear connectivity warning, and keep all core Home Assistant controls operational. Do not silently extend the trial.
- A cached entitlement must be integrity-protected and have a strict maximum age. The exact grace period must be selected before launch.
- Premium gating must be enforced in trusted integration/backend code for privileged operations, not only by hiding frontend buttons.
- Feature names and entitlements are allow-listed by the integration; arbitrary server-provided code or executable configuration is never accepted.

## Privacy and account lifecycle

- Collect only email, authentication data, entitlement state, and minimal security/session metadata needed to operate the account.
- Do not upload Home Assistant inventory or telemetry for licensing.
- Publish privacy, retention, deletion, account export, recovery, and support policies before public registration.
- Account deletion and subscription cancellation must not delete Home Assistant entities or local dashboard preferences.
- Define how a paid entitlement is restored after password recovery and on a second device.

## Decisions required before production

1. Confirm the API host under the HaRemoteLab domain and who operates/deploys it.
2. Select the identity/email delivery provider and password recovery flow.
3. Select the payment provider and one-time purchase/refund rules.
4. Set the bounded offline entitlement-cache grace period.
5. Define any fair-use session/device policy while keeping ordinary phone + wall-tablet use supported.
6. Complete security review, privacy documentation, and integration tests against a staging API.
