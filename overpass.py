"""Resilient access to public Overpass API servers.

Public instances are shared resources. Use a single attempt per server, respect
HTTP 429, rotate only on failure and avoid re-contacting hosts during cooldown.
No tokens or full URLs are returned in diagnostics.
"""
from __future__ import annotations

import os
import time
from urllib.parse import urlsplit

import httpx

DEFAULT_SERVERS = (
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://ovp.dresel.systems/api/interpreter",
)

# Each server gets one bounded attempt, not repeated rapid requests.
TIMEOUT_SECONDS = min(60.0, max(5.0, float(os.getenv("BUGA_OVERPASS_TIMEOUT", "18"))))
COOLDOWN_SECONDS = max(15.0, float(os.getenv("BUGA_OVERPASS_COOLDOWN", "45")))
SERVER_COOLDOWNS: dict[str, float] = {}


class OverpassUnavailable(Exception):
    """Raised when no configured Overpass instance can serve the query."""

    def __init__(self, attempts):
        self.attempts = attempts
        super().__init__("All configured Overpass servers are unavailable")


def configured_servers():
    """Read optional ordered servers, preserving old BUGA_OVERPASS_URL settings."""
    configured = os.getenv("BUGA_OVERPASS_URLS", "").strip()

    if configured:
        candidates = configured.replace(";", ",").split(",")
    else:
        primary = os.getenv("BUGA_OVERPASS_URL", DEFAULT_SERVERS[0]).strip()
        candidates = [primary, *DEFAULT_SERVERS[1:]]

    servers = []
    for candidate in candidates:
        url = candidate.strip()
        if not url:
            continue

        parts = urlsplit(url)
        if parts.scheme != "https" or not parts.hostname:
            raise ValueError("Overpass URLs must use HTTPS and contain a hostname")
        if parts.username or parts.password or parts.query or parts.fragment:
            raise ValueError("Overpass URLs may not contain credentials or query parameters")
        if url not in servers:
            servers.append(url)

    if not servers:
        raise ValueError("At least one Overpass URL must be configured")

    return tuple(servers)


def server_name(url):
    """Host only, for safe source-status messages."""
    return urlsplit(url).hostname or "unknown"


def failure_reason(error):
    if isinstance(error, httpx.TimeoutException):
        return "timeout"
    if isinstance(error, httpx.HTTPStatusError):
        return f"HTTP {error.response.status_code}"
    if isinstance(error, httpx.RequestError):
        return "connection error"
    if isinstance(error, (ValueError, TypeError, KeyError)):
        return "invalid response"
    return "unavailable"


def cooldown_for(error):
    if isinstance(error, httpx.HTTPStatusError):
        if error.response.status_code == 429:
            retry_after = error.response.headers.get("Retry-After", "")
            seconds = float(retry_after) if retry_after.isdecimal() else 60.0
            return max(60.0, min(3600.0, seconds))
        if error.response.status_code in (400, 401, 403, 404, 406):
            return max(COOLDOWN_SECONDS, 300.0)
    return COOLDOWN_SECONDS


async def overpass_query(client, query, servers=None):
    """Return (JSON payload, diagnostics) from the first responding server.

    Diagnostics never include API secrets or full request URLs.
    """
    servers = tuple(servers) if servers is not None else configured_servers()
    if not servers:
        raise ValueError("At least one Overpass server is required")

    attempts = []
    for index, url in enumerate(servers):
        name = server_name(url)
        seconds_remaining = SERVER_COOLDOWNS.get(url, 0.0) - time.monotonic()

        if seconds_remaining > 0:
            attempts.append({"server": name, "result": "cooldown"})
            continue

        try:
            response = await client.post(
                url,
                data={"data": query},
                timeout=TIMEOUT_SECONDS,
                follow_redirects=False,
            )
            response.raise_for_status()
            payload = response.json()

            if not isinstance(payload, dict) or not isinstance(payload.get("elements"), list):
                raise ValueError("Unexpected Overpass response format")

            SERVER_COOLDOWNS.pop(url, None)
            attempts.append({"server": name, "result": "ok"})
            return payload, {
                "server": name,
                "fallback_used": index > 0,
                "attempts": attempts,
            }
        except (
            httpx.RequestError,
            httpx.HTTPStatusError,
            ValueError,
            TypeError,
            KeyError,
        ) as error:
            SERVER_COOLDOWNS[url] = time.monotonic() + cooldown_for(error)
            attempts.append({"server": name, "result": failure_reason(error)})
            # On malformed client queries, trying another instance cannot help.
            # A 429 is instance-specific and should proceed to another server,
            # without immediately repeating the request to the same instance.
            if isinstance(error, httpx.HTTPStatusError) and error.response.status_code == 400:
                break

    raise OverpassUnavailable(attempts)
