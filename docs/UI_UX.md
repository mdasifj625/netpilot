# NetPilot UI/UX & Design System Specification

Grounded in [`heydamir/unslop`](https://github.com/heydamir/unslop) and `docs/upgrade.md` Section 20. See [ADR-0003](ADR/0003-design-system-unslop-graphite.md).

---

## 1. Creative Direction (5-Line Brief)

1. **Concept:** *NetPilot reads like a calibrated bench RF/network analyzer (Rohde & Schwarz / Tektronix) — never a gamer dashboard or marketing landing page.*
2. **Mood:** Dark-first matte slate-ink (`#0B0F14`) + crisp sunlit Light mode (`#F5F7FA`) + optional AMOLED pure black (`#000000`). Zero decorative gradients on chrome.
3. **Focal Moment:** Visual richness belongs strictly to **measured data visualizations** (RF graphs, Wi-Fi bell spectra, speed curves, battery sessions, sensor waveforms).
4. **Grammar:** Hairline `1dp` dividers, aligned key-value tables, `tabular-nums` monospace values, generous outer breathing room, tight inner proximity.
5. **Honesty Contract:** Every diagnostic metric surfaces **`value` · `unit` · `source` · `timestamp` · `availability`**.

---

## 2. Explicit Anti-Slop Ban List

- NO breathing background gradient orbs or radial light blobs.
- NO blueprint dot-matrix or crosshair wallpaper behind cards or text.
- NO purple/indigo/pink rainbow chrome.
- NO neon glow halos or `textShadowRadius` blur on digits/needles.
- NO glassmorphism headers or translucent bars.
- NO nested rounded-3xl card-inside-card-inside-pill soup (max 1 container depth).
- NO `fontWeight: "900"` uppercase tracked labels or unreadable `<11sp` text.
- NO emojis (`★`) or raw arrows substituting for proper icons.
- NO buzzword copy (`"Cyber Telemetry"`, `"Motorsport Cockpit"`, `"Sprint Zone"`).

---

## 3. Color Tokens

| Token | Dark (Default) | AMOLED | Light (Outdoor) | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `bg.canvas` | `#0B0F14` | `#000000` | `#F5F7FA` | Matte screen background |
| `bg.surface` | `#121923` | `#0B0F14` | `#FFFFFF` | Cards, sections, top/bottom bars |
| `bg.elevated` | `#192331` | `#131A24` | `#EAEFF5` | Active segment, input wells, pressed state |
| `border.hairline` | `#243041` | `#1C2532` | `#D7DEE8` | Default `1dp` structural dividers |
| `border.strong` | `#344256` | `#2A3648` | `#BAC5D5` | Focused inputs, outlined buttons |
| `text.primary` | `#F1F5F9` | `#F1F5F9` | `#0F172A` | Headings & live values |
| `text.secondary` | `#94A3B8` | `#94A3B8` | `#475569` | Labels & descriptions |
| `text.muted` | `#748399` | `#748399` | `#5E6B7E` | Units, sources, timestamps (`≥4.5:1` target) |
| `accent.primary` | `#4DA3FF` | `#4DA3FF` | `#1A6BD4` | Active tab, CTAs, focus ring, primary chart series |
| `accent.soft` | `#4DA3FF1F` | `#4DA3FF1F` | `#1A6BD414` | Subtle selection tint |
| `status.success` | `#22C55E` | `#22C55E` | `#15803D` | Good RF, online, validated, Grade A–B, WPA3 |
| `status.warning` | `#F59E0B` | `#F59E0B` | `#B45309` | Fair RF, stale, throttled, metered |
| `status.danger` | `#EF4444` | `#EF4444` | `#B91C1C` | Poor RF, offline, weak security, loss, error |
| `chart.secondary` | `#94A3B8` | `#94A3B8` | `#64748B` | Upload / secondary dashed series |

---

## 4. Typography, Spacing, Radii & Motion

- **Fonts:** `IBM Plex Sans` (UI copy & headings) + `JetBrains Mono` (`tabular-nums` for telemetry, IPs, Cell IDs, MACs, hashes, JSON/JWT, timestamps, ADB commands). Fallback cleanly to system sans/mono if font loading is still initializing.
- **Type Scale (hard floor `11sp`):**
  - `metricHero`: `36 / 40`, SemiBold `600`, Mono, tracking `-0.8`
  - `screenTitle`: `20 / 26`, SemiBold `600`, Sans, tracking `-0.3`
  - `metricCard`: `20 / 24`, SemiBold `600`, Mono, tracking `-0.3`
  - `sectionTitle`: `14 / 20`, SemiBold `600`, Sans
  - `body`: `14 / 20`, Regular `400`, Sans
  - `label`: `12 / 16`, Medium `500`, Sans
  - `caption`: `11 / 14`, Regular/Medium, Mono or Sans
- **Spacing (4dp grid):** `4, 8, 12, 16, 20, 24, 32`. Screen gutter `16dp`; card padding `16dp`; section gap `20dp`; inner row gap `10–12dp`.
- **Radii:** `4` bar caps, `8` inputs/chips/badges, `12` cards/tables, `16` sheets/modals.
- **Elevation:** Flat matte borders (`borderWidth: 1`) instead of heavy shadows.
- **Motion:** Zero idle animations. `150–200ms` transitions/press states; springs only on active gauges; honor *Reduce Motion*.

---

## 5. Required 14 Reusable Components (`src/design-system/`)

1. `MetricCard` — value, unit, label, source, timestamp, availability, optional status tone.
2. `SignalGauge` — flat calibrated radial arc with hairline ticks and crisp tabular readout (zero neon glow).
3. `SignalGraph` — SVG hairline-axis time-series line graph with real min/max ticks, units, and optional dashed secondary series.
4. `StatusBadge` — subtle bordered status tag pairing icon/dot + text (never color-only).
5. `NetworkTechnologyBadge` — compact mono pill for `5G SA`, `5G NSA`, `LTE`, `Wi-Fi 6`, `Wi-Fi 7`, `Ethernet`, `VPN`.
6. `DeviceInfoCard` — grouped key-value instrument card with source/timestamp footer.
7. `PermissionCard` — calm warning card stating exact permission, rationale, and `Grant` / `Open Settings` actions.
8. `EmptyState` — muted `24dp` icon + concise explanation + single optional primary CTA.
9. `ErrorState` — sanitized inline danger banner + optional expandable technical detail + `Retry`.
10. `LoadingState` — static matte skeleton placeholder matching content row geometry.
11. `DataTable` — horizontally safe, hairline-ruled tabular data view with monospace numeric columns.
12. `SectionHeader` — sentence-case title + optional count/meta + trailing action.
13. `HistoryChart` — hairline-axis bar/line comparison chart for historical series.
14. `SettingsShortcutCard` — action row with live availability status (`Available` / `Unavailable`), capability tier, and chevron.

Supporting helpers: `ScreenShell` (safe area + max-width `720dp` tablet clamp + matte canvas), `SegmentedControl`, `CodeBlock` (copyable monospace), `KeyValueRow`.

---

## 6. Accessibility & Responsive Standards

- Minimum **`48×48dp`** touch targets on every interactive element.
- **Never color-only** status indicators (always include text label or icon).
- TalkBack `accessibilityRole`, `accessibilityLabel`, `accessibilityState`, and concise `accessibilityValue`.
- `allowFontScaling={true}` with flexible heights so large fonts never clip.
- Single-column readable width clamped to `720dp` on tablets/foldables/landscape.
