---
name: "HDB Resale Explorer"
description: "A refined, high-precision Singapore civic data tool for exploring registered HDB resale flat transactions across towns."
---

## Overview

HDB Resale Explorer is a refined Singapore civic data tool designed for homebuyers, researchers, and urban planners to inspect registered Housing & Development Board (HDB) resale transactions. The interface embodies calm authority and analytical clarity: crisp white surfaces, hairline structural borders, geometric sans-serif typography with tabular numerals, and an expansive OneMap-inspired Singapore cartography canvas. No decorative photography or visual noise competes with the data.

## Colors

The palette pairs a saturated deep civic teal primary (`#005C55`) with cobalt blue (`#1D4ED8`) and deep purple (`#661BD2`) to encode three distinct median resale price tiers across Singapore towns. Surfaces stay crisp white and cool off-white so map markers and sparklines read immediately.

- **Primary (Deep Civic Teal):** Brand mark, active filter states, sparklines, and Tier 1 (most affordable) median price markers.
- **Secondary (Cobalt Blue):** Tier 2 (mid-market) median price markers and secondary data highlights.
- **Tertiary (Purple):** Tier 3 (mature/prime) median price markers.
- **Map & Status Tokens:** Pale aqua sea (`map-sea`), mint parks (`map-park`), clean landmass (`map-land`), and civic status green (`status-green`) for live data sync indicators.

```yaml
colors:
  map-sea: "#E0F4FB"
  map-park: "#DEF7E7"
  map-land: "#FAFDFD"
  map-road: "#E0E3E3"
  status-green: "#006D30"
  status-green-surface: "#C5FFCA"
  light:
    primary: "#005C55"
    on-primary: "#FFFFFF"
    primary-container: "#0F766E"
    on-primary-container: "#A3FAEF"
    secondary: "#1D4ED8"
    on-secondary: "#FFFFFF"
    secondary-container: "#4069F2"
    on-secondary-container: "#FFFBFF"
    tertiary: "#661BD2"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#7F40EB"
    on-tertiary-container: "#F1E5FF"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F8F9FF"
    on-background: "#0B1C30"
    surface: "#FFFFFF"
    surface-dim: "#EFF4FF"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F8FAFC"
    surface-container: "#EFF4FF"
    surface-container-high: "#E5EEFF"
    surface-container-highest: "#D3E4FE"
    on-surface: "#0B1C30"
    surface-variant: "#D9E5E2"
    on-surface-variant: "#3E4947"
    outline: "#6E7977"
    outline-variant: "#D9E5E2"
    inverse-surface: "#213145"
    inverse-on-surface: "#EAF1FF"
    inverse-primary: "#80D5CB"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

Modern geometric sans-serif **Red Hat Text** leads headings and prominent median price figures for crisp geometric precision, paired with **Instrument Sans** for dense UI controls, town lists, and filter labels, and **Red Hat Mono** for tabular transaction IDs and dates. All currency and transaction figures use tabular numerals.

```yaml
typography:
  display-md:
    fontFamily: "Red Hat Text"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.5px
  display-md-mobile:
    fontFamily: "Red Hat Text"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.4px
  headline-lg:
    fontFamily: "Red Hat Text"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Red Hat Text"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Red Hat Text"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 19px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop uses an edge-to-edge split workspace below a slim top header and filter bar: a fixed `385px` left white results sidebar paired with a fluid, full-height Singapore map canvas on the right. Mobile collapses the sidebar into an interactive, draggable bottom sheet over the full-bleed map. Spacing follows a strict 4px/8px grid.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 16px
```

## Elevation & Depth

Hierarchy relies on crisp 1px hairline borders (`outline-variant`) and subtle tonal surface shifts rather than heavy drop shadows. Only floating map overlays (the price-tier legend, zoom/fit controls, and town detail popovers/sheets) carry a clean, diffused ambient shadow to separate them from the cartographic canvas.

## Shapes

UI controls use sharp, architectural radii (`4px`–`8px`) for buttons, filter pills, and cards, while map price markers use full pill geometry (`9999px`) with a crisp downward pointer so median dollar labels read at a glance over the map.

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are crisp and immediate. Hover and active states on town rows and map markers respond in `120ms`, while the mobile bottom sheet and desktop town detail drawer glide smoothly in `220ms` using a decelerating curve. Nothing loops or pulses decoratively.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Copy is concise, factual, and civic-minded. Use sentence case for headings and labels (`All towns`, `Latest 12 months`, `Registered resale transactions only`). Format Singapore dollar values with `$` and comma separators (`$618,000`) in tables/lists and compact `k` notation (`$618k`) on map pill markers.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **List** → `@components/list.html` — `list-single`, `list-two-line`, `list-leading-icon`, `list-trailing-action`, `list-interactive`, `list-interactive-2`
- **Select** → `@components/select.html` — `select-native`, `select-custom`
