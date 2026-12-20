# UIDeck — Project Brief & 7-Day Buildathon Plan

> **One-liner:** Turn scattered UI library bookmarks into a visual, searchable personal deck—captured in 1 click straight from any library's homepage.

---

## 1. The Problem

Developers who don't design constantly discover UI component libraries while scrolling X (`Aceternity`, `Magic UI`, `React Bits`, `coss ui`, `Motion Primitives`, `Cult UI`, `Tailark`, `Skiper`, etc.). They click through to the library's website and bookmark it—only to end up with 30–50 indistinguishable text bookmarks in Chrome.

Two weeks later, when building a new project:
- You can't remember **which library is which** from a list of names.
- Normal bookmark tools grab generic site logos (OG images) instead of showing the actual homepage vibe.
- You have to open 10 tabs just to remember which library was **free**, used **Tailwind / Motion / GSAP**, or had an **animated background / marquee / pricing block**.

---

## 2. Core Solution

**UIDeck** pairs a **1-click Chrome Extension** with a **minimal, visual Web App** built specifically for collecting and searching UI component library websites across any stack or framework.

### End-to-End Flow

1. **1-Click Capture on Any Library Homepage (Chrome Extension)**
   - Click the UIDeck extension icon while visiting a component library's homepage.
   - Automatically captures:
     - Clean **above-the-fold homepage screenshot** (`chrome.tabs.captureVisibleTab`) for instant visual recognition.
     - Page **URL, title, favicon**, and visible text/navigation links.
   - Assign existing `Categories` (token input, no inline creation), pick a collection, and add a multi-line personal note — then hit `Save` and keep browsing.

2. **Lightweight Non-AI Metadata Crawl & Keyword Indexing (Backend)**
   - Uploads the homepage screenshot to storage.
   - Performs a lightweight crawl of the site's `/components` or `/docs` navigation links (`fetch` + `cheerio`, plus extension-captured DOM signals when available) — **no LLM or decision model**.
   - Extracts deterministic metadata only:
     1. **`search_keywords`:** Harvests meta description, headings, and nav/component link slugs (e.g., `"animated background"`, `"marquee"`, `"pricing"`, `"bento-grid"`) for instant search without cluttering cards or drawers with chip lists.
     2. **Optional `pricing` & `stack` hints:** Uses lightweight DOM heuristics (detect `--tw-` Tailwind classes, `framer-motion` / `motion.dev`, `gsap`, `THREE` / `WebGL`, `data-radix-*`, and `/pricing` snippets). Never overwrites user-edited fields.
     3. **Manual Categories:** Categories (`Landing Pages`, `Animations`, `Backgrounds`, `Forms`, `Dashboards`, plus custom tags) are created **only from the inline `+` popover in the Vault category bar** (Variant A1) and stay **optional at capture time** so 1-click saving stays fast. The Chrome Extension popup and `Edit details` both select from **existing categories only** (no inline category creation in either), so `Categories` can be set during capture with no follow-up edit step. *(Crawl public library pages only, never user notes or emails.)*

3. **Search by What You Need, Not the Library Name (Web App)**
   - **Visual Vault Grid:** Clean `16:10` homepage snapshots of all your saved libraries with text-only titles (`Indexing…` on the right only while pending; no pricing label), plus dedicated **Empty** and **Indexing** states.
   - **Instant Search Dialog:** Search `"animated background"`, `"marquee"`, or `"free forms"` directly from the top bar and see crisp `thumbnail + Name + domain` matches immediately.
   - **Category Tabs & Inline `+` Popover:** Category tabs left (`All`, `Landing Pages`, `Animations`, `Backgrounds`, `Forms`, `Dashboards`) followed by a quiet `+` button opening an anchored `272px` popover to create new categories and jump to overflow categories. No `Filter` button or `Filter` popover — the Pricing UI was removed for v0.1 simplicity (too many UI libraries are both Free and Pro).
   - **Floating Right Detail Sheet (`480px`) & Manage Flows:** Click any card to view its `16:10` preview, `Collection` picker, clearly labeled editable **`Note`** field, `Open` CTA, and `···` manage menu (`Edit details`, `Change collection`, `Delete`):
     - **Edit Details (in-place inside the `480px` sheet):** Compact preview with `Refresh snapshot`, `Name`, `URL`, **Token Input + Typeahead `Categories`** (assigns from existing categories only; `×` / `Backspace` to remove — new categories are created from the Vault category bar `+` popover), and multi-line `Note`. No `Pricing` segmented control.
     - **Change Collection (anchored `272px` popover):** Searchable list (`Find collection…`) of existing collections with checkmarks, subtle public globe indicators, and item counts strictly for arranging an item into collections.
   - **Visual Collections Shelf & Management:** Cosmos-style 3-tile collage cards with subtle accent globe icons on public shelves, a muted dashed `+ New Collection` tile opening a `440px` centered modal (`Private | Public` segmented control + live `/u/<username>/<slug>` preview), Collection Detail (`Public` toggle, `Copy link`, `···` menu with `Rename` modal + live slug preview and `Delete collection`), and an empty state.

