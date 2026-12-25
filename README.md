# bookmarks.allenhart.com

Personal cloud-synced bookmarks launchpad for Allen D. Hart, built on Cloudflare Pages + Pages Functions + Cloudflare KV with Google Sign-In authentication.

## Live URLs & Hosting
- **Live Site:** https://bookmarks.allenhart.com
- **Cloudflare Pages Project:** `bookmarks-allenhart` (`https://bookmarks-allenhart.pages.dev`)
- **DNS:** GoDaddy CNAME `bookmarks` → `bookmarks-allenhart.pages.dev`
- **Cloudflare KV Binding:** `BOOKMARKS_KV` (Namespace: `bookmarks-allenhart-kv`, ID: `b0ad5dd0a0b849079e0fe0b9208ddb4d`)
- **Google OAuth Project:** `allenhart-bookmarks` (`GOOGLE_CLIENT_ID` configured in `wrangler.jsonc`; `SESSION_SECRET` stored as an encrypted Cloudflare Pages Secret)
- **Authorized Owner:** `goose241@gmail.com` (`ALLOWED_EMAILS` in `wrangler.jsonc`, plus optional additional editors stored in KV via **⚙ Allowed Editors**)

## Features
- Dark / Light theme toggle matching `allenhart.com`, `tree.allenhart.com`, and `recipes.allenhart.com`
- Collapsible / expandable categories (`Collapse All` / `Expand All`, section minimize/expand, persisted in `localStorage`)
- Instant cross-section search (`/` shortcut) that auto-expands matching collapsed categories
- Google Sign-In with **🔒 Locked / 🔓 Editing** toggle so you can view private items safely without accidental edits
- Full CRUD & organization: add/edit/remove links, categories, sections, and Quick Launch bar; drag-and-drop or arrow-reorder links, categories, and sections; merge categories and sections; sort category links A–Z; Undo support
- Server-side privacy (`private: true` sections, categories, links, and Quick Launch items are stripped on the edge by `functions/api/bookmarks.js` when signed out, plus **👁 Preview as Guest**)
- Multi-browser HTML/JSON bookmark importer (Chrome, Edge, Firefox, Safari, Brave, Arc) & Netscape HTML export

## Structure
- `site/` — Frontend static assets (`index.html`, `style.css`, `app.js`, `bookmarks-data.js`, `media/`, `_headers`, `robots.txt`)
- `functions/` — Cloudflare Pages Functions API (`/api/config`, `/api/auth/*`, `/api/bookmarks`, `/api/allowed-emails`)
- `assets/` — Original brand artwork and backup seed file (`bookmarks-seed-backup.js`, kept outside `site/`)
- `wrangler.jsonc` — Cloudflare Pages configuration, KV binding, and non-secret env vars
- `deploy.ps1` — One-command Cloudflare Pages deploy script

## Local Preview & Deploy
```powershell
# Preview locally with Pages Functions + local KV
npx wrangler pages dev site --port 8788 --ip 127.0.0.1

# Deploy to Cloudflare Pages
.\deploy.ps1
```
