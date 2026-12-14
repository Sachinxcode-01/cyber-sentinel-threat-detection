# CyberSentinel Design System

Centralized design tokens live in `src/styles/tokens.css`, `src/styles/typography.css`, and `src/styles/animations.css`.

## Color Tokens

| Token | Value | Purpose |
|---|---|---|
| `--background` | `#020607` | Primary application canvas |
| `--sidebar` | `#05090A` | Left icon rail background |
| `--surface` | `#0B1113` | Standard dashboard card background |
| `--surface-elevated` | `#10191B` | Elevated hover / popover surface |
| `--surface-active-nav` | `#132728` | Active sidebar navigation pill |
| `--primary` | `#19C0BA` | Primary turquoise accent |
| `--primary-bright` | `#37E5DB` | Active icon, radar vertex, and peak highlight |
| `--primary-dark` | `#123946` | Atmospheric glow & subtle tint |
| `--border` | `#1C292B` | Hairline card and control borders |
| `--text-primary` | `#FBFBFB` | Headings and primary metric values |
| `--text-secondary` | `#9A9E9F` | Subtitles and card labels |
| `--text-muted` | `#5F6263` | Muted placeholders and axis ticks |
| `--risk-low` | `#19C0BA` | Low risk / healthy indicator |
| `--risk-caution` | `#EAB308` | Caution / medium attention |
| `--risk-high` | `#F97316` | High risk warning |
| `--risk-critical` | `#EF4444` | Critical risk alert |

## Typography

- **Interface Font:** `Geist` (`--font-geist-sans`)
- **Technical / Numeric Font:** `Geist Mono` (`--font-geist-mono`) with `tabular-nums`
- **Page Title:** `clamp(1.375rem, 1.8vw, 1.75rem)`, weight `500`, tracking `-0.022em`
- **Card Titles:** `0.78rem` (`12.5px`), weight `500`
- **Metric Values:** `1.5rem` (`24px`), weight `500`, `tabular-nums`

## Layout & Spacing

- **Sidebar Width:** `68px` (`--sidebar-width`)
- **Header Height:** `60px` (`--header-height`)
- **Right Rail Width:** `288px` (`lg`) / `306px` (`xl`)
- **Grid Gap:** `12px`
- **Card Radius:** `10px` (`--radius-lg`), Scanner bar `12px` (`--radius-xl`), Controls `8px` (`--radius-md`)

## Motion & Accessibility

- Animations are limited to slow globe rotation, geodesic particle travel, subtle radar sweep, and crisp 150ms hover/focus transitions.
- `@media (prefers-reduced-motion: reduce)` disables continuous animations and reduces transition durations.
- Three.js rendering pauses automatically when `document.hidden` is `true`.
- Every icon-only navigation link and action button provides an explicit `aria-label` and visible focus ring (`#19C0BA`).


## Phase 09.1 Semantic Tokens & Shared Primitives

- **Added Semantic Tokens (`src/styles/tokens.css`, `src/styles/typography.css`)**: `--surface-interactive`, `--focus-ring`, `--status-*` risk/caution/success badges, `--text-xs`..`--text-xl`, and `.cs-section-eyebrow-text`.
- **Added Reusable Primitives (`src/components/ui/`)**: `PageHeader` (`page-header.tsx`), `EmptyState` / `ErrorState` / `LoadingSkeleton` (`empty-state.tsx`), and `CommandPalette` (`command-palette.tsx`).
