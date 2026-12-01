"""Regression tests that do not require real tokens or internet access."""
import asyncio
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch

import httpx
from fastapi.testclient import TestClient

import app
import phase1


OSM = {
    "type": "node", "id": 42, "lat": 50.0575, "lon": 7.7705,
    "tags": {"amenity": "cafe", "name": "Test Cafe", "wheelchair": "yes"},
}
CLOUD = {
    "type": "Feature", "id": "abc",
    "geometry": {"type": "Point", "coordinates": [7.7705, 50.0575]},
    "properties": {
        "name": "Test Cafe", "category": "cafe",
        "originalId": "node/42",
        "accessibility": {"accessibleWith": {"wheelchair": "no"}},
    },
}


class NormalizationTests(unittest.TestCase):
    def test_wheelchair_values(self):
        self.assertEqual(phase1.wheelchair("yes"), "yes")
        self.assertEqual(phase1.wheelchair("limited"), "limited")
        self.assertEqual(phase1.wheelchair("no"), "no")
        self.assertEqual(phase1.wheelchair(None), "unknown")

    def test_historic_castle_normalization(self):
        castle = {
            "type": "node", "id": 875,
            "lat": 50.05756, "lon": 7.7705,
            "tags": {"historic": "castle", "name": "Demo Castle"}
        }
        normalized = phase1.normalize_osm(castle)
        self.assertEqual(normalized["category"], "castle")
        self.assertEqual(normalized["name"], "Demo Castle")
        self.assertEqual(normalized["wheelchair"], "unknown")

    def test_food_and_transport_categories_are_distinct(self):
        cases = [
            ({"amenity": "restaurant"}, "restaurant"),
            ({"amenity": "cafe"}, "cafe"),
            ({"shop": "bakery"}, "bakery"),
            ({"shop": "greengrocer"}, "greengrocer"),
            ({"highway": "bus_stop"}, "bus_stop"),
            ({"railway": "station"}, "station"),
            ({"historic": "castle"}, "castle"),
            ({"highway": "residential"}, "other"),
        ]
        for tags, expected in cases:
            with self.subTest(tags=tags):
                record = dict(OSM, tags={"name": "Example", **tags})
                self.assertEqual(phase1.normalize_osm(record)["category"], expected)

    def test_osm_optional_place_details_and_unknown_data(self):
        record = dict(OSM, tags={
            "amenity": "restaurant", "name": "Example",
            "addr:street": "Main Street", "addr:housenumber": "7",
            "addr:postcode": "55422", "addr:city": "Bacharach",
            "opening_hours": "Mo-Fr 10:00-18:00",
            "cuisine": "italian", "website": "https://example.org",
            "phone": "+49 000 000", "toilets:wheelchair": "yes",
        })
        result = phase1.normalize_osm(record)
        self.assertEqual(result["address"], "Main Street 7, 55422 Bacharach")
        self.assertEqual(result["opening_hours"], "Mo-Fr 10:00-18:00")
        self.assertEqual(result["cuisine"], "italian")
        self.assertEqual(result["website"], "https://example.org")
        self.assertEqual(result["wheelchair_toilet"], "yes")
        unknown = phase1.normalize_osm(OSM)
        self.assertIsNone(unknown["opening_hours"])
        self.assertEqual(unknown["wheelchair_toilet"], "unknown")

    def test_invalid_geometry_is_skipped(self):
        bad = dict(OSM, lat="not a coordinate")
        self.assertIsNone(phase1.normalize_osm(bad))
        bad_cloud = {"geometry": {"type": "LineString", "coordinates": []}, "properties": {}}
        self.assertIsNone(phase1.normalize_cloud(bad_cloud))

    def test_original_id_deduplication_preserves_conflict(self):
        osm = phase1.normalize_osm(OSM)
        cloud = phase1.normalize_cloud(CLOUD)
        merged = phase1.merge_places([osm], [cloud])
        self.assertEqual(len(merged), 1)
        self.assertEqual(merged[0]["source"], "merged")
        self.assertTrue(merged[0]["conflict"])
        self.assertEqual(merged[0]["wheelchair"], "unknown")
        self.assertEqual(len(merged[0]["source_records"]), 2)

    def test_unmatched_explicit_osm_reference_never_merges_by_proximity(self):
        osm = phase1.normalize_osm(OSM)
        cloud = phase1.normalize_cloud({
            **CLOUD,
            "properties": {**CLOUD["properties"], "originalId": "node/999"}
        })
        places = phase1.merge_places([osm], [cloud])
        self.assertEqual(len(places), 2)
        self.assertEqual({p["source"] for p in places}, {"osm", "cloud"})

    def test_ambiguous_proximity_match_is_not_merged(self):
        osm = phase1.normalize_osm(OSM)
        second = dict(osm, id="osm:node/77", osm_id="node/77", lon=osm["lon"] + .00002)
        cloud = phase1.normalize_cloud({
            **CLOUD,
            "properties": {**CLOUD["properties"], "originalId": None}
        })
        places = phase1.merge_places([osm, second], [cloud])
        self.assertEqual(len(places), 3)

    def test_malformed_cloud_records_are_skipped_safely(self):
        for record in (
            {**CLOUD, "geometry": "unexpected"},
            {**CLOUD, "geometry": {"type": "Point", "coordinates": "broken"}},
            {**CLOUD, "properties": "unexpected"},
            {**CLOUD, "properties": {**CLOUD["properties"], "accessibility": "broken"}},
            {**CLOUD, "properties": {**CLOUD["properties"], "accessibility": {"accessibleWith": []}}},
            {**CLOUD, "geometry": {"type": "Point", "coordinates": [True, 50.0575]}},
        ):
            with self.subTest(record=record):
                self.assertIsNone(phase1.normalize_cloud(record)) if (
                    not isinstance(record.get("geometry"), dict)
                    or not isinstance(record["geometry"].get("coordinates"), (list, tuple))
                    or not isinstance(record.get("properties"), dict)
                    or isinstance(record["geometry"]["coordinates"][0], bool)
                ) else self.assertIsNotNone(phase1.normalize_cloud(record))

    def test_unknown_rating_does_not_become_verified(self):
        osm = phase1.normalize_osm(OSM)
        osm["wheelchair"] = "unknown"
        cloud = phase1.normalize_cloud(CLOUD)
        places = phase1.merge_places([osm], [cloud])
        self.assertEqual(places[0]["wheelchair"], "no")
        self.assertFalse(places[0]["conflict"])
        self.assertEqual(len(places[0]["source_records"]), 2)

    def test_distinct_locations_not_merged(self):
        osm = phase1.normalize_osm(OSM)
        moved = dict(CLOUD, geometry={"type": "Point", "coordinates": [7.7905, 50.0675]},
                     properties={**CLOUD["properties"], "originalId": None})
        cloud = phase1.normalize_cloud(moved)
        self.assertEqual(len(phase1.merge_places([osm], [cloud])), 2)


class CacheTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.old_db = phase1.DB_PATH
        phase1.DB_PATH = Path(self.tmp.name) / "test.sqlite3"

    async def asyncTearDown(self):
        phase1.DB_PATH = self.old_db
        self.tmp.cleanup()

    async def test_persistent_cache(self):
        phase1.cache_write("test", [{"id": 1}])
        self.assertEqual(phase1.cache_read("test")["data"], [{"id": 1}])

    async def test_fallback_to_stale_when_upstream_fails(self):
        phase1.cache_write("source", [{"id": "from-cache"}])
        with patch.object(phase1, "TTL_SECONDS", -1):
            store = phase1.SourceStore()
            async def failing_fetch():
                raise httpx.ConnectTimeout("simulated timeout")
            result = await store.load("source", failing_fetch)
            self.assertEqual(result[0]["id"], "from-cache")
            self.assertEqual(store.status["source"]["status"], "stale")

    async def test_timeout_error_without_cache(self):
        store = phase1.SourceStore()
        async def failing_fetch():
            raise httpx.ReadTimeout("simulated timeout")
        result = await store.load("absent", failing_fetch)
        self.assertEqual(result, [])
        self.assertEqual(store.status["absent"]["status"], "error")

    async def test_http_retry_eventually_succeeds(self):
        calls = 0
        def handler(request):
            nonlocal calls
            calls += 1
            return httpx.Response(503 if calls == 1 else 200, json={"ok": True})
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            with patch.object(phase1.asyncio, "sleep", new_callable=AsyncMock):
                response = await phase1.request_with_retry(client, "GET", "https://example.test")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(calls, 2)

    async def test_error_status_includes_last_attempt(self):
        store = phase1.SourceStore()
        async def failing_fetch():
            raise httpx.ConnectTimeout("timed out")
        result = await store.load("missing-source", failing_fetch)
        self.assertEqual(result, [])
        self.assertEqual(store.status["missing-source"]["status"], "error")
        self.assertIn("last_attempt", store.status["missing-source"])

    async def test_no_token_status_does_not_call_fetcher(self):
        store = phase1.SourceStore()
        fetcher = AsyncMock(return_value=[])
        result = await store.load("missing-token-source", fetcher, configured=False)
        self.assertEqual(result, [])
        fetcher.assert_not_awaited()
        self.assertEqual(store.status["missing-token-source"]["status"], "token_missing")

    async def test_fast_loading_returns_immediately_and_updates_cache(self):
        event = asyncio.Event()
        attempts = 0
        store = phase1.SourceStore()

        async def slow_fetch():
            nonlocal attempts
            attempts += 1
            await event.wait()
            return [{"id": "fresh"}]

        result = await store.load("fast-test", slow_fetch, background=True)
        self.assertEqual(result, [])
        self.assertEqual(store.status["fast-test"]["status"], "loading")

        # A second fast request should never launch another upstream fetch.
        again = await store.load("fast-test", slow_fetch, background=True)
        self.assertEqual(again, [])
        await asyncio.sleep(0)
        self.assertEqual(attempts, 1)

        event.set()
        await store._pending["fast-test"]
        self.assertEqual(phase1.cache_read("fast-test")["data"], [{"id": "fresh"}])
        self.assertEqual(store.status["fast-test"]["status"], "ok")
        self.assertEqual((await store.load("fast-test", slow_fetch, background=True))[0]["id"], "fresh")

    async def test_fast_loading_serves_stale_cache_during_refresh(self):
        store = phase1.SourceStore()
        phase1.cache_write("fast-stale", [{"id": "previous"}])
        started = asyncio.Event()
        unblock = asyncio.Event()

        async def refresh():
            started.set()
            await unblock.wait()
            return [{"id": "updated"}]

        with patch.object(phase1, "TTL_SECONDS", -1):
            before = await store.load("fast-stale", refresh, background=True)
            self.assertEqual(before, [{"id": "previous"}])
            self.assertEqual(store.status["fast-stale"]["status"], "refreshing")
            await started.wait()
            unblock.set()
            await store._pending["fast-stale"]
            self.assertEqual(phase1.cache_read("fast-stale")["data"], [{"id": "updated"}])

    async def test_fast_loading_failure_does_not_retry_on_every_poll(self):
        store = phase1.SourceStore()

        async def fails():
            raise httpx.ConnectTimeout("test")

        await store.load("fast-error", fails, background=True)
        await store._pending["fast-error"]
        self.assertEqual(store.status["fast-error"]["status"], "error")
        self.assertGreater(store._retry_until["fast-error"], 0)
        await store.load("fast-error", fails, background=True)
        self.assertIsNone(store._pending.get("fast-error"))

    async def test_token_never_in_safe_error(self):
        request = httpx.Request("GET", "https://example.test/?appToken=SECRET")
        response = httpx.Response(401, request=request)
        error = httpx.HTTPStatusError("request failed", request=request, response=response)
        self.assertEqual(phase1.safe_error(error), "HTTP 401")


