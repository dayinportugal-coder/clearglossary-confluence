# ClearGlossary for Confluence Cloud

Team Glossary, Acronyms & Terminology Manager built 100% on Atlassian Forge (`Runs on Atlassian`, zero external servers, zero data egress).

- **Live Demo & Docs:** `https://dayinportugal-coder.github.io/clearglossary-confluence/`
- **Pricing:** Free up to 10 users · **€1.00/user/month** (11–100 users, volume tiers down to €0.25/user/month).

## Local Verification
```bash
npm install
npm run typecheck
npm test
```

## Forge Modules (`manifest.yml`)
- `confluence:spacePage` — **ClearGlossary — Team Glossary** (A–Z directory, instant search, category/status filters, conflict detection, CSV import/export, health stats)
- `confluence:contentBylineItem` — **Glossary Terms on Page** (word-boundary ADF page scanner that avoids false substring matches like `API` inside `rapid`)
- `macro` — **ClearGlossary Term Card** (embeds a live definition card for any glossary term on a Confluence page)

## Permissions
- `read:confluence-content.all`
- `storage:app`

## Repository Structure
- `src/shared/` — Pure TypeScript core (`glossaryEngine.ts`, `termScanner.ts`, `csvCodec.ts`, `stats.ts`, `types.ts`)
- `src/resolvers/` — Forge Resolver & Confluence REST API v2 + Forge Storage integration
- `src/frontend/` — Forge UI Kit (`@forge/react`, `render: native`) views
- `tests/` — Vitest unit test suite (19 tests)
- `docs/` — Static GitHub Pages site + standalone interactive 32-term sandbox (`docs/demo.html`)
- `assets/` — 512×512 app icon and 4 Marketplace screenshots (1280×800)
- `MARKETPLACE_LISTING.md` — Ready-to-submit Atlassian Marketplace listing copy & pricing in €

Built by **Pedro Carvalho** (**Day in Portugal**) · `dayinportugal@gmail.com`.
