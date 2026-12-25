# Deploy bookmarks.allenhart.com (site/ + Cloudflare Pages Functions + KV binding)
# Project: https://bookmarks-allenhart.pages.dev (and https://bookmarks.allenhart.com)
$ErrorActionPreference = "Stop"

Push-Location $PSScriptRoot
try {
  Write-Host "Deploying bookmarks.allenhart.com (site/ + functions/) to Cloudflare Pages..." -ForegroundColor Cyan
  npx --yes wrangler pages deploy site --project-name=bookmarks-allenhart --branch=main --commit-dirty=true
} finally {
  Pop-Location
}
