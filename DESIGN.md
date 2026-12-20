# UIDeck — Design System

> Single source of truth for UIDeck's V2 visual system. Every token below is copied verbatim from `apps/web/src/app/globals.css`, `apps/web/src/shared/theme/tokens.ts`, and `apps/web/src/app/layout.tsx`. For the full historical record (locked decisions, Doop canvas frame map, research notes), see [docs/DESIGN_CONTEXT.md](./docs/DESIGN_CONTEXT.md).

---

## 1. Design Philosophy & Theme Strategy

UIDeck is a **quiet, tool-first surface**: one `16:10` visual grid, `1px` hairlines instead of shadows, and zero decoration that competes with the user's saved library screenshots.

- **Graphite Dark is the default.** `layout.tsx` renders `<html data-theme="dark">`, and `DEFAULT_THEME = "dark"` in `tokens.ts`.
- **Gallery Light is opt-in.** Users switch themes from the account menu; the choice persists to `localStorage` under `uideck:theme`.
- **Zero reload flash.** A pre-hydration script in `apps/web/src/app/layout.tsx` (`THEME_INIT_SCRIPT`) reads `uideck:theme` and sets `document.documentElement.dataset.theme` plus the `color-scheme` meta content before first paint.
- **Hydration-safe.** `<html>` carries `suppressHydrationWarning`, and `<head>` declares `<meta name="color-scheme" content="dark light">`.
- **Single theme owner.** `apps/web/src/features/vault/deck-store.tsx` holds the runtime theme state (`useSyncExternalStore`), writes `uideck:theme`, dispatches `uideck:theme-change`, and keeps `document.documentElement.dataset.theme` and the `color-scheme` meta in sync.
- **CSS-first tokens.** Tailwind v4 `@theme inline` maps every custom property to a utility (`bg-canvas`, `text-ink`, `border-hairline`, `rounded-panel`, …). Never hard-code a hex value in a component.
- **Import order matters.** `@ui-sdk/core/layer.css` → `tailwindcss` → `@ui-sdk/core/web.css` in `layer(components)` → `tw-animate-css`.

---

## 2. Color Tokens

All values live in `apps/web/src/app/globals.css` (`:root, [data-theme="dark"]` and `[data-theme="light"]`) and are mirrored in `V2_TOKENS.theme` in `apps/web/src/shared/theme/tokens.ts`.

### Core palette

| Token | CSS variable | Tailwind utility | Graphite Dark | Gallery Light |
|---|---|---|---|---|
| Canvas | `--canvas` | `bg-canvas` | `#141416` | `#ffffff` |
| Surface | `--surface` | `bg-surface` | `#1d1d20` | `#f5f5f7` |
| Tint | `--tint` | `bg-tint` | `#222226` | `#f5f5f7` |
| Ink | `--ink` | `text-ink` | `#f2f2f3` | `#181818` |
| Ink secondary | `--ink-secondary` | `text-ink-secondary` | `#8e8e93` | `#6a6a6a` |
| Accent | `--accent` | `text-accent` / `outline-accent` | `#2997ff` | `#005bb5` |
| Accent solid | `--accent-solid` | `bg-accent-solid` | `#0071e3` | `#005bb5` |
| Accent foreground | `--accent-foreground` | `text-accent-foreground` | `#ffffff` | `#ffffff` |
| Destructive | `--destructive` | `text-destructive` | `#ff453a` | `#ff3b30` |
| Destructive solid | `--destructive-solid` | `bg-destructive-solid` | `#d12d24` | `#ff3b30` |
| Destructive foreground | `--destructive-foreground` | `text-destructive-foreground` | `#ffffff` | `#ffffff` |
| Hairline | `--hairline` | `border-hairline` | `rgba(255, 255, 255, 0.08)` | `rgba(0, 0, 0, 0.08)` |
| Hairline strong | `--hairline-strong` | `border-hairline-strong` | `rgba(255, 255, 255, 0.14)` | `rgba(0, 0, 0, 0.14)` |
| Scrim | `--scrim` | — | `rgba(0, 0, 0, 0.56)` | `rgba(0, 0, 0, 0.32)` |

