# Phase 1 data lifecycle and future database design

The current implementation uses a local SQLite table `responses(cache_key, payload, saved_at)` to cache normalized public provider data. It is **not** yet a durable user-report database.

## Planned PostgreSQL/PostGIS entities

- `places`: internal UUID, geometry(Point,4326), display name, category, created/updated timestamps.
- `source_records`: UUID, place UUID, source, external ID, original URL, source licence, raw version/hash, observed/updated times, source wheelchair status.
- `accessibility_observations`: UUID, place UUID, observed attributes, observation date, verification state, reviewer reference and supporting evidence.
- `reports`: UUID, place UUID, report category, sanitized description, moderation state, created/updated timestamps.
- `sync_runs`: source, started/finished times, result count, outcome, retry counts and sanitized diagnostics.
- `place_matches`: two source record identifiers, match reason, confidence and moderator decision.

The schema above is planning work. These tables are not created or used by this phase.

## Data lifecycle

External records are fetched, normalized and temporarily cached. A successful fetch replaces its source cache entry. Cache entries older than the fresh TTL may be served if the upstream provider temporarily fails, up to the configured stale limit. Stale status and age must be visible to visitors.

Future reports must remain separate from imported data. Unverified reports should never overwrite provider records. Prefer opt-in uploads and minimum necessary personal data.

## Migration and backups

For a larger project, use PostgreSQL with PostGIS and database migrations. Consider SQLite for local development and PostgreSQL for multiple team members. Back up source-independent survey data before migrations. Cached external API responses are disposable and can be repopulated when providers are available.

Do not commit `data/`, `.env` or downloaded photos. Review source licensing before retaining or redistributing photo metadata and imported geographic records.
