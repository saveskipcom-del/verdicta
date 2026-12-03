---
name: "Verdicta — Independent Web & Product Review Index"
description: "A crisp, editorial-grade design system for Verdicta, an SEO-first, responsive reviews platform combining expert lab verdicts with verified community ratings."
---

## Overview

Verdicta is an independent review index for web applications, SaaS tools, AI platforms, websites, and digital products. The design system balances editorial authority with high-scannability comparison data—built for power users, indie founders, and everyday web researchers who want fast, trustworthy verdicts without marketing fluff.

The visual direction is **Crisp Hairline Editorial**: a bright, high-contrast light-mode canvas (`#FAF8FF`) with crisp `1px` structural borders, deep cobalt primary actions (`#0037B0` / `#1D4ED8`), emerald verification accents (`#006C4A`), and tabular monospaced scorecards.

## Colors

The palette pairs a deep **Cobalt** primary for navigation, primary CTAs, and editorial authority with an **Emerald** secondary for verified user scores, passing benchmarks, and positive verdict indicators. Neutral slate-tinted surfaces keep long-form review reading comfortable and scannable.

- **Primary (Cobalt):** Drives primary buttons, active filters, and editorial score rings.
- **Secondary (Emerald):** Reserved for verified user badges, high-score indicators, and pros/passing specs.
- **Tertiary (Terracotta):** Used sparingly for editorial alerts, cons, or "Needs Improvement" callouts.

```yaml
colors:
  accent: "#059669"
  on-accent: "#1C1C1C"
  success: "#006C4A"
  on-success: "#FFFFFF"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  light:
    primary: "#0037B0"
    on-primary: "#FFFFFF"
    primary-container: "#1D4ED8"
    on-primary-container: "#CAD3FF"
    secondary: "#006C4A"
    on-secondary: "#FFFFFF"
    secondary-container: "#82F5C1"
    on-secondary-container: "#00714E"
    tertiary: "#7F2500"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#A73400"
    on-tertiary-container: "#FFC9B7"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FAF8FF"
    on-background: "#1A1B23"
    surface: "#FAF8FF"
    surface-dim: "#D9D9E5"
    surface-bright: "#FAF8FF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F3F2FE"
    surface-container: "#EDEDF9"
    surface-container-high: "#E8E7F3"
    surface-container-highest: "#E2E1ED"
    on-surface: "#1A1B23"
    surface-variant: "#E0E1F4"
    on-surface-variant: "#434655"
    outline: "#747686"
    outline-variant: "#C4C5D7"
    inverse-surface: "#2E3039"
    inverse-on-surface: "#F0F0FB"
    inverse-primary: "#B7C4FF"
  dark:
    primary: "#B7C4FF"
    on-primary: "#002682"
    primary-container: "#1D4ED8"
    on-primary-container: "#CAD3FF"
    secondary: "#68DBA9"
    on-secondary: "#003825"
    secondary-container: "#25A475"
    on-secondary-container: "#002114"
    tertiary: "#FFB59C"
    on-tertiary: "#5C1900"
    tertiary-container: "#A73400"
    on-tertiary-container: "#FFC9B7"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#11131B"
    on-background: "#E2E1ED"
    surface: "#11131B"
    surface-dim: "#11131B"
    surface-bright: "#373942"
    surface-container-lowest: "#0C0E16"
    surface-container-low: "#1A1B23"
    surface-container: "#1E1F27"
    surface-container-high: "#282932"
    surface-container-highest: "#33343D"
    on-surface: "#E2E1ED"
    surface-variant: "#434655"
    on-surface-variant: "#C4C5D7"
    outline: "#8E90A0"
    outline-variant: "#434655"
    inverse-surface: "#E2E1ED"
    inverse-on-surface: "#2E3039"
    inverse-primary: "#2151DA"
```

## Typography

A three-family system built for editorial clarity and tabular precision:
- **Space Grotesk** (`headline`, `display`): Geometric, authoritative headings with tight tracking for review titles and verdict banners.
- **Inter** (`body`, `label`): Neutral, highly legible UI and long-form review prose, comfortable at 16px across long articles.
- **IBM Plex Mono** (`mono`): Tabular figures for 10-point editorial scores, user ratings, pricing tiers, and benchmark tables.

```yaml
typography:
  display-lg:
    fontFamily: "Space Grotesk"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 54px
    letterSpacing: -1px
  display-lg-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Space Grotesk"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.75px
  headline-lg-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Space Grotesk"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.25px
  headline-sm:
    fontFamily: "Space Grotesk"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.2px
  body-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-lg:
    fontFamily: "IBM Plex Mono"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.5px
  mono-md:
    fontFamily: "IBM Plex Mono"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "IBM Plex Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
```

## Layout & Spacing

Desktop layouts use a **12-column fixed-max-width grid** (`max-w-7xl`, 1280px) with `24px` page gutters and generous `48px` section breaks. Mobile layouts (`390px`) collapse to a fluid single-column stack with `16px` horizontal padding and `32px` vertical section spacing. Semantic HTML landmarks (`<header>`, `<nav>`, `<main>`, `<article>`, `<aside>`, `<footer>`) and structured heading hierarchies (`<h1>` once per page, `<h2>` for major sections, `<h3>` for cards) ensure full SEO crawlability.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on **tonal surface contrast and crisp `1px` hairline borders** (`border-light-outline-variant`) rather than heavy drop shadows. Elevated cards sit on `surface-container-lowest` (`#FFFFFF`) over the `surface` (`#FAF8FF`) canvas. Interactive hover states subtly shift border contrast toward `outline` or `primary` rather than lifting with large blur shadows.

## Shapes

Restrained, architectural corners reinforce the precision of an independent index: `8px` for review cards and comparison panels, `6px` for buttons and form inputs, `4px` for score badges and inline tags, and `9999px` (pill) exclusively for category filter chips.

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, fast, and strictly functional. Button and filter chip state transitions complete in `120ms` (`ease-out`), while drawers and expandable scorecards animate over `220ms` (`cubic-bezier(0.2, 0, 0, 1)`). Respect `prefers-reduced-motion` and animate only `transform`, `opacity`, and `color`.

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
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Direct, empirical, independent, and plain-spoken. Avoid marketing buzzwords ("revolutionize", "game-changer", "elevate").
- **Capitalisation:** Sentence case for headings, navigation items, and buttons; Title Case only for proper product/website names.
- **Action Labels:** Use clear verb phrases ("Read full review", "Compare 3 tools", "Write a review", "Filter by category").
- **Numbers & Dates:** Always use `tabular-nums` for scores (`9.4 / 10`), user ratings (`4.8 ★`), review counts (`1,240 reviews`), and updated timestamps (`Updated Dec 2026`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Searchbar** → `@components/searchbar.html` — `searchbar-standard`, `searchbar-with-suggestions`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
