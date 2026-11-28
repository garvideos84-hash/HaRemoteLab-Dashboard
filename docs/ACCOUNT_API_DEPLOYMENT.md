# Account API — initial VPS deployment

This directory contains an isolated FastAPI + PostgreSQL foundation. It is not yet
the production account/licensing service: registration, email verification, login,
sessions, trial activation, entitlement and payments are deliberately not exposed.

## Network layout

- Nginx terminates HTTPS for `api.haremotelab.it`.
- The API container is published only on host loopback `127.0.0.1:8089`.
- PostgreSQL has no published host port and is reachable only on the private,
  internal Docker network `haremotelab-account-internal`.
- The named volume `haremotelab-account-postgres` persists database files.
- This Compose project does not join or modify the existing n8n/assistenza networks,
  containers, or databases.

## Deploy on the VPS

1. Clone or update this repository, then enter `account-api`.
2. Create the private environment file:

   ```bash
   cp .env.example .env
   ```

3. Edit `.env` and set `POSTGRES_PASSWORD` to a unique, randomly generated value.
   Keep `.env` private; never paste it into chat or commit it.
4. Build and start only this Compose project:

   ```bash
   docker compose up -d --build
   docker compose ps
   ```

5. Check the API through Nginx:

   ```bash
   curl -fsS https://api.haremotelab.it/health/live
   curl -fsS https://api.haremotelab.it/health/ready
   ```

Expected responses are JSON with `"status":"ok"`; readiness also reports the database.
The readiness endpoint returns HTTP 503 if PostgreSQL is unavailable.

## Operations

- Logs: `docker compose logs --tail=100 api db`
- Stop without deleting data: `docker compose down`
- Update after pulling code: `docker compose up -d --build`
- Do not use `docker compose down -v` unless intentionally deleting the database.
- Backups and restore procedures must be configured and tested before production use.

## Before enabling account registration

Implement and review email delivery and verification, Argon2id password hashing,
rate limiting, account recovery, short-lived access tokens, rotating/revocable refresh
tokens, trial idempotency, entitlement enforcement, audit/security logging, backups,
privacy/retention/deletion workflows, and automated security tests. Do not collect
payment details for the 48-hour trial. Never send Home Assistant entity data or
credentials to this service. Do not expose registration/trial UI in Home Assistant
until these routes are implemented and tested.
