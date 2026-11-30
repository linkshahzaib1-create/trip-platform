# Netlify + local API / database

Netlify hosts only the Angular SPA. Your .NET API and PostgreSQL stay on your machine (or any host you control). Netlify cannot call `localhost`, so the API must be exposed with a public tunnel URL.

```text
Browser  →  https://your-site.netlify.app
              │
              ├─ static Angular files
              └─ /api/*  →  Netlify Function (api-proxy)
                              │
                              └─ BACKEND_BASE_URL  →  tunnel  →  local :5280  →  local Postgres
```

## 1. Run database + API locally

```powershell
cd database
docker compose up -d

cd ..\backend
$env:Database__Provider = "PostgreSQL"
$env:ConnectionStrings__DefaultConnection = "Host=localhost;Port=5432;Database=tripplatform;Username=trip;Password=trip"
dotnet run --project src/TripPlatform.API --urls http://0.0.0.0:5280
```

Check: `http://localhost:5280/health`

Optional (direct browser → API testing):

```powershell
$env:Cors__Origins__0 = "https://YOUR-SITE.netlify.app"
$env:Cors__Origins__1 = "http://localhost:4200"
```

Same-origin proxy via Netlify usually does not need CORS for the SPA.

## 2. Expose the API with a tunnel

Pick one:

**Cloudflare Tunnel (quick):**

```powershell
cloudflared tunnel --url http://localhost:5280
```

**ngrok:**

```powershell
ngrok http 5280
```

Copy the `https://…` origin (no path, no trailing slash).

## 3. Deploy frontend on Netlify

1. Import GitHub repo `linkshahzaib1-create/trip-platform`.
2. Build settings come from root [`netlify.toml`](../netlify.toml):
   - Base: `frontend`
   - Command: `npm ci && npm run build`
   - Publish: `dist/trip-platform/browser`
   - Functions: `netlify/functions`
3. Site env var (see [`env.netlify.example`](../env.netlify.example)):

   | Name | Value |
   |------|--------|
   | `BACKEND_BASE_URL` | `https://YOUR-TUNNEL-HOST` |

4. Deploy. SPA calls `/api/v1/...`; the function proxies to `{BACKEND_BASE_URL}/api/v1/...`.

## 4. Verify

- Site: `https://YOUR-SITE.netlify.app`
- Proxied health: `https://YOUR-SITE.netlify.app/api/../` is not used for health; hit your tunnel `https://YOUR-TUNNEL-HOST/health` directly, then exercise search/recommend in the UI.

If the UI gets `502` with “Failed to reach backend”, the tunnel is down or `BACKEND_BASE_URL` is wrong.
