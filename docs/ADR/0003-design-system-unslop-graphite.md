# ADR-0003: Design System — `heydamir/unslop` Matte Engineering Principles & Section 20 Palette

- **Status:** Accepted
- **Date:** 2027-01-01
- **Context:** NetPilot `v1.5.0` exhibits classic AI-generated UI tells: breathing purple/indigo/cyan/emerald radial gradient orbs (`AppBackground.tsx`), blueprint dot-matrix wallpaper, glowing neon needles and text shadows, glassmorphic bars, `fontWeight: "900"` uppercase shouty micro-labels down to `7px`, and nested rounded-3xl box soup. `docs/upgrade.md` Section 20 specifies a dark-first engineering palette (`#0B0F14` / `#121923` / `#192331` / `#4DA3FF` / `#22C55E` / `#F59E0B` / `#EF4444`) and 14 named reusable components.
- **Decision:**
  1. Adopt `docs/upgrade.md` Section 20's exact dark palette as the default theme, paired with a high-contrast outdoor **Light** theme (`#F5F7FA` canvas) and optional **AMOLED Black** (`#000000` canvas).
  2. Enforce [`heydamir/unslop`](https://github.com/heydamir/unslop) anti-slop rules: zero ambient gradient blobs, zero dot-matrix wallpapers, zero idle animated backgrounds, zero neon glows/text-shadows, opaque matte surfaces with `1dp` hairline borders, single primary accent (`#4DA3FF`), neutral dashed secondary chart series (`#94A3B8`) instead of pink/magenta, strict 4dp spacing grid, `11sp` typography floor, and sentence-case copy.
  3. Pair **`IBM Plex Sans`** (UI) with **`JetBrains Mono`** (`tabular-nums` for telemetry, IPs, Cell IDs, hashes, timestamps, ADB commands).
  4. Implement all 14 named reusable components in `src/design-system/` and require every diagnostic metric to present **value, unit, source, timestamp, and availability**.
- **Consequences:**
  - *Positive:* Calm instrument readability in both dark rooms and outdoor sunlight, lower GPU/battery cost (idle wallpaper loops eliminated), WCAG AA contrast floor, colorblind-friendlier charts.
  - *Negative:* Bundling font files adds modest APK size (~300–600 KB subsetted/trimmed weights); compensated by APK ABI splits and R8 shrinking.
