# TripPlatform Database

## Folders
- `database/postgres/` — PostgreSQL DDL scripts
- `database/*.sql` — legacy SQL Server scripts (optional)
- `database/docker-compose.yml` — local Postgres 16

## Local PostgreSQL (Docker)

```powershell
cd database
docker compose up -d
```

Connection string:

```
Host=localhost;Port=5432;Database=tripplatform;Username=trip;Password=trip
```

API `appsettings.Development.json`:

```json
"Database": { "Provider": "PostgreSQL" },
"ConnectionStrings": {
  "DefaultConnection": "Host=localhost;Port=5432;Database=tripplatform;Username=trip;Password=trip"
}
```

On first API start, EF Core `EnsureCreated` + `DemoDataSeeder` create tables and Lahore-centric seed data.

## Netlify + local API (recommended for this repo)

Netlify hosts the SPA only. Keep Postgres local and point the Netlify Function proxy at a tunnel to the local API:

- `Database__Provider=PostgreSQL`
- `ConnectionStrings__DefaultConnection` → local Docker Postgres (see above)
- Netlify env `BACKEND_BASE_URL` → public tunnel origin to `http://localhost:5280`

See [`docs/netlify-local.md`](../docs/netlify-local.md) and [`scripts/run-local-api-for-netlify.ps1`](../scripts/run-local-api-for-netlify.ps1).