**Intentional light-mode contrast adjustments:** Gallery Light does not reuse the dark accent. Dark uses `--accent: #2997ff` for rings/links with `--accent-solid: #0071e3` for filled buttons; light collapses both to `#005bb5` so text and solid fills pass contrast on white. Destructive follows the same pattern (`#ff453a` / `#d12d24` in dark, `#ff3b30` for both in light), and the scrim lightens to `0.32` on white.

### ui-sdk bridge tokens

`globals.css` also maps the palette onto `@ui-sdk/core` variables so primitives inherit the V2 look automatically.

| ui-sdk variable | Dark | Light |
|---|---|---|
| `--ui-background` | `var(--canvas)` | `var(--canvas)` |
| `--ui-foreground` | `var(--ink)` | `var(--ink)` |
| `--ui-muted` | `var(--surface)` | `var(--surface)` |
| `--ui-muted-foreground` | `var(--ink-secondary)` | `var(--ink-secondary)` |
| `--ui-border` | `var(--hairline)` | `var(--hairline)` |
| `--ui-input` | `rgba(255, 255, 255, 0.1)` | `rgba(0, 0, 0, 0.12)` |
| `--ui-primary` | `var(--accent-solid)` | `var(--accent-solid)` |
| `--ui-primary-foreground` | `var(--accent-foreground)` | `var(--accent-foreground)` |
| `--ui-destructive` | `var(--destructive-solid)` | `var(--destructive-solid)` |
| `--ui-ring` | `var(--accent)` | `var(--accent)` |
| `--ui-ring-border` | `rgba(255, 255, 255, 0.24)` | `rgba(0, 0, 0, 0.24)` |
| `--ui-overlay` | `var(--scrim)` | `var(--scrim)` |
| `--ui-radius` | `var(--radius-control)` | inherited from `:root` |
| `--ui-spacing` | `4px` | inherited from `:root` |
| `--ui-font-size` | `14px` | inherited from `:root` |
| `--ui-font-sans` | `var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif` | inherited |
| `--ui-font-mono` | `var(--font-geist-mono), ui-monospace, monospace` | inherited |

### Theme switching in CSS

```css
@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));
@custom-variant light (&:where([data-theme="light"], [data-theme="light"] *));
```

Use the `dark:` / `light:` variants only for genuinely theme-specific exceptions. Prefer the semantic tokens.

---

## 3. Typography

| Role | Value |
|---|---|
| Sans family | `Geist` (next/font, `--font-geist-sans`), subset `latin` |
| Mono family | `Geist_Mono` (next/font, `--font-geist-mono`), subset `latin` |
| CSS font vars | `--font-sans` / `--ui-font-sans`, `--font-mono` / `--ui-font-mono` |
| Body defaults | `bg-canvas text-ink font-sans`, `antialiased`, `min-h-full flex flex-col` |
| Selection | `selection:bg-accent/25 selection:text-ink` |
| Numeric alignment | `.tabular-nums` utility (`font-variant-numeric: tabular-nums`) — use for timers, counts, and code-like values |
| Display wordmark | SVG text, `fontWeight 700`, `fontSize 328`, `letterSpacing -14`, `fill="var(--tint)"` (`apps/web/src/features/landing/footer-wordmark.tsx`) — display text only, never paired with the brand mark |
| Brand mark | Bare `05 Bento Cut` Accent glyph, `viewBox 0 0 64 64`, accent cell `fill="var(--accent)"` + two right cells `fill="currentColor"` (`apps/web/src/shared/ui/brand-mark.tsx`). Sits `gap-2` beside the `UIDeck` wordmark in the landing, Vault, and public-collection headers. |

Font sizes are set per surface with Tailwind arbitrary values (for example `text-[14px]` on button labels). Keep body copy near `14px` and let hierarchy come from weight and the two ink tones, not from extra sizes.

---

## 4. Layout, Spacing & Radii

