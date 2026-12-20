# UIDeck — Design & Product Context Handoff

> Single source of truth for UIDeck’s locked V2 visual system, user preferences, Doop canvas map (`fnSo9uKA18`), research findings, and architecture decisions. Pair with [PROJECT_BRIEF.md](./PROJECT_BRIEF.md) before designing new screens or writing code.

---

## 1. Locked Product & Architecture Decisions

| Area | Locked Decision | Notes / Rationale |
|---|---|---|
| **Repo Layout** | **pnpm Monorepo** (`apps/web`, `apps/extension`, `packages/shared`) | Share Zod schemas, query contracts, and TypeScript types between Web App and Chrome Extension. |
| **Web App & Routes** | **Next.js (App Router)** + TypeScript + **Tailwind CSS v4** + **`@ui-sdk/react` + `@ui-sdk/core`** + **cmdk** + **radix-ui** | `/` landing page → `/login` unified auth → `/vault` signed-in app → `/u/:username/:slug` read-only public shelf. Headless UI primitives come from `@ui-sdk/react` / `@ui-sdk/core` (browser top-layer dialogs, sheets, popovers, menus, tabs, combobox, toasts), `cmdk` powers `⌘K` search, and `radix-ui` covers the remaining primitives. |
| **Chrome Extension** | **WXT** (Manifest V3 + React + Tailwind) | Uses local `chrome.tabs.captureVisibleTab` for free, instant, JS/WebGL-accurate captures. |
| **Web Screenshots** | **Managed Screenshot API** (`Microlink` / `ScreenshotOne` / `Cloudflare Browser Rendering`) | Used for Web App `06 Add URL Modal` and `03c Refresh snapshot` without serverless Chromium bloat. |
| **Auth (Web App)** | **Supabase Auth: Google OAuth + Passwordless Email Magic Link ONLY** | **No GitHub OAuth, no password form.** Configure free **Resend custom SMTP** in Supabase Auth to avoid Supabase’s ~2 emails/hr default SMTP cap. |
| **Auth (Extension)** | **Option B — Scoped Bearer Token** (`extension_tokens`, SHA-256 hash) | Scopes `capture:write`, `collections:read`. Stored solely in `chrome.storage.local` via `externally_connectable` (when detected via `NEXT_PUBLIC_EXTENSION_ID`) or one-time copy-paste. **Distribution:** Local unpacked build, zipped and published as releases in the separate public repo `uideck-extension` (skipping the Chrome Web Store fee for now). A public `manifest.key` pins the Extension ID to `lkmokbkkcljiemdfbfpenakphagjalaa`; the private `.pem` stays outside git at `~/.config/uideck/extension-key.pem`. Revoking hard-deletes the token row (no revoked history, no per-row `Regenerate`). |
| **Public Handle** | **Auto-generated random readable handle** (`profiles.username`) | Generated silently on first sign-up (e.g., `quiet-moss-42`), editable later. Zero email exposure, zero onboarding friction. |
| **Collections** | **Many-to-Many** (`collection_libraries` join table) | One library can belong to multiple collections; Detail Sheet shows `Hero & Shaders, +1` when assigned to multiple. |
| **Categories** | **Manual — Vault Bar Inline `+` Popover (Variant A1)** | Created **only** via the quiet `+` button in the Vault category bar (`272px` anchored popover with live preview row + overflow category counts; see Doop frame `qcW-op2xi1`). Optional at capture time so 1-click saving stays fast. `04 Extension Popup` capture and `03c Edit Details` both use the Token Input + Typeahead to assign from **existing categories only** (no inline creation in either), so categories are set during capture with no follow-up edit step. |
| **Pricing & Stack (v0.1)** | **Removed from UI for v0.1** | The Pricing UI (segmented controls in `Add URL`, `Detail Sheet` / `Edit details`, and `04 Extension Popup`, plus the `07 Filter Popover`) was removed for v0.1 simplicity — too many UI libraries are both Free and Pro. `libraries.pricing` (`free \| paid`, `default 'free'`) stays non-destructively in Postgres / `@uideck/shared`, matching the existing `libraries.stack` strategy, so both can return later without a migration. |
| **Metadata & Keyword Indexing** | **Non-AI `cheerio` DOM crawl (no LLM / decision model)** | Replaced the earlier `gemini-decision-2` + `gemini-3.5-flash-lite` plan as overkill for v0.1. A lightweight `fetch` + `cheerio` crawl (plus extension DOM signals) extracts `title`, `search_keywords` (meta description, headings, `/components` & `/docs` slugs), and optional `pricing` / `stack` hints. Store crawl provenance in `enrichment_meta` JSONB, never overwrite user-edited fields, and crawl public library pages only. |
| **Delete Actions** | Lightweight **`360px` destructive confirm dialogs** (`#FF453A`) | Match `08` / `09c` modal tokens during implementation (`Delete library` / `Delete collection`). |

