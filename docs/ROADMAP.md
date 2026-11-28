# Roadmap

## Phase 1 — Integration foundation

- [x] Repository structure
- [x] HACS metadata and one-click repository link
- [x] Initial integration manifest and config flow
- [ ] Validate against supported Home Assistant releases
- [x] Automated smoke tests and CI workflow

## Phase 2 — Real Home Assistant data

- [x] Read-only WebSocket command for entity snapshots
- [x] Optional filter by entity domain
- [x] Return basic metadata and area assignment
- [ ] Verify runtime compatibility in a real Home Assistant instance
- [ ] Add automated tests for WebSocket behavior
- [ ] Add live-update client and automated tests
- [ ] Safe, validated service calls

## Phase 3 — Dashboard MVP

- [x] First responsive read-only sidebar panel
- [x] Show entity counts and domain count
- [x] Search entities by name, ID, or domain
- [ ] Rooms, areas, and entity cards
- [ ] Dedicated live state updates and accessible controls

## Phase 4 — Advanced capabilities

- [ ] Italian natural-language assistant
- [ ] Proactive suggestions and notifications
- [ ] Energy and security views
- [ ] Optional 3D floor plans
