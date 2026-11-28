# HaremoteLab

HaremoteLab is an Italian-first Home Assistant companion project for a responsive smart-home dashboard and safe control of Home Assistant entities.

## Project status

Built from zero. Home Assistant remains the source of truth for devices, entities, states, services, automations, and permissions.

## Planned distribution

- HACS custom integration
- Optional Home Assistant add-on for auxiliary services, if needed
- Dedicated responsive dashboard

## Development principles

- Use supported Home Assistant APIs.
- Require explicit, permission-aware actions for device control.
- Never commit credentials, tokens, or personal configuration.
- Make cloud AI opt-in and document data flows clearly.
- Deliver a working MVP before advanced 3D visualization or proactive AI.

## Initial roadmap

1. Establish the HACS integration skeleton and configuration flow.
2. Discover and expose Home Assistant entities and states.
3. Add safe service calls with validation and error handling.
4. Build the responsive dashboard.
5. Evaluate optional assistant, automation, and 3D capabilities.