---

## 2. Frontend Interface Design Spec (Non-Negotiable)

### Core Philosophy
UIDeck is a **quiet museum frame** modeled on Apple’s minimal visual discipline. Saved React component library screenshots are already visually loud—UIDeck stays neutral, hairline-crisp, and spacious so the libraries stand out.

### Color & Surface Tokens (90% Neutral · 10% Single Accent · Zero Gradients)
- **Graphite Dark (Default):**
  - Canvas `#141416` · Surface `#1D1D20` · Tint `#222226`
  - Primary Ink `#F2F2F3` · Secondary Ink `#8E8E93`
  - Single Accent `#2997FF` · Destructive `#FF453A`
  - Hairlines `1px solid rgba(255,255,255,0.08)` (default) / `rgba(255,255,255,0.14)` (strong)
- **Gallery Light:**
  - Canvas `#FFFFFF` · Surface & Tint `#F5F5F7`
  - Primary Ink `#181818` · Secondary Ink `#6A6A6A`
  - Single Accent `#0071E3`
  - Hairlines `1px solid rgba(0,0,0,0.08)` (default) / `rgba(0,0,0,0.14)` (strong)

### Typography, Spacing, Radii & Icons
- **Font:** **Geist** everywhere (**never introduce serif fonts**).
  - Headings: `18px` bold (`600–700`, `-0.02em` tracking)
  - Card titles: `16px` semibold · Body / Controls: `14px` regular–medium (`font-variant-numeric: tabular-nums` for counts/timers)
- **Spacing Grid:** Strict whole multiples of **`4px`** (`48px` page padding, `36px` grid gaps, `1.5×` typical whitespace—leave space empty rather than filling it).
- **Radii:** Proportional by scale (`8px` small controls · `12px` inputs/menus · `16px` cards · `20px` twin-inset panels · `24px` dialogs · `32px` sheets).
- **Icons:** **Reicon** (`18px` glyph, `1.5px` stroke width, inside a transparent `24×24` frame).
- **Interaction:** Show secondary controls by intent (hover/focus/active); use open/close delays + safe triangle for desktop multi-level menus.

---

## 3. Hard "DO NOT" Guardrails (From User Corrections)

Never violate or re-add any of the following:
1. **No boxes inside boxes, no nested cards, no extra dividers, no fake browser/window chrome.**
2. **No taglines, subtitles, eyebrow labels, secondary labels, or explanatory helper text.** Separate levels with alignment, weight, contrast, and whitespace.
3. **No gradients, neon/saturated UI colors, complex shadows, or colored status dots.**
4. **No `Filter` popover and no pricing UI** — the `07 Filter Popover` and all Pricing controls/labels were removed for v0.1 simplicity (see `Pricing & Stack (v0.1)` above). `07 Filter Popover` Doop frames are archived only. No `Status` (`Go-To`) filter.
5. **No frame-based flow banners or arrow frames** on Doop canvases.
6. **Library Card Anatomy:** `16:10` screenshot (`1px` hairline, intent-only `Open ↗` pill on hover) + text-only name left (`Indexing…` on the right only while pending; no pricing label). **No favicons, no monograms, no descriptions.**
7. **Auth Screens (`11` & `11b`) User Edits — Locked as-is:**
   - **Google OAuth + Email Magic Link only** (no `Continue with GitHub` button).
   - **No top-right status labels** (`Passwordless sign-in` / `Magic link sent`).
   - **No micro-caption** under `Send magic link`.
   - **No `Open mail app` button** on `11b` (`Resend link in 0:42` + `Use a different email` only).
   - **100% unobstructed sunlit studio photograph** (`https://doop.design/a/TiGCoi_PEf.png`) — **zero corner pills, badges, captions, or gradient overlays** on the image.