### Stretch Goal (If Ahead of Schedule)
- **Public Shared Collection Page (`/u/:username/:slug`):** Read-only shared shelf view so you can share curated collections on X and let other developers open or copy libraries into their own UIDeck.
- **Extension Distribution (Local / Public Repo):** Ship `apps/extension` as an unpacked build (local / GitHub Release download) before any Chrome Web Store listing, since the store requires a registration fee. Releases are published from a separate public GitHub repo, `uideck-extension`, as a zipped unpacked build. A public `manifest.key` pins every unpacked install to Extension ID `lkmokbkkcljiemdfbfpenakphagjalaa` for 1-click handoff (`NEXT_PUBLIC_EXTENSION_ID`); the private signing `.pem` stays outside git at `~/.config/uideck/extension-key.pem`.

---

## 3. Recommended Tech Stack

| Layer | Technology | Rationale |
|---|---|---|
| **Repo Architecture** | **pnpm Monorepo** (`apps/web`, `apps/extension`, `packages/shared`) | Shared TypeScript types & Zod schemas across Web App and Chrome Extension. |
| **Web App & API** | **Next.js (App Router)** + TypeScript + **Tailwind CSS v4** | Unified frontend + API routes, zero-friction Vercel deployment (`/` landing page, `/login`, `/vault`, `/u/:username/:slug`). |
| **UI Primitives** | **`@ui-sdk/react` + `@ui-sdk/core`** + **cmdk** + **reicon-react** | React 19 native headless primitives (browser top-layer dialogs, drawers/sheets, popovers, menus, tabs, combobox, toasts; zero portals/providers) styled to V2 tokens, plus `cmdk` for `⌘K` instant search. |
| **Database, Auth & Storage** | **Supabase** (Postgres + Auth + Storage) + **Resend SMTP** | Relational data, Google OAuth + passwordless Email Magic Link (via Resend custom SMTP to avoid Supabase's 2/hr built-in cap), and screenshot hosting. |
| **Web Screenshot Capture** | **Managed Screenshot API** (`Microlink` / `ScreenshotOne` / `Cloudflare Browser Rendering`) | Reliable 1-call `1440×900` capture for Web App `Add URL` and `Refresh snapshot` without serverless Chromium bloat. |
| **Chrome Extension** | **WXT** (Manifest V3 + React + Tailwind) | Instant HMR, TypeScript native, clean MV3 setup with local `captureVisibleTab`. |
| **Metadata & Keyword Indexing** | `fetch` + **`cheerio`** DOM heuristics (no LLM) | Deterministic crawl for `title`, hidden `search_keywords` (headings, meta description, `/components` & `/docs` slugs), and optional `pricing` / `stack` hints. Categories stay user-managed. |

### Core Data Model (MVP)

- **`profiles`**: `id` (`user_id`), `username` (auto-generated random readable handle on first sign-up, e.g. `quiet-moss-42`, editable later), `created_at`
- **`libraries`**: `id`, `user_id`, `url`, `domain`, `name`, `screenshot_url`, `pricing` (`free | paid`, `default 'free'`) and `stack` (`text[]`) — both retained non-destructively in Postgres / `@uideck/shared` while removed from the v0.1 UI (`Add URL`, `Detail Sheet`, and `Filter` popover) for simplicity, `categories` (`text[]` — user-managed & extensible via Token Input + Typeahead; Vault bar shows `All` + top 5–6 most-used), `search_keywords` (`text[]` — crawled component & specialty terms for instant search), `personal_note`, `enrichment_status` (`pending | ready | failed`), `enrichment_meta` (`jsonb` — crawl/source provenance; never overwrite user-edited fields), `created_at`
- **`collections`**: `id`, `user_id`, `name`, `slug`, `is_public`, `created_at`
- **`collection_libraries`**: `collection_id`, `library_id` *(many-to-many: a library can belong to multiple collections; Detail Sheet displays `Hero & Shaders, +1` when in multiple)*
- **`extension_tokens`**: `id`, `user_id`, `token_hash` (SHA-256), `label`, `scopes` (`capture:write`, `collections:read`), `last_used_at`, `revoked_at`, `created_at`

### Web & Chrome Extension Authentication

- **Landing → Auth Continuity (`/` → `/login` → `/vault`):** Locked Graphite Dark landing page (`V2 · Graphite Dark · 00 Landing Page`) at `/` with a quiet `Sign in`-only header (hero owns the single `#2997FF` `Start your deck` CTA above the fold; sticky header reveals a compact CTA only after scrolling past the hero), Paper-inspired two-tone headline + layered V2 Vault & Extension Popup hero, 4-feature Are.na vertical scroll rail (`1-Click Homepage Capture`, `Categories & Search`, `Visual Collections`, `Shareable Public Shelves`), clean two-tone closing CTA, and flush-bottom **Bayer 4×4 ordered-dithered `UIDeck` wordmark** with bottom vignette dissolve. Flows directly into `/login` (with `← Home` returning to `/`); signed-in users open `/vault` directly.
- **Web App Auth (Google OAuth + Passwordless Magic Link):** Unified split-screen Sign In / Sign Up (`50/50` twin `20px`-rounded panels: Graphite Dark auth card left + unobstructed sunlit studio photography right, stored locally in `apps/web/public/images/`) supporting **Google OAuth** and **Email Magic Link** (no password form, no GitHub OAuth), transitioning smoothly to the anchored **Check Your Email** screen (`Resend link` cooldown timer, `Use a different email`, 10-minute expiry note). On first sign-up, a random readable `username` handle is generated automatically for optional public shelf URLs (`/u/:username/:slug`).
- **Extension Token Handoff (Option B — Scoped Bearer Token):** From the header Account Menu, users open **"Connect Extension"** to mint a scoped personal token (`capture:write`, `collections:read`). The token is stored solely in `chrome.storage.local` (handed off via `externally_connectable` restricted to `https://<uideck-domain>/*` when the extension is detected, or one-time copy-paste—never `localStorage` or wildcard `postMessage`). **Distribution:** Local unpacked extension / public repo download first (skipping the Chrome Web Store registration fee for now). Pin a public `key` in `apps/extension/wxt.config.ts` so every unpacked install shares the same deterministic Extension ID (`NEXT_PUBLIC_EXTENSION_ID`). Chrome Web Store listing remains optional later.
- **API Verification:** Extension capture requests send `Authorization: Bearer <token>`. The backend hashes the token with SHA-256, verifies it against `extension_tokens` (checking `revoked_at IS NULL`), and scopes writes strictly to that `user_id`. Users can create or revoke tokens in 1 click without logging out of the web app (revoking hard-deletes the token row).

---

## 4. V2 Locked Design Direction (Apple-Minimal + Hairlines)

> **Guiding Principle:** UIDeck is a **quiet museum frame** (Apple / Cosmos / Curated energy). The saved component library homepages are already vibrant—UIDeck stays ultra-clean, neutral, and divider-free so the libraries stand out.

### Strict Visual Rules
1. **90% Neutral + 10% Single Accent, Zero Gradients**
   - **Graphite Dark (Default):** `#141416` canvas · `#1D1D20` surface · `#222226` tint · `#F2F2F3` primary ink · `#8E8E93` secondary ink · `#2997FF` accent · `rgba(255,255,255,0.08)` / `0.14` 1px hairlines.
   - **Gallery Light:** `#FFFFFF` canvas · `#F5F5F7` surface & tint · `#181818` primary ink · `#6A6A6A` secondary ink · `#0071E3` accent · `rgba(0,0,0,0.08)` / `0.14` 1px hairlines.
   - Crisp `1px` hairlines define screenshot edges and floating surfaces instead of heavy shadows or glowing borders. No nested boxes inside boxes, no colored status dots, no explanatory subtitles.
2. **Typography & Spacing**
   - **Geist** everywhere: `18px` bold (`-0.02em`) headings, `16px` semibold card titles, `14px` regular–medium body/controls (`tabular-nums` for counts).
   - Strict `4px` spacing multiples, generous `1.5×` whitespace (`48px` page padding, `36px` grid gaps), proportional radii (`8px` controls, `12px` inputs, `16px` cards, `24px` dialogs, `32px` sheets), and `18px` / `1.5px`-stroke icons inside transparent `24×24` frames.
3. **Disciplined Card Anatomy (Zero Clutter)**
   - **Image:** Clean `16:10` homepage screenshot with `1px` hairline border. Only an intent-revealed `Open ↗` pill on hover.
   - **Footer Row:** Text-only library name left; `Indexing…` appears on the right only while pending. No pricing label, no monogram squares, no favicons, no one-line descriptions.
   - **Collection Cards:** 3-tile collage (`1.45fr 1fr` with stacked right previews), title left, optional accent globe icon (when public) + item count right.
4. **Tool-First Layout, Landing, Auth & Modals**
   - **Landing Page (`00` · Graphite Dark):** Quiet `Sign in`-only header (`80px`, divider-free), two-tone left-aligned display hero (`Every UI library you find. / Clipped in one click, kept visual forever.`) + layered real V2 Vault & Extension Popup (no `Filter` button or pricing labels), 4-feature vertical scroll rail showcasing differentiating features only (`1-Click Homepage Capture`, `Categories & Search`, `Visual Collections`, `Shareable Public Shelves`), clean two-tone closing CTA (`Stop losing UI libraries / in browser bookmarks.`), and flush-bottom **Bayer 4×4 ordered-dithered `UIDeck` wordmark** with bottom vignette dissolve.
   - **Twin-Inset Split Auth (`11` & `11b`):** `50/50` twin `20px`-rounded panels (`#141416` auth card left, pure sunlit studio artwork right) for Google OAuth + Email Magic Link and Check Your Email confirmation.
   - **Divider-free `80px` top bar:** `UIDeck` wordmark + `Vault` / `Collections` tabs left · Centered single-tint `Search` bar (no shortcut badge) · `Add` accent button + compact account avatar (`12 Account Menu` → `13 Connect Extension`) right.
   - **Detail Sheet Edit & Collection Picker (`03c`, `03d`):** In-place `Edit details` inside the `480px` sheet using a scalable **Token Input + Typeahead** for `Categories`; anchored `272px` searchable `Change collection` popover strictly for existing collections.
   - **Add URL Modal (`520px` stacked):** `44px` URL input → `176px` preview → **Token Input + Typeahead `Categories`** (existing categories only) → optional full-width `Collection` picker (when opened from inside a Collection) → full-width `72px` multi-line `Note` textarea → `Cancel` / `Add`. No `Pricing` segmented control.
   - **New / Rename Collection Modals (`440px` centered) & Delete Confirms (`360px`):** `48px` name input → `Private | Public` segmented toggle (on New) + live `uideck.app/u/<username>/<slug>` preview → `Cancel` / `Create` or `Save`. Lightweight `360px` destructive confirm dialogs (`#FF453A`) for `Delete library` and `Delete collection`.
5. **Chrome Extension Popup (`360px` wide · `04`, `04b`, `04c`)**
   - `Not Connected` onboarding prompt → `16:10` above-the-fold screenshot preview, auto-filled title & domain, **Token Input + Typeahead `Categories`** (existing categories only, no inline creation), Collection picker, multi-line `88px` `Note` textarea, full-width **`Save`** button (`⏎`) → crisp `Saved ✓` confirmation state. Field order matches the `06 Add URL Modal`, so capture sets categories in one step and the follow-up `Edit details` pass is no longer needed. No `Pricing` control. The landing page `ExtensionPopup` mirrors the same field order (Graphite Dark, `1px` hairlines, compact `32px` controls, no shortcut hint).

---

## 5. 7-Day Buildathon Roadmap

- **Day 1 — Design System & Static UI:** Lock V2 tokens (Graphite Dark + Gallery Light) and build the interactive UI shell (Split Auth + Magic Link screens, Vault grid + Empty/Indexing states, Detail Sheet + Manage/Edit/Change Collection, Search Dialog, Add URL Modal, Collections Shelf, New/Rename Collection Modals, Account Menu, Connect Extension Modal, and Extension Popup states).
- **Day 2 — Core Scaffold & Database:** Initialize Next.js + Tailwind + shadcn/ui + Supabase (`libraries`, `collections`, `collection_libraries`, `extension_tokens`, Storage bucket, Google OAuth + Email Magic Link Auth) and manual `Add URL` CRUD.
- **Day 3 — Chrome Extension (WXT):** Build 1-click `captureVisibleTab` + DOM metadata scrape + scoped Bearer token (`extension_tokens`) Connect Extension flow & authenticated capture endpoint (including Not Connected & Saved ✓ states).
- **Day 4 — Lightweight Metadata Crawl:** Wire `fetch` + `cheerio` DOM heuristics (plus extension DOM signals) to populate `search_keywords` and optional `pricing` / `stack` hints while keeping `categories` manual, with clean indexing shimmer states.
- **Day 5 — Search & Collections:** Connect instant search, Collections Shelf (`Private | Public`), `Copy link`, and manage actions (`Edit`, `Delete`, `Change collection`).
- **Day 6 — Polish & Public Shared Shelf:** Add empty states, keyboard navigation, theme toggle, and read-only `/u/:username/:slug` public collection view.
- **Day 7 — Seed, Deploy & Demo:** Clip 25–30 real UI libraries, QA end-to-end, deploy to Vercel, and record a crisp 60-second demo.

### 60-Second Buildathon Demo Script
1. Open 3 well-known UI library homepages (e.g., `reactbits.dev`, `coss.com/ui`, `magicui.design`).
2. Click the **UIDeck** extension once on each homepage—pick categories, add a quick note if desired, hit Save.
3. Switch to the **UIDeck** web app: all 3 appear as clean visual cards with their real home screens and categories.
4. Search **`"animated background"`** from the top bar → instantly surfaces the matching saved libraries with 1-click jump to open or inspect.

---

## 6. Testing, UI Engineering & CI Plan

### Frontend Build Standards (`ui-sdk` + `$modern-web-guidance`)
- **`ui-sdk` (`@ui-sdk/react` + `@ui-sdk/core`):** Preferred primitive layer for dialogs, sheets/drawers, popovers, menus, tabs, toggles, combobox/typeahead, and toasts in `apps/web` (React 19+ native, browser top-layer, CSS layer order `@ui-sdk/core/layer.css` → `tailwindcss` → `@ui-sdk/core/web.css` `layer(components)`). Before building or changing components with `ui-sdk`, follow the installed `ui-sdk` skill (`.agents/skills/ui-sdk`) and read `apps/web/node_modules/@ui-sdk/react/docs/llms.txt` (plus `core.md` by heading and `rendering.md` when authoring new primitives).
- **`$modern-web-guidance`:** Consult the `modern-web-guidance` skill first for all HTML/CSS and client-side UI work (modals/dialogs/popovers, forms, dark mode, accessibility, view transitions, CWV/CLS/INP, scrollbars, image optimization).

### Testing Strategy (E2E at the End)
- **No unit tests during feature build:** Skip writing unit test files (`*.test.ts`) during the 3-day sprint to keep build velocity high; rely on strict TypeScript (`typecheck`), `eslint`, and `next build` per task.
- **E2E Testing (At the End):** Use **e2e.com** following [e2e.com Quickstart](https://e2e.com/docs/quickstart.md) at the end of the build to verify critical end-to-end user journeys (`/login` auth flow, `/vault` Add URL + Detail Sheet, `⌘K` Instant Search, Collections management, and public shelves).

### CI Runner Migration (GitHub Actions → Instabox)
Point repository GitHub Actions CI jobs to **Instabox** once workflows are added in `.github/workflows/`.

**Saved prompt for later execution:**
```text
Move this repository's GitHub Actions jobs onto instabox.

1. Run npx instabox@latest to install or update the instabox CLI and its agent skill, then follow the skill's "CI (GitHub Actions)" section. If it asks me to sign in, show me the link and code.
2. Run instabox ci. If no GitHub App install is linked, or it can't see this repository, give me the link it prints and wait until I say I've installed it.
3. On a new branch, change runs-on: ubuntu-latest to runs-on: instabox-medium, and runs-on: macos-latest or macos-26 (not older macos-* pins) to runs-on: instabox-macos if this workspace is on a paid plan, in .github/workflows. Leave the steps alone.
4. Show me the diff, then push the branch and open a pull request.
5. Watch its checks with gh pr checks --watch and instabox ci, and tell me when they pass on instabox. Don't merge it.
```
