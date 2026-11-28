# Testing HaRemoteLab

## Automated repository checks

The GitHub Actions workflow runs on pushes to `main`, pull requests, and manual dispatch.
It checks Python style with Ruff, compiles the integration modules, parses all JSON files,
and runs repository smoke tests.

Run the same checks locally:

```bash
python -m pip install ruff pytest
ruff check .
python -m compileall -q custom_components tests
python -c "import json, pathlib; [json.loads(p.read_text(encoding='utf-8')) for p in pathlib.Path('.').rglob('*.json')]"
pytest -q
```

The account API contract tests verify that the repository clearly marks registration as
not deployed, preserves the 48-hour one-time trial rules, and documents the boundaries
around Home Assistant data and credentials. These are documentation/contract checks only;
they do not call or validate a running account service.

## Account API scaffold

The `account-api/` folder provides a separate FastAPI + PostgreSQL Compose project.
It currently implements only liveness and readiness endpoints. It has not yet been
deployed or tested on the VPS. After deployment, verify:

```bash
curl -fsS https://api.haremotelab.it/health/live
curl -fsS https://api.haremotelab.it/health/ready
```

The readiness check verifies database connectivity. No account, trial, session or payment
endpoint is available at this stage.

## Home Assistant runtime test still required

These checks verify repository structure and basic source integrity. They do **not** prove
that the integration loads in a live Home Assistant instance or that its WebSocket command
works against every supported Home Assistant release.

The first runtime trial must be performed on a disposable/test Home Assistant instance:

1. Install the integration as a custom integration.
2. Restart Home Assistant and add HaremoteLab from **Settings → Devices & services**.
3. Connect an authenticated Home Assistant WebSocket client.
4. Send `{"id": 1, "type": "haremotelab/entities"}`.
5. Confirm the response contains an `entities` array and a matching `count`.
6. Repeat with a domain filter, for example `{"id": 2, "type": "haremotelab/entities", "domain": "light"}`.

Do not use a production installation for the first trial. No service-control command is exposed
at this stage; entity discovery is read-only.
