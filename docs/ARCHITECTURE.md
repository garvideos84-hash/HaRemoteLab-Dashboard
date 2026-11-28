# Architecture

## Source of truth

Home Assistant remains authoritative for devices, entity states, services, automations, and user permissions.

## Planned components

- **Custom integration:** configuration, discovery, and a controlled interface to Home Assistant.
- **Dashboard:** responsive web interface for mobile, tablet, wall displays, and desktop.
- **Optional add-on:** auxiliary processes only when integration-level functionality is insufficient.
- **Assistant services:** optional AI layer; cloud processing must be opt-in and documented.

## Security principles

- Do not store Home Assistant long-lived access tokens in the repository.
- Do not bypass Home Assistant permissions or service validation.
- Keep read operations distinct from actions that change device state.


## Account, free trial, and Premium licensing

The licensing identity is the HaRemoteLab account, not an individual Home Assistant installation.

### Trial and account flow

- Starting the 48-hour Premium trial requires only an email address and password.
- No payment method or billing details are requested to start the trial.
- The trial is granted once per account and its start/expiry timestamps are authoritative on the HaRemoteLab service.
- The Home Assistant integration authenticates to the official HaRemoteLab API over HTTPS and retrieves the account entitlement and trial expiry.
- Passwords are handled only by the account service using a modern password-hashing/authentication system. The integration must never log, expose, or store a plaintext password.
- The API returns a limited entitlement response (for example: account identifier, plan, trial status, expiry, and licensed-device policy), not payment credentials.

### Expiry and purchase

- When the server-reported trial expires, Premium-only interface and service features are disabled; free/core Home Assistant controls remain available.
- Expiry must not delete user settings, favorites, icon choices, room preferences, or other locally stored configuration.
- Purchasing or restoring a license for the same account re-enables eligible Premium features without reinstalling the integration.
- A one-time purchase can be supported later by changing the account entitlement on the service; the account remains the licensing identity.

### Multiple devices

- One account may be used on multiple authorized clients (for example, a wall tablet and a phone).
- Device/session limits, if introduced, must be explicit product policy and enforced by the service, not inferred from a Home Assistant installation fingerprint.
- Account recovery and session revocation must be supported before public commercial launch.

### Security and implementation boundary

- No fake/offline Premium unlock or client-side-only license flag is acceptable.
- The browser may display entitlement state, but it is not the authority for granting Premium.
- The API base URL, authentication protocol, token refresh/revocation, rate limits, privacy policy, and purchase provider must be defined before enabling registration or payment UI.
- Do not send Home Assistant entity states, names, history, or credentials to the licensing API; licensing requests should contain only account/session and minimal device-client metadata.
- If the licensing service is unavailable, preserve safe core Home Assistant functionality and use a clearly communicated, bounded entitlement-cache policy rather than locking users out of essential controls.
