# UIDeck — Architecture & File Structure

> **Feature-First + Shared Pure Logic + E2E at the End.** Flat, obvious folders built for a fast 3-day v0.1 build that stays easy to read and extend. Pair with [PROJECT_BRIEF.md](./PROJECT_BRIEF.md) and [DESIGN_CONTEXT.md](./DESIGN_CONTEXT.md).

---

## 1. Core Principles

1. **Feature-First, flat folders.** Everything for a feature (components, server queries, actions, feature helpers, unit tests) lives together in one folder under `apps/web/src/features/<feature>/`. No 4-layer ceremony (`domain/application/infrastructure/presentation` or repository-adapter boilerplate).
2. **Thin routes.** `apps/web/src/app/` handles routing, auth guards, layouts, and HTTP boundaries (`route.ts`), delegating real logic to `src/features/*`.
3. **Pure shared logic in `@uideck/shared`.** Zod v4 schemas, TypeScript types, constants, and pure helper functions (`slugifyCollectionName`, `generateReadableUsername`, `mergeEnrichmentRespectingUserEdits`) live in `packages/shared` with zero React/Next/Supabase/Node dependencies — shared directly by `apps/web` and future `apps/extension`.
4. **Skip unit tests; E2E at the end.** Do not create unit tests (`*.test.ts`) while building features—rely on strict TypeScript (`typecheck`), `lint`, and `build` during the sprint, then run E2E tests via [e2e.com](https://e2e.com/docs/quickstart.md) at the end.
5. **Direct, typed Supabase queries.** Write clean server/client query helpers right inside each feature using `@supabase/ssr` and `@uideck/shared` Zod validation at edges.

---

## 2. Verified Runtime Stack

| Layer | Package / Version | Usage Notes |
|---|---|---|
| Monorepo | `pnpm` workspace (`apps/*`, `packages/*`) | `@uideck/shared` is source-only TypeScript (`transpilePackages: ["@uideck/shared"]`) |
| Web framework | Next.js `16.5.2` (App Router, Turbopack) | `cacheComponents: true`, `partialPrefetching: true`; async `params`, `searchParams`, `cookies()`, `headers()`; `proxy.ts` replaces `middleware.ts` |
| UI runtime | React `19.3.1` | Server Components by default, Client Components only for interactivity |
| Styling | Tailwind CSS `v4.3.3` (`@tailwindcss/turbopack`) | CSS-first V2 tokens in `src/app/globals.css`: `@ui-sdk/core/layer.css` → `tailwindcss` → `@ui-sdk/core/web.css` `layer(components)` |
| UI primitives | `@ui-sdk/react` + `@ui-sdk/core` (`0.1.0-beta.25`) + `cmdk` `1.1.1` | React 19 native headless primitives (browser top-layer dialogs, drawers/sheets, popovers, menus, tabs, combobox, toasts; zero portals/providers). Read `apps/web/node_modules/@ui-sdk/react/docs/llms.txt` and follow `.agents/skills/ui-sdk` + `modern-web-guidance`. |
| Icons | `reicon-react` `1.2.7` | React 19 compatible; `<Icon>` wrapper renders `18px` glyph with native `1.5px` stroke inside a `24×24` frame |
| Validation | Zod `v4` (`4.6.7`) | Top-level `z.url()`, `z.email()`, `z.uuid()`; read `error.issues` |
| Database, Auth & Storage | Supabase (`@supabase/ssr`) + Resend SMTP | Postgres + RLS + `screenshots` Storage bucket; Google OAuth + Email Magic Link ONLY |
| Extension (Day 2) | WXT (MV3 + React + Tailwind) | `chrome.tabs.captureVisibleTab` + scoped Bearer token in `chrome.storage.local` |
| Metadata Crawl (Day 2) | `cheerio` DOM heuristics (no LLM) | Deterministic crawl for `search_keywords` + optional `pricing` / `stack` hints; categories are manual. Public library pages ONLY (never user notes or emails); never overwrite user-edited fields |

**Pricing & Stack (v0.1):** The Pricing UI (segmented controls in `Add URL`, `Detail Sheet` / `Edit details`, `04 Extension Popup`, and the `07 Filter Popover`) and the `Stack` UI were removed for v0.1 simplicity — too many UI libraries are both Free and Pro. `public.libraries.pricing` (`free | paid`, `default 'free'`) and `libraries.stack` remain non-destructively in Postgres and `@uideck/shared`, matching the same strategy, so both can return later without a migration.

---

## 3. Repository & Directory Structure

```text
uideck/
├── AGENTS.md                       # Root agent instructions (docs, ui-sdk, modern-web-guidance)
├── DESIGN.md                       # Design system: tokens, typography, guardrails
├── README.md                       # Project overview, stack, getting started
├── LICENSE                         # Proprietary license (buildathon evaluation only)
├── package.json                    # Root pnpm scripts
├── pnpm-workspace.yaml
├── e2e.config.ts                   # E2E runner configuration
├── assets/                         # Repo-level brand assets: icon.svg, landing-preview.png
├── docs/
│   ├── README.md                   # Documentation index
│   ├── PROJECT_BRIEF.md            # Product scope, stack, 60s demo, TDD/E2E plan
│   ├── DESIGN_CONTEXT.md           # Locked V2 design tokens, guardrails & Doop canvas map
│   └── ARCHITECTURE.md             # This file
├── packages/
│   └── shared/                     # @uideck/shared — pure TS + Zod v4 (web + extension)
│       ├── package.json
│       ├── tsconfig.json
│       └── src/
│           ├── index.ts
│           ├── kernel/             # Result<T, E>, DomainError, UuidSchema, IsoDateString
│           ├── library/            # Library schemas, pricing/stack/category constants
│           ├── collection/         # Collection schemas, slugifyCollectionName(), projections
│           ├── identity/           # Profile/auth schemas, generateReadableUsername()
│           ├── capture/            # Extension token scopes, CapturePayload, DomSignals
│           └── enrichment/         # Enrichment schemas + mergeEnrichmentRespectingUserEdits()
├── apps/
│   ├── web/                        # @uideck/web — Next.js 16.5.2 App Router
│   │   ├── AGENTS.md               # Next.js 16 + ui-sdk + modern-web-guidance notes
│   │   ├── README.md
│   │   ├── next.config.ts
│   │   ├── eslint.config.mjs
│   │   ├── public/images/
│   │   │   └── sunlit-studio-still.avif
│   │   └── src/
│   │       ├── proxy.ts            # Next.js 16 session refresh / route protection
│   │       ├── app/                # Routes & API handlers (thin)
│   │       │   ├── globals.css     # ui-sdk layers + Tailwind v4 + V2 Graphite Dark/Light tokens
│   │       │   ├── layout.tsx      # Geist font, data-theme="dark", metadata
│   │       │   ├── page.tsx        # / Landing page
│   │       │   ├── login/          # /login split auth + check-email
│   │       │   ├── auth/callback/  # OAuth & Magic Link callback
│   │       │   ├── vault/          # /vault main app + /vault/collections
│   │       │   ├── u/[username]/[slug]/  # Public collection shelf
│   │       │   └── api/            # libraries, categories, capture, extension-tokens, extension, collections
│   │       ├── features/           # Flat Feature-First modules
│   │       │   ├── auth/           # Split login UI, magic-link flow, session helpers
│   │       │   ├── landing/        # Landing page components
│   │       │   ├── vault/          # Grid, cards, category tabs + `+` New Category popover, Detail Sheet, Add URL, ⌘K Search, DB queries
│   │       │   ├── collections/    # 3-tile shelf, New/Rename modals, Change Collection popover, public shelf loader, DB queries
│   │       │   ├── capture/        # Extension token SHA-256 mint/verify/revoke, Connect modal, /api/capture logic
│   │       │   └── enrichment/     # Lightweight cheerio DOM heuristics & keyword indexing (no LLM)
│   │       ├── lib/                # Infrastructure helpers: supabase/{client,server,admin,public}, api-helpers, screenshot API
│   │       └── shared/             # Cross-feature UI primitives & theme tokens
│   │           ├── lib/cn.ts
│   │           ├── lib/public-url.ts
│   │           ├── theme/tokens.ts
│   │           └── ui/             # V2-styled ui-sdk / cmdk / reicon-react primitives
│   └── extension/                  # WXT Chrome Extension (MV3 + React + Tailwind)
│       ├── README.md
│       ├── wxt.config.ts           # Pinned public manifest.key → unpacked extension ID
│       ├── entrypoints/
│       │   ├── background.ts       # UIDECK_PING / UIDECK_CONNECT_TOKEN handshake, tab capture
│       │   └── popup/              # App.tsx, category-select.tsx, index.html, main.tsx, style.css
│       ├── lib/                    # api.ts, dom-scrape.ts, storage.ts (chrome.storage.local)
│       └── public/icon/            # 16/32/48/128 px icons
├── services/
│   └── screenshot/                 # Self-hosted Playwright screenshot service (server.mjs, Docker Compose)
├── supabase/                       # SQL migrations & RLS policies
│   ├── README.md
│   ├── config.jsonc
│   └── migrations/
└── tests/                          # E2E specs (*.e2e.ts) and fixtures
```

---

## 4. Key Non-Negotiable Invariants

1. **Auth:** Google OAuth + Email Magic Link (via Resend custom SMTP) **only**. No passwords, no GitHub OAuth. Auto-generate a readable `profiles.username` on signup.
2. **Extension Security:** Store only SHA-256 `token_hash` in `extension_tokens`; plaintext token shown once and stored solely in `chrome.storage.local`. Scopes locked to `capture:write` and `collections:read`.
3. **Crawl Privacy & User Edits:** Never expose `personal_note` or user emails to external crawlers or services — public library pages only. Always merge crawled results via `mergeEnrichmentRespectingUserEdits()` so user-edited fields (`categories`, `pricing`, `stack`) are never overwritten.
4. **Public Shelves:** `/u/:username/:slug` only renders collections with `is_public = true` and **never** exposes `personal_note`, user email, or internal `enrichment_meta`.
5. **V2 Visual Guardrails:** Graphite Dark default (`#141416` canvas, `#1D1D20` surface, `#222226` tint, `#2997FF` accent, `1px` hairlines), Geist font, `4px` spacing grid, zero gradients, zero boxes-in-boxes, no helper subtitles, no `Filter` popover or pricing labels (Pricing UI removed for v0.1; `libraries.pricing` retained non-destructively), existing-collections-only `Change collection` popover.

---

## 5. Next.js 16.5.2 Conventions

- **Async Request APIs:** Always `await params`, `await searchParams`, `await cookies()`, and `await headers()`.
- **`proxy.ts`:** Use `apps/web/src/proxy.ts` instead of deprecated `middleware.ts` for Supabase session refresh and `/vault` protection.
- **No dynamic caching leaks:** Keep user-private routes (`/vault`, `/api/*`) dynamic/authenticated; only cache genuinely public data where appropriate.
- **Background indexing:** Use Next.js `after()` inside `/api/libraries` and `/api/capture` so saves return fast while the lightweight `cheerio` metadata crawl finishes asynchronously.

---

## 6. Task Plug-In Map (`04–19`)

| Task | Where code goes |
|---|---|
| **04 · Supabase Schema, RLS, Storage & Auth** | `supabase/migrations/`, `apps/web/src/lib/supabase/`, `apps/web/src/proxy.ts` |
| **05 · `/login` Split Auth & Check Email** | `apps/web/src/app/login/`, `apps/web/src/app/auth/callback/`, `apps/web/src/features/auth/` |
| **06 · `/vault` Shell, Grid, Tabs & New Category Popover** | `apps/web/src/app/vault/`, `apps/web/src/features/vault/` |
| **07 · Add URL Modal + Screenshots** | `apps/web/src/features/vault/`, `apps/web/src/lib/screenshot.ts`, `apps/web/src/app/api/libraries/` |
| **08 · Detail Sheet, Edit & Delete** | `apps/web/src/features/vault/`, `apps/web/src/app/api/libraries/[id]/` |
| **09 · Extension Tokens & Connect Modal** | `apps/web/src/features/capture/`, `apps/web/src/app/api/extension-tokens/` |
| **10 · WXT Chrome Extension** | `apps/extension/` (imports `@uideck/shared`) |
| **11 · `POST /api/capture` + Queue** | `apps/web/src/app/api/capture/`, `apps/web/src/app/api/extension/collections/`, `apps/web/src/features/capture/` |
| **12 · Metadata & Keyword Crawl** | `apps/web/src/features/enrichment/` |
| **13 · `⌘K` Instant Search Dialog** | `apps/web/src/features/vault/` |
| **14 · Collections Shelf & Modals** | `apps/web/src/features/collections/`, `apps/web/src/app/vault/collections/`, `apps/web/src/app/api/collections/` |
| **15 · `/` Landing Page** | `apps/web/src/app/page.tsx` + landing components |
| **16–17 · Deploy, Seed & Demo** | Vercel prod env, `apps/extension` zip, QA & 60s demo |
| **18–19 · [Stretch] Public Shelf & Light Mode** | `apps/web/src/app/u/[username]/[slug]/`, theme toggle in `apps/web/src/shared/theme/` |
