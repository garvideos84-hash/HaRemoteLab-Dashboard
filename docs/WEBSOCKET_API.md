# HaremoteLab WebSocket API

HaremoteLab currently exposes a read-only entity snapshot over Home Assistant's authenticated WebSocket connection.

## Command: `haremotelab/entities`

Request:

```json
{
  "id": 1,
  "type": "haremotelab/entities"
}
```

Optional domain filter:

```json
{
  "id": 2,
  "type": "haremotelab/entities",
  "domain": "light"
}
```

Response result:

```json
{
  "entities": [
    {
      "entity_id": "light.living_room",
      "domain": "light",
      "state": "on",
      "name": "Living room",
      "icon": null,
      "device_class": null,
      "unit_of_measurement": null,
      "area_id": "living_room",
      "last_changed": "2026-01-01T12:00:00+00:00"
    }
  ],
  "count": 1
}
```

The example is illustrative; actual values come from the connected Home Assistant instance.

## Security and scope

- The command uses Home Assistant's authenticated WebSocket connection.
- It returns a deliberately limited set of entity fields, not arbitrary entity attributes.
- This is a snapshot, not a live subscription. A dashboard can use Home Assistant's standard authenticated state-change event subscription for live updates.
- No device-control command is exposed yet. Service calls will be implemented separately with explicit validation and safety checks.
