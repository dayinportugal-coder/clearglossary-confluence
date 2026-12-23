# Atlassian Marketplace Listing — ClearGlossary for Confluence Cloud

## App Metadata
- **App Name:** ClearGlossary — Team Glossary & Acronyms Manager
- **Vendor:** Pedro Carvalho (Day in Portugal)
- **Support Email:** dayinportugal@gmail.com
- **Host Product:** Confluence Cloud
- **Hosting / Architecture:** 100% Atlassian Forge (Runs on Atlassian, zero external servers, zero egress)
- **Category:** Documentation, Knowledge Management, Onboarding
- **Homepage / Docs URL:** https://dayinportugal-coder.github.io/clearglossary-confluence/
- **Live Demo URL:** https://dayinportugal-coder.github.io/clearglossary-confluence/demo.html
- **Documentation URL:** https://dayinportugal-coder.github.io/clearglossary-confluence/docs.html
- **Privacy Policy URL:** https://dayinportugal-coder.github.io/clearglossary-confluence/privacy.html
- **Security URL:** https://dayinportugal-coder.github.io/clearglossary-confluence/security.html
- **Terms of Service URL:** https://dayinportugal-coder.github.io/clearglossary-confluence/terms.html
- **Support URL:** https://dayinportugal-coder.github.io/clearglossary-confluence/support.html

---

## Tagline (≤ 120 chars)
Team glossary, acronyms & auto page term scanner for Confluence Cloud — 100% Runs on Atlassian.

---

## Highlights (3 Marketplace Summary Bullets)
1. **A–Z Space Glossary with Alias Conflict Detection** — Instant search across terms, aliases, definitions, and categories, with Verified vs. Draft governance and automatic duplicate prevention.
2. **Word-Boundary Page Byline Scanner** — Detects glossary terms and acronyms on any Confluence page without false substring matches (e.g., `API` matches `REST API`, never `rapid`).
3. **Term Card Macro + Safe CSV Bulk Import/Export** — Embed live definition cards directly on pages and migrate spreadsheets with RFC-4180 CSV validation and formula-injection sanitization.

---

## Full Marketplace Description
New hires, cross-functional partners, and fast-moving engineering teams waste hours asking what internal acronyms mean — or relying on outdated wiki tables that nobody reads.

**ClearGlossary** turns every Confluence Cloud space into a single, living source of truth for team terminology, acronyms, and domain definitions, built **100% on Atlassian Forge**.

### What ClearGlossary Does
- **Space A–Z Glossary Directory (`confluence:spacePage`):** Browse by letter, filter by category (Engineering, Product, Operations, Finance, Security, Legal) or status (Verified vs. Draft), and search instantaneously across terms, aliases, and definitions.
- **Automatic Page Byline Scanner (`confluence:contentBylineItem`):** Click **Glossary Terms on Page** on any Confluence page to see every space glossary term mentioned on that page, ordered by first appearance with occurrence counts and verified definitions. Strict word-boundary matching eliminates noisy false positives.
- **ClearGlossary Term Card Macro (`macro`):** Embed a clean, native definition card for any term inside onboarding guides, RFCs, architecture docs, or runbooks. Edit the definition once in the glossary and every embedded card stays up to date.
- **RFC-4180 CSV Import, Export & Health Metrics:** Bulk-import existing glossaries with row-level validation, duplicate/alias conflict warnings, and spreadsheet formula-injection protection. Track verified coverage and review oldest unverified drafts from one health view.

### Built for Enterprise Security (Runs on Atlassian)
- **Zero external servers:** Runs entirely inside Atlassian's Forge runtime.
- **Zero data egress:** No external fetch domains, no third-party analytics, no external databases.
- **Least-privilege scopes:** Uses only `read:confluence-content.all` and `storage:app`.

---

## Pricing Table (€)
| User Tier | Monthly Price (€) | Annual Equivalent (€) |
| --- | --- | --- |
| 1 – 10 users | **€0.00 / month** (Free) | **€0.00 / year** |
| 11 – 100 users | **€1.00 / user / month** | €10.00 / user / year |
| 101 – 250 users | **€0.75 / user / month** | €7.50 / user / year |
| 251 – 1,000 users | **€0.45 / user / month** | €4.50 / user / year |
| 1,001+ users | **€0.25 / user / month** | €2.50 / user / year |

---

## Marketplace Security & Privacy Questionnaire Answers
- **Does this app store customer data outside Atlassian Cloud?** No. All glossary records are stored exclusively in Atlassian Forge Storage (`storage:app`).
- **Does this app make outbound network requests?** No. The Forge manifest declares zero external egress domains.
- **How are Confluence permissions enforced?** Page scanning calls Confluence Cloud REST API v2 with `asUser().requestConfluence()`, enforcing the active user's Confluence permissions.
- **How is CSV export secured?** Exported fields starting with `=`, `+`, `-`, `@`, tab, or CR are neutralized with a leading apostrophe to prevent spreadsheet formula injection.

---

## Visual Assets
- App Icon: `assets/icon-512.png` (512×512) and `assets/icon.svg`
- Screenshot 1: `assets/screenshots/01-glossary-directory.png` (1280×800) — A–Z Glossary Directory with live search, letter bar, category/status filters, and KPIs
- Screenshot 2: `assets/screenshots/02-page-byline-scanner.png` (1280×800) — Confluence page with highlighted detected terms and clickable side-drawer definitions
- Screenshot 3: `assets/screenshots/03-add-term-modal.png` (1280×800) — Add/Edit Term modal with real-time duplicate & alias conflict detection
- Screenshot 4: `assets/screenshots/04-term-macro-csv.png` (1280×800) — Embedded Term Card Macro previews + CSV Bulk Import & Glossary Health dashboard
