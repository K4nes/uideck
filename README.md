<p align="center">
  <img src="assets/icon.svg" alt="UIDeck" width="56" height="56" />
  <h1>UIDeck</h1>
  <strong>Turn scattered UI library bookmarks into a visual, filterable personal deck — captured in one click.</strong>
</p>

<p align="center">
  <a href="https://uideck.itsandika.my.id"><img src="https://img.shields.io/badge/Live-App-1b4332?style=flat" alt="Live App" /></a>
  <a href="https://github.com/K4nes/uideck-extension/releases"><img src="https://img.shields.io/badge/Extension-v0.1.0-111216?style=flat&logo=googlechrome&logoColor=white" alt="Extension" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-All%20Rights%20Reserved-e63946?style=flat" alt="All Rights Reserved" /></a>
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#capture-flow">Capture Flow</a> ·
  <a href="#tech-stack">Tech Stack</a> ·
  <a href="#getting-started">Getting Started</a> ·
  <a href="#chrome-extension">Extension</a> ·
  <a href="#documentation">Docs</a>
</p>

<p align="center">
  <img src="assets/landing-preview.png" alt="UIDeck landing page" width="100%" />
</p>

## What is UIDeck?

Developers discover UI component libraries constantly, then end up with dozens of indistinguishable text bookmarks. UIDeck replaces those bookmarks with a clean `16:10` visual grid of real homepage screenshots, captured in one click from a Chrome extension while you are already on the library's site. Every entry is categorised, annotated, and groupable into shareable public shelves, so you can find "that animated background library" weeks later by what it looked like and what it did.

## Features

- **Visual Vault grid** — `16:10` homepage screenshots with hairline framing, text-only names, and dedicated Empty and Indexing states.
- **1-click Chrome Extension capture** — grabs the above-the-fold screenshot plus page metadata straight from the active tab, over a `UIDECK_PING` handshake with a pinned extension ID.
- **Manual categories** — create categories from the quiet `+` popover in the Vault category bar; capture and edit pick from existing categories only, so saving stays one step.
- **Collections** — group libraries into collections with a Private / Public toggle and a live shareable URL preview.
- **Shareable public shelves** — read-only `/u/:username/:slug` pages that never expose notes, emails, or internal metadata.
- **Non-AI metadata crawl** — deterministic `cheerio` DOM heuristics index keywords and stack hints from public library pages. No LLM pipeline.
- **Graphite Dark & Gallery Light** — two complete themes with zero reload flash, restored before first paint.
- **Google OAuth & passwordless Magic Link** — sign in with Google or an emailed magic link. No passwords.

## Capture Flow

```mermaid
flowchart LR
    Ext["Chrome Extension\n(active tab)"] -- "UIDECK_PING handshake\n+ scoped token" --> Web["UIDeck Web\nNext.js API"]
    Web -- "page URL + metadata" --> Shot["Screenshot\nself-hosted Playwright\n(fallback: Microlink)"]
    Web -- "keywords + stack hints\n(cheerio, deterministic)" --> Db[("Supabase\nPostgres + RLS")]
    Db -- "read-only, no notes/emails" --> Shelf["Public shelf\n/u/:username/:slug"]
```

The extension never talks to Supabase directly — every write goes through the web app's API using a scoped personal token (`capture:write`, `collections:read`), and public shelves are served by a read-only RPC.

## Tech Stack

| Layer | Technology |
|---|---|
| Monorepo | pnpm workspace (`apps/*`, `packages/*`), `pnpm@12.23.0` |
| Web | Next.js `16.5.2` (App Router, Turbopack, Cache Components), React `19.3.1`, TypeScript `^5` |
| Styling | Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), `tw-animate-css` `^1.5.0` |
| UI primitives | `@ui-sdk/react` + `@ui-sdk/core` `0.1.0-beta.25`, `radix-ui` `^1.9.0` |
| Icons | `reicon-react` `^1.2.7` |
| Validation | Zod `^4.6.7` |
| Data, Auth & Storage | Supabase (`@supabase/ssr` `^0.12.7`, `@supabase/supabase-js` `^2.120.1`), Resend SMTP for Magic Links |
| Metadata crawl | `cheerio` `^1.2.0` (deterministic DOM heuristics) |
| Chrome Extension | WXT `^0.21.5` (Manifest V3), React `^19.3.1`, Tailwind `^4.3.3` |
| Screenshot service | Playwright HTTP server (`services/screenshot`), Docker Compose |
| E2E tests | `e2e` `^0.26.1` with `@e2e-dev/web` `^0.17.2` |

## Project Structure

```text
uideck/
├── apps/
│   ├── web/                 # Next.js 16 App Router app (@uideck/web)
│   │   └── src/
│   │       ├── app/         # Routes: /, /login, /vault, /u/[username]/[slug], /api/*
│   │       ├── features/    # auth, vault, collections, capture, enrichment, landing
│   │       ├── lib/         # Supabase clients, screenshot helper
│   │       └── shared/      # ui/ primitives, theme/tokens.ts, lib/cn.ts
│   └── extension/           # WXT MV3 Chrome Extension (@uideck/extension)
│       └── entrypoints/     # background.ts, popup/
├── packages/
│   └── shared/              # @uideck/shared — pure TS + Zod schemas for web & extension
├── services/
│   └── screenshot/          # Self-hosted Playwright screenshot service
├── supabase/
│   └── migrations/          # SQL schema, RLS policies, get_public_collection RPC
├── tests/                   # E2E specs (*.e2e.ts) and fixtures
├── docs/                    # PROJECT_BRIEF.md, ARCHITECTURE.md, DESIGN_CONTEXT.md
├── assets/                  # icon.svg, landing-preview.png
├── AGENTS.md                # Agent instructions and repo conventions
├── DESIGN.md                # Design system: tokens, typography, guardrails
└── e2e.config.ts            # E2E runner configuration
```

