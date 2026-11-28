"""Repository-level smoke tests; these do not replace Home Assistant runtime tests."""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INTEGRATION = ROOT / "custom_components" / "haremotelab"


def test_integration_manifest_is_valid() -> None:
    manifest = json.loads((INTEGRATION / "manifest.json").read_text(encoding="utf-8"))
    assert manifest["domain"] == "haremotelab"
    assert manifest["config_flow"] is True
    assert manifest["version"]


def test_required_integration_modules_exist() -> None:
    for filename in ("__init__.py", "config_flow.py", "const.py", "websocket_api.py"):
        assert (INTEGRATION / filename).is_file()


def test_read_only_entity_command_is_documented() -> None:
    source = (INTEGRATION / "websocket_api.py").read_text(encoding="utf-8")
    documentation = (ROOT / "docs" / "WEBSOCKET_API.md").read_text(encoding="utf-8")
    assert "haremotelab/entities" in source
    assert "haremotelab/entities" in documentation
    assert "async_all()" in source
