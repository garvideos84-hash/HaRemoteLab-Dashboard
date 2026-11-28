"""Read-only WebSocket API exposed by HaremoteLab."""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import entity_registry as er

from .const import DOMAIN


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/entities",
        vol.Optional("domain"): str,
    }
)
@callback
def websocket_get_entities(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return a minimal snapshot of entities known to Home Assistant."""
    requested_domain = msg.get("domain")
    registry = er.async_get(hass)
    entities = []

    for state in hass.states.async_all():
        domain = state.domain
        if requested_domain and domain != requested_domain:
            continue

        registry_entry = registry.async_get(state.entity_id)
        attributes = state.attributes
        entities.append(
            {
                "entity_id": state.entity_id,
                "domain": domain,
                "state": state.state,
                "name": attributes.get("friendly_name", state.name),
                "icon": attributes.get("icon"),
                "device_class": attributes.get("device_class"),
                "unit_of_measurement": attributes.get("unit_of_measurement"),
                "area_id": registry_entry.area_id if registry_entry else None,
                "last_changed": state.last_changed.isoformat(),
            }
        )

    entities.sort(key=lambda entity: (entity["domain"], entity["entity_id"]))
    connection.send_result(
        msg["id"],
        {
            "entities": entities,
            "count": len(entities),
        },
    )


@callback
def async_register_websocket_api(hass: HomeAssistant) -> None:
    """Register HaremoteLab WebSocket commands."""
    websocket_api.async_register_command(hass, websocket_get_entities)
