# API contracts and attribution

## Normalized place response

`GET /api/places` returns `places`, `source_status`, `warnings`, `raw_counts`, `duplicates_merged` and `updated_at`.

Each normalized place includes: `id`, `name`, `lat`, `lon`, `category`, `wheelchair`, `source`, `sources`, `provider`, `license`, `url`, `updated_at` and potentially `osm_id`, `conflict` and `source_records`. Unknown values remain unknown.

- `wheelchair` can be `yes`, `limited`, `no` or `unknown`. It describes a recorded claim, not an independent inspection.
- `source` can be `osm`, `cloud` or `merged`.
- `sources` is a list of actual contributing source codes.
- `source_records` preserves original provider names, licensing, source IDs and differing ratings when records are merged.
- `source_status` reports `ok`, `cached`, `stale`, `error` or `token_missing`. An empty successful response does not mean API failure.

## Sources

- OSM Overpass: uses `nwr` around the Bacharach pilot, normalizes point geometry and tags, and retains OSM links and ODbL attribution.
- accessibility.cloud: requests a GeoJSON FeatureCollection, normalizes Point geometries, records the provider when related metadata is available and retains provider-specific licence statements when available.
- Mapillary: `GET /api/streetview?lat=...&lon=...` returns `ok`, `not_found`, `token_missing` or `error`, with optional imagery metadata.

## Deduplication policy

1. Match by known original OSM type and identifier first.
2. Otherwise match only one unambiguous candidate within 12 metres with identical normalized place name and compatible category.
3. If multiple plausible places exist, do not merge.
4. When ratings conflict, the public aggregated rating becomes `unknown`, the conflict flag is set and both original claims are retained.
5. Never replace uncertainty with an accessibility guarantee.

The same locations might still appear more than once because some providers do not expose enough identifiers to support a safe match.

## Security and data limits

All API tokens remain on the backend. Errors returned to clients exclude tokens, complete URLs and response bodies. The SQLite cache stores normalized public records and photo metadata, not credentials. Cache lifetime is configurable. Provider coverage can be incomplete because the accessibility.cloud request currently reads at most its first 1,000 features.

Review every data provider's licence and attribution requirements before exporting or publicly redistributing data.