8. **Photography Taste:** User rejected sterile dark-void CGI/glass/abstract renders and artificial props. Keep editorial photography 100% real-world, warm natural daylight, authentic film texture (user has `sunlit-studio-still.png` saved locally for `apps/web/public/images/`).
9. **`03d Change Collection`:** Strictly for arranging an item into existing collections — **no `+ New collection` button** inside the popover.
10. **`03c Edit Details`:** Uses **V2 Token Input + Typeahead** for `Categories` to pick from **existing categories only** (never wrapping static pill buttons, and **no inline create** inside `Edit details` — new categories are created from the Vault category bar `+` popover). The same rule holds for `04 Extension Popup` capture: existing categories only, no inline create, no `Enter ↵` hint.
11. **Real V2 UI in Demos:** Always embed/reuse actual locked `UIDeck UI v2` screens and `<doop-use>` components (`V2TopBar`, `V2NavTab`, `V2Button`, `V2LibraryItem`)—never generic SaaS mockups.

---

## 4. Doop Canvas Map (`fnSo9uKA18` — `uideck`)

### Active Pages
| Page | Page ID | Purpose |
|---|---|---|
| **UIDeck UI v2** | `LVe_4qY2tc` | **Master locked design** — 34 organized screens, 0 overlaps, clickable Graphite Dark prototype starting at `Rgstjskh_2`. |
| **Components** | `page-mxpr3c6w` | Reusable `<doop-use>` V2 components (`V2TopBar`, `V2NavTab`, `V2Button`, `V2LibraryItem`). |
| **Landing References** | `CUT_o49SXq` | 16 verified live landing page screenshots (4×4 grid). |
| **Login References** | `9p7a8MiyUQ` | 24 split-login references (12 showcase + 12 live; user favorites: **fal.ai, Krea, Higgsfield, Leonardo, Neon, Kling**). |
| **Design References** / **UIDeck UI v1** | `fnSo9uKA18:page1` / `M4jpHhPf0k` | Initial references and v1 archive. |

### Complete `UIDeck UI v2` (`LVe_4qY2tc`) Screen Index (34 Frames)
- **Row 1 (`y=160`) · Auth & Account (Graphite Dark)**
  - `5A_anIo6Tj` — `11 Sign In / Sign Up` *(Twin Inset 50/50 · Google + Magic Link · Sunlit studio photo)*
  - `ovGpWdvrkg` — `11b Check Your Email (Magic Link)` *(Same Twin Inset · Resend timer + Use different email)*
  - `Hgz-fB9HVe` — `12 Account Menu` *(Header avatar dropdown)*
  - `uLxThKS6kA` — `13 Connect Extension Modal` *(Option B Scoped Bearer Token)*
- **Row 2 (`y=1420`) · Vault, States & Search (Graphite Dark)**
  - `Rgstjskh_2` — `01 Main Vault` *(1440×1220 · Prototype start frame)*
  - `8txv_I2qhD` — `01b Main Vault (Empty)`
  - `FXHl7BeaMg` — `01c Main Vault (Indexing)` *(historical Doop frame name: `01c Main Vault (AI Indexing)`)*
  - `HTcLyzF7j3` — `02 Search Dialog` *(`⌘K`)*
  - `iw-62-Uw-a` — `07 Filter Popover` *(deprecated / archived — Filter popover removed for v0.1)*
- **Row 3 (`y=3000`) · Detail Sheet & Manage Flows (Graphite Dark)**
  - `tePNeEF9LD` — `03 Detail Sheet` *(480px floating right sheet · editable Note)*
  - `rfenq85J7z` — `03b Detail Sheet · Manage Menu` *(`Edit details`, `Change collection`, `Delete`)*
  - `0SsU8D0iDV` — `03c Detail Sheet · Edit Details` *(In-place edit · V2 Token Input + Typeahead Categories)*
  - `Kb0f0WSmjA` — `03d Detail Sheet · Change Collection` *(272px anchored picker · existing collections only)*
- **Row 4 (`y=4260`) · Capture & Chrome Extension (Graphite Dark)**
  - `YM9ABA_akv` — `06 Add URL Modal` *(V1 · 520px stacked · 176px preview · 72px Note; historical frame still shows `Free | Paid` pricing, removed in v0.1)*
  - `MvW4omr7Vd` — `04b Extension (Not Connected)` *(408×272)*
  - `uGt3qN5q_v` — `04 Extension Popup` *(E1 · 408×728 · 360px card · Categories token input (existing only) · 88px Note; historical frame still shows `Free | Paid` pricing, removed in v0.1)*
  - `MFGq016m04` — `04c Extension (Saved ✓)` *(408×290)*
