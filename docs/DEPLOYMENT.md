# Deploying BUGA29 Accessibility Explorer

The application is a Python FastAPI service that also serves the web frontend. Standard PHP-only shared hosting cannot run this deployment as a permanently running FastAPI process.

## Local Docker development (Windows, macOS and Linux)

Install Docker Desktop or Docker Engine with the Compose plugin. From the repository root:

1. Copy `.env.example` to `.env` and enter any optional API tokens. Do not commit or paste token values.
2. Start the application with `docker compose up --build -d`.
3. Open http://localhost:8000. Check http://localhost:8000/api/health for source status.
4. Inspect logs using `docker compose logs --tail=100 -f buga29`.
5. Stop with `docker compose down`. The cache stays in the bind-mounted `data/` directory.

The container runs without root privileges and uses a read-only root filesystem. Temporary files go to a limited `/tmp` mount. The browser-facing port binds to **localhost only**, so this configuration does not publish the application to the internet.

If the container cannot write to `data/` on Linux, ensure the host directory is writable by UID 10001.

## Public hosting

Run the image on a Python-compatible container host or VPS behind a trusted reverse proxy with HTTPS. Set `--forwarded-allow-ips` to the IP of the trusted reverse proxy only. Do not expose any API token in client JavaScript.

Public HTTPS is necessary for the opt-in geolocation feature in most browsers. Avoid cross-origin setup when possible by serving both the frontend and `/api` on the same host.

The production environment should add:
- A private environment/secret manager for API credentials
- TLS termination, firewall rules and monitoring
- Rate limiting for outbound upstream requests and appropriate client traffic policies
- A deliberate data retention policy
- Health monitoring, backups for any user-generated data and a deployment rollback plan
- Confirmed provider licensing and accessibility testing before promoting the prototype publicly

The SQLite cache is not a multi-user reporting database. Use PostgreSQL/PostGIS for verified surveys, moderated reports and a larger multi-worker deployment.

## Hosting and service limitations

- OpenStreetMap, accessibility.cloud and Mapillary provide community-sourced or third-party data and may be incomplete.
- Shared public Overpass instances are rate-limited. Prefer a funded or self-hosted service at production scale.
- Do not reuse or publish copyrighted BUGA team data without the appropriate permissions.
- The project is a research prototype. A displayed route or wheelchair rating does not guarantee safe access.

## Verification

Run `python -m unittest discover -s tests -v` and execute `docs/SMOKE_TEST.md` in a real browser. Check high contrast, enlarged text and opt-in GPS using an HTTPS test deployment or localhost.