class RegionAndDesignTests(unittest.TestCase):
    def test_region_catalog_not_georeferenced(self):
        import planning
        self.assertEqual(set(planning.PILOTS), {"bacharach", "st-goar-rheinfels"})
        response = planning.design_preview("st-goar-rheinfels")
        self.assertFalse(response["source"]["georeferenced"])
        self.assertFalse(response["source"]["construction_verified"])
        self.assertFalse(response["source"]["public_reuse_permission_verified"])
        self.assertGreater(len(response["entries"]), 10)
        for item in response["entries"]:
            self.assertIsNone(item["lat"])
            self.assertIsNone(item["lon"])
            self.assertEqual(item["accessibility"], "unknown")
            self.assertFalse(item["geometry_verified"])

    def test_region_api_and_invalid_region(self):
        client = TestClient(app.app)
        result = client.get("/api/regions")
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.json()["default"], "bacharach")
        self.assertIn("st-goar-rheinfels", result.json()["regions"])
        plan = client.get("/api/design-preview?region=st-goar-rheinfels")
        self.assertEqual(plan.status_code, 200)
        self.assertEqual(plan.json()["source"]["drawing_number"], "DLA_GOA_3_LP_01")
        self.assertEqual(client.get("/api/design-preview?region=bacharach").json()["entries"], [])
        self.assertEqual(client.get("/api/design-preview?region=nonexistent").status_code, 422)
        self.assertEqual(client.get("/api/places?region=nonexistent").status_code, 422)

    def test_regional_overpass_queries_use_correct_centers(self):
        bacharach = app.overpass_query("bacharach")
        st_goar = app.overpass_query("st-goar-rheinfels")
        self.assertIn("50.057556,7.7705002", bacharach)
        self.assertIn("around:300,50.1543,7.7046", st_goar)
        self.assertNotEqual(bacharach, st_goar)

    def test_rheinfels_scope_filters_opposite_bank_and_old_cache(self):
        region = "st-goar-rheinfels"
        castle = {"lat": 50.1543, "lon": 7.7046}
        station = {"lat": 50.155828, "lon": 7.714061}
        self.assertEqual(app.filter_pilot_records([castle, station], region), [castle])
        self.assertEqual(app.source_key("osm", region), "osm:st-goar-rheinfels:radius-300")
        self.assertEqual(app.source_key("osm", "bacharach"), "osm:bacharach")
        self.assertEqual(TestClient(app.app).get("/api/health?region=" + region).json()["pilot"], "St. Goar / Burg Rheinfels")

    def test_region_cache_isolation_without_network(self):
        from unittest.mock import AsyncMock, patch
        import asyncio
        from phase1 import SourceStore
        cache = SourceStore()
        async def quick(label):
            return [{"id": label}]
        async def run():
            first = await cache.load("osm:bacharach", lambda: quick("bacharach"))
            second = await cache.load("osm:st-goar-rheinfels", lambda: quick("rheinfels"))
            return first, second
        with tempfile.TemporaryDirectory() as folder:
            previous_db=phase1.DB_PATH
            phase1.DB_PATH=Path(folder)/"regions.sqlite3"
            try:
                first, second=asyncio.run(run())
                self.assertEqual(first[0]["id"], "bacharach")
                self.assertEqual(second[0]["id"], "rheinfels")
                self.assertNotEqual(phase1.cache_read("osm:bacharach")["data"],
                                    phase1.cache_read("osm:st-goar-rheinfels")["data"])
            finally:
                phase1.DB_PATH=previous_db