- **Spacing grid:** `4px`. `--spacing: 4px` in `@theme inline` and `--ui-spacing: 4px` for ui-sdk. Every padding, gap, and size should be a multiple of 4.
- **Card ratio:** `16:10` homepage screenshots everywhere a library is shown.
- **Top bar:** `80px`, divider-free. `BrandMark` + `UIDeck` wordmark lockup + `Vault` / `Collections` tabs left, centered single-tint search bar, `Add` button + compact account avatar right.
- **Max content width:** `1440px` (`max-w-[1440px]`), gutter `px-4 sm:px-8`.
- **Scrollbars:** thin (`8px` webkit), thumb `--hairline-strong`, transparent track.

### Radii

| Token | Value | Typical use |
|---|---|---|
| `--radius-control` | `8px` | Buttons, compact controls, `--ui-radius` |
| `--radius-input` | `12px` | Inputs and textareas |
| `--radius-card` | `16px` | Library cards, collection cards |
| `--radius-panel` | `20px` | Auth panels, large containers |
| `--radius-dialog` | `24px` | Modals (`Add URL`, `New/Rename Collection`, confirms) |
| `--radius-sheet` | `32px` | Detail sheet |

### Borders & elevation

- **Hairlines are the only separation device.** `1px` `--hairline` for resting edges, `1px` `--hairline-strong` for hover/emphasis and inputs.
- **No drop shadows.** Popovers, menus, modals, and the detail sheet use `shadow-none` plus a hairline border. Dark surfaces already sit above the canvas through the `canvas → surface → tint` ladder.
- **No boxes-in-boxes.** A framed element does not get a second inner frame.
- **No gradients.** Flat fills only.

---

## 5. Primitives & Iconography

| Layer | Package | Notes |
|---|---|---|
| UI primitives | `@ui-sdk/react` + `@ui-sdk/core` `0.1.0-beta.25` | React 19 native headless primitives: dialogs, sheets, popovers, menus, tabs, toggles, combobox/typeahead, toasts. Browser top-layer, no portals/providers. |
| Command search | `cmdk` `^1.1.1` | Backs the `⌘K` instant search dialog. |
| Icons | `reicon-react` `^1.2.7` | Wrapped by `apps/web/src/shared/ui/icon.tsx`; renders an `18px` glyph with native `1.5px` stroke in a `24×24` frame. |
| Styling helpers | `tailwind-merge` `^3.7.3`, `clsx` `^2.1.1`, `class-variance-authority` `^0.7.1` | Combined through `apps/web/src/shared/lib/cn.ts`. |
| Animation utility | `tw-animate-css` `^1.5.0` | Imported after the ui-sdk layers. |

Local wrappers live in `apps/web/src/shared/ui/`: `button`, `command`, `confirm-delete-dialog`, `dialog`, `dropdown-menu`, `icon`, `input`, `popover`, `sheet`, `textarea`.

**Known upstream workaround:** `globals.css` overrides ui-sdk's `transition: filter 0s linear 0.3s` shorthand with `transition-delay: 0s` on `button[data-slot]`, `[data-slot][role="menuitem"]`, and `[data-slot][role="option"]` so Tailwind `transition-colors` hovers do not lag by 300ms. Remove that block once the upstream issue is fixed.

Before building or changing a primitive, follow the `ui-sdk` skill and read `apps/web/node_modules/@ui-sdk/react/docs/llms.txt` (plus `core.md` by heading and `rendering.md`).

---

## 6. Key Surfaces & States

