"""HaremoteLab integration entry point."""

from __future__ import annotations

from pathlib import Path

from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant

from .const import DOMAIN
from .websocket_api import async_register_websocket_api

PANEL_URL = f"/{DOMAIN}_panel"
PANEL_FILE = "haremotelab-panel.js"


async def async_setup(hass: HomeAssistant, config: dict) -> bool:
    """Set up HaremoteLab."""
    async_register_websocket_api(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up HaremoteLab from a config entry."""
    hass.data.setdefault(DOMAIN, {})
    hass.data[DOMAIN][entry.entry_id] = {}

    if not hass.data[DOMAIN].get("_static_registered"):
        panel_file = Path(__file__).parent / "frontend" / PANEL_FILE
        await hass.http.async_register_static_paths(
            [StaticPathConfig(PANEL_URL, str(panel_file), cache_headers=False)]
        )
        hass.data[DOMAIN]["_static_registered"] = True

    await panel_custom.async_register_panel(
        hass,
        webcomponent_name="haremotelab-panel",
        frontend_url_path=DOMAIN,
        sidebar_title="HaremoteLab",
        sidebar_icon="mdi:home-automation",
        module_url=f"{PANEL_URL}/{PANEL_FILE}",
        embed_iframe=False,
        require_admin=False,
    )
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload a config entry."""
    hass.data.get(DOMAIN, {}).pop(entry.entry_id, None)
    frontend.async_remove_panel(hass, DOMAIN, warn_if_unknown=False)
    return True
