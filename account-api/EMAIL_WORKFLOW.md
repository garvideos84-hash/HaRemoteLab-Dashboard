# Email workflow bridge

The API sends account-email events to the n8n production webhook using HTTPS and
the `X-HaRemoteLab-Secret` header. The shared secret is configured only in the
VPS `.env` and the n8n runtime/workflow configuration; never commit it.

Required API environment variables:

- `EMAIL_WEBHOOK_URL`: production webhook URL.
- `EMAIL_WEBHOOK_SECRET`: long random shared secret.

The helper in `app/email.py` is intentionally not called by any public route yet.
Registration and verification endpoints will be added only with their database
schema, single-use token handling, rate limits, and verified email flow in place.
