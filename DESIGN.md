# Dark Stadium Track Design System

The IITGN Athletics Directory uses a Dark Stadium Track visual system defined in
`styles.css`. Every color, font, radius, and spacing token lives in `:root` so
both `index.html` and `medals.html` share a consistent, high-contrast look
without external CSS frameworks or build steps.

## Color tokens

All colors are declared in `:root` inside `styles.css`. Never hardcode hex or
`rgba(...)` values in component rules.

| Token | Value | Purpose |
| :--- | :--- | :--- |
| `--bg` | `#0b0d10` | Obsidian page background |
| `--surface` | `#13171d` | Card and modal surface |
| `--surface-elevated` | `#1b212a` | Secondary buttons, avatar fallback, chips |
| `--surface-muted` | `#181d25` | Hover states and subtle containers |
| `--ink` | `#f5f4f0` | Primary high-contrast text |
| `--ink-muted` | `#b0b5c0` | Secondary body copy and metadata |
| `--ink-subtle` | `#8b92a0` | Labels and tertiary hints |
| `--border` | `rgba(245, 244, 240, 0.11)` | Default hairline borders |
| `--border-strong` | `rgba(245, 244, 240, 0.22)` | Inputs, interactive borders, scrollbars |
| `--accent` | `#f05d40` | Primary cinder-orange CTA background and caret |
| `--accent-hover` | `#ff7154` | Primary button hover state |
| `--accent-soft` | `rgba(232, 82, 52, 0.16)` | Discipline badge and soft highlight fill |
| `--accent-ink` | `#0b0d10` | Dark text on `--accent` buttons and `::selection` |
| `--accent-text` | `#ff9680` | Accessible accent text on dark or `--accent-soft` surfaces |
| `--current-bg` / `--current-ink` | `rgba(34, 197, 94, 0.15)` / `#86efac` | Current team status pill |
| `--alumni-bg` / `--alumni-ink` | `rgba(148, 163, 184, 0.16)` / `#cbd5e1` | Alumni status pill |
| `--medal-bg` / `--medal-border` / `--medal-ink` | `rgba(234, 179, 8, 0.14)` / `rgba(234, 179, 8, 0.45)` / `#fde047` | Gold medal accents and medalist card border |
| `--silver-bg` / `--silver-ink` | `rgba(203, 213, 225, 0.14)` / `#e2e8f0` | Silver medal badge |
| `--bronze-bg` / `--bronze-ink` | `rgba(234, 88, 12, 0.16)` / `#fdba74` | Bronze medal badge |
| `--danger` / `--danger-bg` | `#f87171` / `rgba(239, 68, 68, 0.15)` | Form validation and error states |
| `--focus-ring` | `#f26447` | `:focus-visible` outline (`2px solid`, `2px` offset) |

## Typography

Two font families separate stadium display headers from UI copy:

- **Display (`--font-display`):** `"Barlow Condensed", system-ui, sans-serif`
  loaded locally from `assets/fonts/barlow-condensed-{600,700}-{latin,latin-ext}.woff2`
  with `font-display: swap`. Used for `.hero-title` (`clamp(2.5rem, 6vw, 4rem)`,
  `line-height: 0.96`), section headings, and large numeric counters.
- **Body (`--font-sans`):** `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
  at `16px` base size and `1.5` line height.
- **Numeric alignment:** Counts, years, and race timings use `tabular-nums`.

## Layout and grid rules

Pages use a centered `--container-max: 1180px` shell with `overflow-x: clip` on
`html, body` and `scroll-padding-top: calc(var(--nav-height) + 16px)`.

- **Sticky navigation (`.site-nav`):** `--nav-height: 64px` with `--nav-bg`
  and `backdrop-filter: blur(8px)`. Wraps cleanly on narrow mobile screens.
- **Landing hero (`.hero`):** Single-column on mobile; `1.05fr / 0.95fr`
  asymmetric split at `min-width: 900px`.
- **Filter bar (`.filter-bar`):** `position: static` on mobile so it never
  slides under the wrapped nav bar, then `position: sticky; top: var(--nav-height)`
  at `min-width: 768px`.
- **Roster grid (`.directory-grid`, `.loading-state`):** `minmax(0, 1fr)` single
  column on mobile, `2` columns at `640px`, and `3` columns at `1024px`.
- **Medals grid (`.medals-grid`):** `1` column on mobile, `2` columns at `900px`.

## Component styles

Core UI elements share consistent geometry (`--radius-sm: 6px`, `--radius-md: 10px`,
`--radius-lg: 14px`, `--radius-pill: 999px`):

- **Buttons and tap targets (`.btn`):** Minimum `44px` height on all buttons,
  chips, tabs, and action links. Primary CTAs use `--accent` with `--accent-ink`
  (`#0b0d10`).
- **Athlete cards (`.athlete-card`):** Centered vertical `.card-header` with a
  `128×128` circular `.avatar-wrap` (`border-radius: 50%`), status pill,
  discipline badges, events, PB, location, mentoring tags, and WhatsApp / Call /
  LinkedIn action row. Medalist cards add `--medal-border`.
- **Medal cards (`.medal-card`):** Podium photo or `<video>` player paired with
  meet metadata and relay leg breakdown.
- **Modals (`dialog.profile-modal`, `.photo-lightbox`):** Native `<dialog>` with
  transparent outer shell (`border: 0; padding: 0`) and `.modal-surface`
  handling background, border, and `20px` padding.

## Do's and don'ts

Follow these rules when extending `styles.css`, `index.html`, or `medals.html`:

- **Do** use `:root` CSS custom properties for every color, font, and radius.
- **Do** keep `minmax(0, 1fr)` on grid tracks and `min-width: 0` on flex children.
- **Do** keep all interactive targets at least `44px` tall and respect
  `prefers-reduced-motion: reduce`.
- **Do not** add `transition: all`, background gradients, eyebrow/kicker labels
  above headings, or one-sided left border bars on rounded boxes.
- **Do not** nest bordered cards inside other bordered cards.
- **Do not** use raw `--accent` (`#f05d40`) as small text on dark surfaces; use
  `--accent-text` (`#ff9680`) instead to preserve contrast.
