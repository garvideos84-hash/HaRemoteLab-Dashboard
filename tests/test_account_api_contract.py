"""Checks for the documented account API contract; no live API is implied."""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONTRACT = ROOT / "docs" / "ACCOUNT_API.md"
README = ROOT / "README.md"


def test_account_api_is_explicitly_a_design_only_contract() -> None:
    text = CONTRACT.read_text(encoding="utf-8")
    assert "design specification only" in text
    assert "No account server or registration endpoint is deployed yet" in text
    assert "Until these decisions and the service exist" in text


def test_trial_and_entitlement_rules_are_documented() -> None:
    text = CONTRACT.read_text(encoding="utf-8")
    assert "48 hours" in text
    assert "once per account" in text
    assert "must never reset or extend" in text
    assert "The service is authoritative" in text
    assert "disables only Premium capabilities" in text


def test_home_assistant_data_and_secrets_are_excluded_from_account_api() -> None:
    text = CONTRACT.read_text(encoding="utf-8")
    assert "Never transmit Home Assistant entity states" in text
    assert "long-lived access tokens" in text
    assert "never in the frontend or repository" in text
    assert "Do not upload Home Assistant inventory or telemetry" in text


def test_readme_links_account_api_and_does_not_claim_registration_is_live() -> None:
    text = README.read_text(encoding="utf-8")
    assert "[API account e licenze](docs/ACCOUNT_API.md)" in text
    assert "non è ancora attivo alcun sistema di registrazione o pagamento" in text
