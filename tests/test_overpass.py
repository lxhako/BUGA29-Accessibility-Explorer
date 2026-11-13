"""Overpass server failover tests. No external API calls or credentials required."""
import unittest
from unittest.mock import patch

import httpx

import overpass


class OverpassTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        overpass.SERVER_COOLDOWNS.clear()
        self.primary = "https://first.example/api/interpreter"
        self.backup = "https://second.example/api/interpreter"

    async def asyncTearDown(self):
        overpass.SERVER_COOLDOWNS.clear()

    async def test_success_on_primary(self):
        visited = []

        def handler(request):
            visited.append(request.url.host)
            return httpx.Response(200, json={"elements": []})

        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            data, info = await overpass.overpass_query(
                client, "[out:json];node(1);out;", servers=[self.primary, self.backup]
            )

        self.assertEqual(data["elements"], [])
        self.assertEqual(visited, ["first.example"])
        self.assertFalse(info["fallback_used"])

    async def test_timeout_falls_back(self):
        visited = []

        def handler(request):
            visited.append(request.url.host)
            if request.url.host == "first.example":
                raise httpx.ReadTimeout("simulated", request=request)
            return httpx.Response(200, json={"elements": [{"type": "node"}]})

        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            data, info = await overpass.overpass_query(
                client, "[out:json];out;", servers=[self.primary, self.backup]
            )

        self.assertEqual(visited, ["first.example", "second.example"])
        self.assertTrue(info["fallback_used"])
        self.assertEqual(info["server"], "second.example")
        self.assertEqual(data["elements"][0]["type"], "node")

    async def test_invalid_json_falls_back(self):
        def handler(request):
            if request.url.host == "first.example":
                return httpx.Response(200, text="<html>server overloaded</html>")
            return httpx.Response(200, json={"elements": []})

        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            data, info = await overpass.overpass_query(
                client, "query", servers=[self.primary, self.backup]
            )

        self.assertEqual(data["elements"], [])
        self.assertEqual(info["attempts"][0]["result"], "invalid response")
        self.assertTrue(info["fallback_used"])

    async def test_rate_limit_sets_cooldown(self):
        visited = []

        def handler(request):
            visited.append(request.url.host)
            if request.url.host == "first.example":
                return httpx.Response(429, headers={"Retry-After": "90"})
            return httpx.Response(200, json={"elements": []})

        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            _, first = await overpass.overpass_query(
                client, "query", servers=[self.primary, self.backup]
            )
            _, second = await overpass.overpass_query(
                client, "query", servers=[self.primary, self.backup]
            )

        self.assertEqual(first["attempts"][0]["result"], "HTTP 429")
        self.assertEqual(second["attempts"][0]["result"], "cooldown")
        self.assertEqual(visited, ["first.example", "second.example", "second.example"])

    async def test_all_servers_fail_with_redacted_diagnostics(self):
        def handler(request):
            raise httpx.ConnectError("contains sensitive upstream details", request=request)

        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            with self.assertRaises(overpass.OverpassUnavailable) as raised:
                await overpass.overpass_query(
                    client, "query", servers=[self.primary, self.backup]
                )

        self.assertEqual(len(raised.exception.attempts), 2)
        self.assertNotIn("sensitive", str(raised.exception.attempts))
        self.assertTrue(all(a["result"] == "connection error" for a in raised.exception.attempts))

    async def test_bad_request_does_not_failover(self):
        visited = []

        def handler(request):
            visited.append(request.url.host)
            return httpx.Response(400, text="Invalid query")

        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            with self.assertRaises(overpass.OverpassUnavailable):
                await overpass.overpass_query(
                    client, "invalid", servers=[self.primary, self.backup]
                )

        self.assertEqual(visited, ["first.example"])


class ConfigurationTests(unittest.TestCase):
    def test_custom_endpoint_order(self):
        with patch.dict("os.environ", {"BUGA_OVERPASS_URLS":
                   "https://a.example/api/interpreter,https://b.example/api/interpreter"}):
            self.assertEqual(overpass.configured_servers(),
                             ("https://a.example/api/interpreter",
                              "https://b.example/api/interpreter"))

    def test_credentials_and_insecure_endpoints_rejected(self):
        for endpoint in ("http://example.test/api/interpreter",
                         "https://secret@example.test/api/interpreter",
                         "https://example.test/api/interpreter?token=sensitive"):
            with self.subTest(endpoint=endpoint):
                with patch.dict("os.environ", {"BUGA_OVERPASS_URLS": endpoint}):
                    with self.assertRaises(ValueError):
                        overpass.configured_servers()


if __name__ == "__main__":
    unittest.main()
