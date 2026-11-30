# Start TripPlatform API for Netlify (local Postgres + bind all interfaces).
# Then expose with: cloudflared tunnel --url http://localhost:5280

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Host "Starting Postgres (docker compose)..."
Push-Location "$root\database"
docker compose up -d
Pop-Location

$env:ASPNETCORE_ENVIRONMENT = "Development"
$env:Database__Provider = "PostgreSQL"
$env:ConnectionStrings__DefaultConnection = "Host=localhost;Port=5432;Database=tripplatform;Username=trip;Password=trip"

Write-Host "Starting API on http://0.0.0.0:5280 ..."
Write-Host "Health: http://localhost:5280/health"
Write-Host "After it is up, run: cloudflared tunnel --url http://localhost:5280"
Write-Host "Put the https origin into Netlify env BACKEND_BASE_URL"

Set-Location "$root\backend"
dotnet run --project src/TripPlatform.API --urls http://0.0.0.0:5280