- **Row 5 (`y=5520`) · Collections Shelf & Creation (Graphite Dark)**
  - `o-cB9f1Kcz` — `05 Collections Shelf` *(3-tile collage cards + dashed `+ New Collection` tile)*
  - `0laSN6nrRu` — `08 New Collection Modal` *(440px · `Private | Public` toggle + live slug preview)*
  - `M-Ig5h9xb9` — `10 Collection Detail (Empty)`
  - `q3PIt_WWdZ` — `09 Collection Detail`
- **Row 6 (`y=6780`) · Collection Manage & Public Sharing (Graphite Dark)**
  - `lGe-7Tvp7d` — `09b Collection Detail · Copy Link & Manage`
  - `IM_otN5s52` — `09c Collection Detail · Rename Collection` *(440px · live slug update preview)*
  - `6UqfUrGeQZ` — `14 Public Collection View` *(`/u/kanes/saas-starter`)*
- **Rows 7–9 (`y=8240–11080`) · Gallery Light Theme Mirror (10 Core Screens)**
  - `_PWoFnhceD` (`01`), `T4xyAhAA8n` (`03`), `YGzOOFWy8K` (`02`), `Gr_bS-ODhn` (`06`), `jtNSgn15pz` (`04`), `qMJzUZa_QL` (`05`), `TGbjnNGflu` (`08`), `ouHijD-QPk` (`10`), `OeiwdTnfJ3` (`09`). `Pg-qeNCFLL` (`07 Filter Popover`) is deprecated / archived.

### Key Permanent Doop Assets
- **Locked Auth Sunlit Studio Photo:** `https://doop.design/a/TiGCoi_PEf.png`
- **V2 Sample Library Screenshots:** `React Bits` (`xDgLpim3_1.jpg`), `Magic UI` (`XFGCrRE5D5.jpg`), `coss ui` (`k84xMFpPqg.jpg`), `Aceternity UI` (`gogn1XFEoK.jpg`), `Motion Primitives` (`ihkmwyDo3E.jpg`), `Cult UI` (`lwoy3PrkIZ.jpg`)

---

## 5. Landing Page Research & Auth Continuity Blueprint

### Top Insights From 4-Agent Pi Swarm (16 Mounted References on `CUT_o49SXq`)
- **Visual Vault Peers (`01–08`):** **Cosmos** (strongest warm-photo → split-auth continuity), **mymind** (1-sentence Chrome extension story), **Savee** (passwordless restraint), **Mobbin** (real UI screenshot proof), **Eagle** (honest full-app visual window), **Are.na** (clean `Capture / Arrange / Search` pacing).
- **Dev Craft Peers (`09–12`):** **Linear** (`1px` hairline framed real product window on dark shell), **Raycast** (keyboard-first `⌘K` cues + dark-to-dark auth), **Dub** (3-tab feature switcher + twin split auth), **Resend** (editorial dark scale + `← Home`).
- **Editorial Photo-Meets-UI (`13–16`):** **Paper** (~6 tight beats, warm gallery + hairline UI), **Saturn** (real-world photo hero → 50/50 split auth), **Daylight** (sunlit leaf/shadow photography + minimal UI), **Screen Studio** (short capture-flow demo).

### Landing `/` → Auth `/login` Continuity Rules
1. **Keep Landing Tight:** 4–5 quiet sections max—zero fluff, zero logo walls, zero pricing walls, zero nested boxes or subtitles.
2. **Real Product Proof:** Show actual **UIDeck UI v2** screens (Vault grid, `⌘K` Search, `04 Extension Popup`, `05 Collections Shelf`) framed purely with `1px` hairlines.
3. **Visual Bridge to `/login`:** Share the exact `20px`-rounded twin-inset geometry and unobstructed sunlit studio photo (`https://doop.design/a/TiGCoi_PEf.png`) + consistent `80px` divider-free header (`UIDeck` wordmark + `Sign in` / `Start your deck`, mapping cleanly to `← Home` on `/login`).
4. **Typed Email Handoff:** Optional inline email CTA routes `/login?email=<encoded>` (Zod-validated in `packages/shared`, prefills email without auto-submitting, then strips `email` from the URL after hydration).
5. **Single `/login` State Machine:** Transition in-place (`credentials` → `check-email`) with the right sunlit photo fixed (`~180–240ms` opacity/translate, respecting `prefers-reduced-motion`).