| Surface | Route / Location | Notes |
|---|---|---|
| **Landing** | `/` (`apps/web/src/app/page.tsx`, `apps/web/src/features/landing/`) | Graphite Dark. Quiet `Sign in`-only `80px` header, two-tone display hero, real V2 Vault + Extension Popup proof framed with hairlines, 4-feature vertical rail (`1-Click Homepage Capture`, `Categories & Search`, `Visual Collections`, `Shareable Public Shelves`), two-tone closing CTA (`Stop losing UI libraries / in browser bookmarks.`), flush-bottom `UIDeck` wordmark. |
| **Vault** | `/vault` | `16:10` card grid, category bar with the quiet `+` New Category popover, `Empty` and `Indexing` states. Card = screenshot + `1px` hairline + text-only name; `Open ↗` pill appears on hover only. `Indexing…` sits on the right only while pending. |
| **Detail Sheet** | Inside `/vault` (`480px` floating right sheet) | Editable note, manage menu (`Edit details`, `Change collection`, `Delete`), in-place `Edit details` with token-input + typeahead categories (existing categories only), `272px` anchored `Change collection` popover (existing collections only, no `+ New collection`). |
| **Collections** | `/vault/collections`, `/vault/collections/[slug]` | 3-tile collage cards (`1.45fr 1fr` with stacked right previews), `+ New Collection` dashed tile, `440px` New/Rename modals with `Private \| Public` toggle and live `/u/<username>/<slug>` preview, `360px` destructive confirms. |
| **Public Shelf** | `/u/[username]/[slug]` | Read-only. Renders only `is_public = true` collections through the `get_public_collection` SECURITY DEFINER RPC; never exposes `personal_note`, email, or `enrichment_meta`. |
| **Login** | `/login` (`apps/web/src/features/auth/login-split-screen.tsx`) | Twin-inset `50/50` layout: auth panel left (`bg-canvas` on `bg-surface`, `dark:bg-[#0C0C0E]`), unobstructed sunlit studio photograph right. Single state machine: `credentials` → `check-email`. Google OAuth + Email Magic Link only. |
| **Connect Extension** | Account menu → Connect Extension | Option B scoped bearer token. Pings the extension with `UIDECK_PING` over `externally_connectable` for one-click connect, or falls back to a copy-paste personal token. Revoking hard-deletes the token row. |
| **Command Search** | `⌘K` / `Ctrl+K` anywhere in `/vault` | `cmdk` dialog returning thumbnail + name + domain matches. `⌘↵` / `Ctrl+↵` opens the highlighted result. |

---

## 7. DO / DO NOT Guardrails

**DO**

- Use semantic tokens (`bg-canvas`, `bg-surface`, `bg-tint`, `text-ink`, `text-ink-secondary`, `border-hairline`, `bg-accent-solid`). They already resolve per theme.
- Make every new surface theme-aware — including `/login` and the landing footer wordmark (`fill="var(--tint)"`), not just the Vault.
- Keep `1px` hairlines and `shadow-none` on popovers, menus, modals, and the detail sheet.
- Size things on the `4px` grid and keep library previews at `16:10`.
- Create categories only from the Vault category bar `+` popover. Capture and `Edit details` select from existing categories.
- Respect `prefers-reduced-motion` for any theme or state transition.
- Verify with `typecheck`, `lint`, and `build`; E2E coverage is the test layer.

**DO NOT**

- Do not hard-code hex values, `rgba()` fills, or `dark:` overrides where a token exists.
- Do not add dark drop shadows or glow effects to overlays.
- Do not add gradients, boxes-in-boxes, helper subtitles, or decorative chip lists.
- Do not add favicons, monogram squares, or one-line descriptions to library cards.
- Do not build a Pricing UI, `Stack` UI, or the `07 Filter Popover` — removed for v0.1. `libraries.pricing` and `libraries.stack` stay in Postgres and `@uideck/shared` only, so they can return without a migration.
- Do not add inline category creation to the extension popup or `Edit details`.
- Do not add a `+ New collection` button inside the `Change collection` popover.
- Do not embed generic SaaS mockups in product surfaces — always reuse real V2 screens.

---

## Related Documents

- [docs/DESIGN_CONTEXT.md](./docs/DESIGN_CONTEXT.md) — full historical design record, locked decisions, Doop canvas frame map, and research notes.
- [docs/PROJECT_BRIEF.md](./docs/PROJECT_BRIEF.md) — product scope and build plan.
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — folder conventions, runtime stack, and invariants.