## Getting Started

### Prerequisites

- Node.js 20 or newer
- pnpm 12 (`corepack enable` picks up the pinned `pnpm@12.23.0`)
- A Supabase project (Postgres, Auth, Storage)
- Optional: Docker for the self-hosted screenshot service

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment

```bash
cp apps/web/.env.example apps/web/.env.local
```

| Variable | Required | Default | Description |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | — | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | — | Supabase publishable (anon) key |
| `SUPABASE_SECRET_KEY` | Yes | — | Server-only Supabase secret key |
| `NEXT_PUBLIC_APP_URL` | Yes | — | Public app URL for auth redirects and shelf links |
| `SCREENSHOT_API_URL` | No | Microlink | Self-hosted screenshot service endpoint |
| `SCREENSHOT_API_KEY` | No | — | Auth key for the self-hosted screenshot service |
| `NEXT_PUBLIC_EXTENSION_ID` | No | — | Pinned extension ID for the one-click connect handshake |

Never commit `.env.local`.

### 3. Apply Supabase migrations

Run the SQL files in `supabase/migrations/` in order against your project — either through the Supabase Dashboard SQL Editor or with the Supabase CLI (`pnpm exec supabase db push`). Then follow [supabase/README.md](./supabase/README.md) to enable Google OAuth, Email Magic Link, redirect URLs, and Resend SMTP.

### 4. Start the web app

```bash
pnpm dev
```

The app runs at `http://localhost:3000`.

### 5. Optional: self-host the screenshot service

Skipped by default — URL captures fall back to Microlink. To self-host instead:

```bash
cd services/screenshot
cp .env.example .env        # set SCREENSHOT_API_KEY
docker compose up -d --build
```

Point `SCREENSHOT_API_URL` and `SCREENSHOT_API_KEY` in `apps/web/.env.local` at the service. Full instructions are in [services/screenshot/README.md](./services/screenshot/README.md).

### 6. Build and load the Chrome extension

```bash
pnpm --filter @uideck/extension build
```

Load the built folder as an unpacked extension from `chrome://extensions` with Developer mode enabled. For the release workflow and connect steps, see [apps/extension/README.md](./apps/extension/README.md).

## Verification & E2E Tests

UIDeck verifies features with static checks and end-to-end journeys — there are no unit tests.

| Command | Description |
|---|---|
| `pnpm typecheck` | Type-check web, extension, and shared (`pnpm -r typecheck`) |
| `pnpm lint` | ESLint for `apps/web` |
| `pnpm build` | Next.js production build |
| `pnpm exec e2e run` | E2E suite (same as `pnpm test:e2e`) |

E2E specs live in `tests/` and are configured by `e2e.config.ts`. Read `.agents/skills/e2e/SKILL.md` before writing or running one.

## Chrome Extension

The extension ships as a free unpacked build — it is not on the Chrome Web Store yet (which requires a registration fee). Download the latest `.zip` from the [uideck-extension releases page](https://github.com/K4nes/uideck-extension) (`v0.1.0` and newer), unzip it into a permanent folder, and load it unpacked.

The manifest pins the extension ID to `lkmokbkkcljiemdfbfpenakphagjalaa` through a public `manifest.key`, so every unpacked install keeps the same ID and one-click connect keeps working across updates. Your token is stored only in `chrome.storage.local` and can be revoked from UIDeck at any time.

## Documentation

| Document | What it covers |
|---|---|
| [DESIGN.md](./DESIGN.md) | Design system: theme strategy, exact color tokens, typography, radii, primitives, surfaces, and DO/DO NOT guardrails. |
| [AGENTS.md](./AGENTS.md) | Agent instructions: required reading, repository map, commands, architecture guardrails, and repo hygiene. |
| [docs/PROJECT_BRIEF.md](./docs/PROJECT_BRIEF.md) | Product problem, core solution, end-to-end capture flow, and build plan. |
| [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) | Folder conventions, runtime stack versions, invariants, and Next.js 16 notes. |
| [docs/DESIGN_CONTEXT.md](./docs/DESIGN_CONTEXT.md) | Full design history: locked decisions, canvas frame map, and research notes. |
| [apps/extension/README.md](./apps/extension/README.md) | Extension install, connect, update, and pinned-ID notes. |
| [LICENSE](./LICENSE) | Proprietary license: all rights reserved, buildathon evaluation only. |

## Contributing

PRs welcome. Run `pnpm typecheck && pnpm lint` before opening one.

## License

**All Rights Reserved — Buildathon Evaluation Only.** UIDeck is proprietary software, not open source, and not licensed under MIT or any other open-source license. See [`LICENSE`](./LICENSE).

The source is temporarily public for evaluation in the [Fireworks Ultra-Fast Buildathon](https://ultra-fast-buildathon.fireworks.ai/). Copying, modifying, redistributing, or commercial use of any part of this code, design, or assets requires prior written permission from the copyright holder.
