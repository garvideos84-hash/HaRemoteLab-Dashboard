"""Secure outbound email bridge to the HaRemoteLab n8n workflow."""

import json
import os
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


class EmailDeliveryError(RuntimeError):
    """Raised when the configured email workflow cannot accept a message."""


def send_account_email(event: dict) -> dict:
    """Send an allow-listed account email event to n8n over HTTPS."""
    webhook_url = os.environ.get("EMAIL_WEBHOOK_URL", "").strip()
    webhook_secret = os.environ.get("EMAIL_WEBHOOK_SECRET", "")

    if not webhook_url or not webhook_secret:
        raise EmailDeliveryError("Email delivery is not configured")
    if not webhook_url.startswith("https://"):
        raise EmailDeliveryError("Email webhook must use HTTPS")

    body = json.dumps(event, ensure_ascii=False).encode("utf-8")
    request = Request(
        webhook_url,
        data=body,
        headers={
            "Content-Type": "application/json",
            "X-HaRemoteLab-Secret": webhook_secret,
        },
        method="POST",
    )

    try:
        with urlopen(request, timeout=8) as response:
            if response.status < 200 or response.status >= 300:
                raise EmailDeliveryError("Email workflow rejected the request")
            raw = response.read(4096)
    except (HTTPError, URLError, TimeoutError, OSError):
        raise EmailDeliveryError("Email workflow is temporarily unavailable") from None

    try:
        result = json.loads(raw.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError):
        raise EmailDeliveryError("Email workflow returned an invalid response") from None

    if not isinstance(result, dict) or result.get("success") is not True:
        raise EmailDeliveryError("Email workflow did not confirm delivery")
    return result
