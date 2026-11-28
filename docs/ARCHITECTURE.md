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
