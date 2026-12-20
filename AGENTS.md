# UIDeck Agent Instructions

## Required Reading

- Read `docs/PROJECT_BRIEF.md`, `docs/DESIGN_CONTEXT.md`, and `docs/ARCHITECTURE.md` before designing or implementing features.
- Before using `ui-sdk` (`@ui-sdk/react` / `@ui-sdk/core`), follow the `ui-sdk` skill if it's installed, and read `apps/web/node_modules/@ui-sdk/react/docs/llms.txt` (relative to `apps/web`: `node_modules/@ui-sdk/react/docs/llms.txt`). To build a new component, also search `apps/web/node_modules/@ui-sdk/react/docs/core.md` by heading, and read `rendering.md` next to it.
- Before writing or refactoring HTML/CSS or client-side DOM/UI code, follow the `modern-web-guidance` skill when available.
- **Testing preference:** Do NOT create unit tests (`*.test.ts` / Vitest specs) while building features. Verify with `typecheck`, `lint`, and `build`; E2E testing (`e2e.com`) will be run at the end.

End-to-end tests use e2e; read .agents/skills/e2e/SKILL.md before writing or running one.

## Repository Map

| Path | What lives there |
|---|---|
| `apps/web` | Next.js 16 App Router app (`@uideck/web`): routes in `src/app`, Feature-First modules in `src/features`, primitives in `src/shared`, Supabase helpers in `src/lib`. |
| `apps/extension` | WXT MV3 Chrome Extension (`@uideck/extension`): `entrypoints/background.ts` + `entrypoints/popup/`, config in `wxt.config.ts`. |
| `packages/shared` | `@uideck/shared` — pure TypeScript + Zod v4 schemas, types, and helpers shared by web and extension. |
| `services/screenshot` | Self-hosted Playwright screenshot service (`server.mjs`, Docker Compose). |
| `supabase/migrations` | SQL migrations and RLS policies (`supabase/README.md`). |
| `tests` | E2E specs (`*.e2e.ts`) and fixtures, driven by `e2e.config.ts`. |
| `docs` | `PROJECT_BRIEF.md`, `ARCHITECTURE.md`, `DESIGN_CONTEXT.md`. |
| `assets` | Repo-level brand assets (`icon.svg`, `landing-preview.png`). |

## Commands

Run from the repository root:

```bash
pnpm install
pnpm dev            # pnpm --filter @uideck/web dev
pnpm build          # pnpm --filter @uideck/web build
pnpm start          # pnpm --filter @uideck/web start
pnpm lint           # pnpm --filter @uideck/web lint
pnpm typecheck      # pnpm -r typecheck (web + extension + shared)
pnpm exec e2e run   # E2E suite (same as pnpm test:e2e)
```

- `cd apps/web && npx eslint .` is a useful direct lint invocation when you need unfiltered ESLint output.
- Extension-only build/zip: `pnpm --filter @uideck/extension build` / `zip`.

## Where Things Go

| Change | Location |
|---|---|
| New route or API handler | `apps/web/src/app/**` — keep it thin, delegate to `src/features/*`. |
| Feature logic, queries, components | `apps/web/src/features/<feature>/` — flat, Feature-First. |
| Shared primitive or theme token | `apps/web/src/shared/ui/`, `apps/web/src/shared/theme/tokens.ts`, plus `apps/web/src/app/globals.css`. |
| Schema, type, or pure helper used by web and extension | `packages/shared/src/<domain>/`, re-exported from `packages/shared/src/index.ts`. |
| Extension UI or background behaviour | `apps/extension/entrypoints/`. |
| Schema or RLS change | `supabase/migrations/` as a new timestamped SQL file. |
| E2E journey | `tests/*.e2e.ts`. |

## Design & Documentation

- `DESIGN.md` is the single-source-of-truth design guide: theme strategy, exact color tokens, typography, spacing, radii, primitives, and DO/DO NOT guardrails. Read it before touching any visual surface.
- `docs/DESIGN_CONTEXT.md` holds the full historical record: locked decisions, Doop canvas frame map, research notes, and landing/auth continuity rules.
- `docs/ARCHITECTURE.md` describes folder conventions, runtime stack versions, and invariants.

## Shipped Scope & Architecture Guardrails

Verify against code before claiming a feature exists. Current shipped reality:

- **Next.js 16 Cache Components** — `cacheComponents: true`; public shelf data loads go through `loadPublicCollection` in `apps/web/src/features/collections/public-collection-server.ts`, which calls `await io()` before the RPC so the read stays out of the prerender pass. Public reads use the stateless `createSupabasePublicClient()` from `apps/web/src/lib/supabase/public.ts`.
- **Auth** — Google OAuth + Resend SMTP Magic Link only. No passwords, no GitHub OAuth.
- **Metadata crawl** — non-AI `cheerio` DOM heuristics in `apps/web/src/features/enrichment`. No Gemini, no LLM pipeline.
- **Search** — there is **no** instant search dialog, **no** `⌘K` / `Ctrl+K` shortcut, **no** `Alt+S` shortcut, and **no** `cmdk` dependency. Vault filtering runs through the category tabs. `libraries.search_keywords` stays in Postgres, `@uideck/shared`, and the enrichment crawl non-destructively.
- **No Pricing UI** — pricing/stack segmented controls and the `07 Filter Popover` were removed for v0.1. `libraries.pricing` and `libraries.stack` remain non-destructively in Postgres and `@uideck/shared`.
- **Chrome Extension** — pinned unpacked ID `lkmokbkkcljiemdfbfpenakphagjalaa` via public `manifest.key` in `apps/extension/wxt.config.ts`. One-click connect uses the `UIDECK_PING` / `UIDECK_CONNECT_TOKEN` handshake over `externally_connectable`; the bearer token lives client-side only in `chrome.storage.local` (`apps/extension/lib/storage.ts`), and only its SHA-256 hash is stored server-side in Postgres (`extension_tokens.token_hash`).
- **Token revoke** — hard-deletes the `extension_tokens` row. There is no revoked history and no per-row `Regenerate` action.

## Security & Repo Hygiene

- Never commit `.env*` files or `*.pem` keys. Only `.env.example` files belong in git.
- The extension's private `.pem` signing key lives outside git (at `~/.config/uideck/extension-key.pem`); only the public `manifest.key` is committed.
- The demo video project (`uideck-video`) stays outside this repository.
- Never expose `personal_note`, user emails, or `enrichment_meta` on public shelves or to crawlers.
- Do not run `git add`/`commit` on unrelated uncommitted files; leave pre-existing working-tree changes alone.