class EndpointTests(unittest.TestCase):
    def test_rheinfels_audit_is_unverified_and_has_source_pages(self):
        data = TestClient(app.app).get("/api/rheinfels-audit").json()
        self.assertEqual(data["verification"], "unverified_plan_annotation")
        self.assertIsNone(data["geometry"])
        self.assertEqual(len(data["overview"]), 12)
        self.assertEqual(len(data["areas"]), 7)
        self.assertEqual(sum(len(a["barriers"]) for a in data["areas"]), 27)
        self.assertEqual([a["page"] for a in data["areas"]], list(range(2, 9)))
        self.assertEqual(data["reference_threshold_pct"], 6)

    def test_home_and_health(self):
        client = TestClient(app.app)
        self.assertEqual(client.get("/").status_code, 200)
        favicon = client.get("/favicon.ico")
        self.assertEqual(favicon.status_code, 200)
        self.assertIn("image/svg+xml", favicon.headers["content-type"])
        health = client.get("/api/health").json()
        self.assertIn("sources", health)
        self.assertIn("cloud", health["sources"])
        self.assertNotIn("SECRET", str(health))

    def test_places_response_schema_without_network(self):
        client = TestClient(app.app)
        sample = phase1.normalize_osm(OSM)
        with patch.object(app.store, "load", new_callable=AsyncMock, side_effect=[
            [sample], []
        ]):
            response = client.get("/api/places")
        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(len(payload["places"]), 1)
        self.assertIn("source_status", payload)
        self.assertIn("duplicates_merged", payload)

    def test_cloud_invalid_token_does_not_leak_secret(self):
        client = TestClient(app.app)
        with patch.object(app, "ACCESSIBILITY_TOKEN", "TEST_SECRET_VALUE"):
            with patch.object(app, "fetch_osm", new_callable=AsyncMock, return_value=[]):
                with patch.object(app, "fetch_cloud", new_callable=AsyncMock,
                                  side_effect=httpx.HTTPStatusError(
                                      "invalid secret TEST_SECRET_VALUE",
                                      request=httpx.Request("GET", "https://example.test/?token=TEST_SECRET_VALUE"),
                                      response=httpx.Response(401))):
                    with patch.object(phase1, "TTL_SECONDS", -1):
                        with tempfile.TemporaryDirectory() as folder:
                            previous_db=phase1.DB_PATH
                            phase1.DB_PATH=Path(folder)/"invalid.sqlite3"
                            try:
                                response=client.get("/api/places")
                                self.assertEqual(response.status_code, 200)
                                self.assertIn("HTTP 401", str(response.json()["source_status"]["cloud"]))
                                self.assertNotIn("TEST_SECRET_VALUE", response.text)
                            finally:
                                phase1.DB_PATH=previous_db

    def test_empty_region_is_not_an_api_failure(self):
        client = TestClient(app.app)
        with patch.object(app.store, "load", new_callable=AsyncMock, side_effect=[[], []]):
            response=client.get("/api/places")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["places"], [])
        self.assertEqual(response.json()["raw_counts"], {"osm": 0, "cloud": 0})

    def test_streetview_location_validation(self):
        client = TestClient(app.app)
        self.assertEqual(client.get("/api/streetview?lat=999&lon=0").status_code, 422)
        self.assertEqual(client.get("/api/streetview?lat=0&lon=0").status_code, 400)

    def test_optional_mapillary_accepts_both_pilot_regions(self):
        client = TestClient(app.app)
        from unittest.mock import patch
        with patch.object(app, "MAPILLARY_TOKEN", ""):
            bacharach = client.get("/api/streetview?lat=50.057556&lon=7.7705002")
            rheinfels = client.get("/api/streetview?lat=50.1543&lon=7.7046")
            outside = client.get("/api/streetview?lat=49.0&lon=8.0")
        self.assertEqual(bacharach.status_code, 200)
        self.assertEqual(rheinfels.status_code, 200)
        self.assertEqual(bacharach.json()["status"], "token_missing")
        self.assertEqual(rheinfels.json()["status"], "token_missing")
        self.assertEqual(outside.status_code, 400)


if __name__ == "__main__":
    unittest.main()
