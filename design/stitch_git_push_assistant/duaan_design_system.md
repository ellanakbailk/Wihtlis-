---
name: "Duaan"
description: "A warm, sunlit scrapbook and shared wishlist design system for two, pairing editorial serif warmth with crisp grotesque controls on tactile off-white paper."
---

## Overview

Duaan is a shared wishlist and bucket-list lifestyle app designed for two—couples or best friends—turning saved TikToks, Instagram Reels, and map pins into real-world coffee dates, road trips, and thoughtful surprises. The visual language blends a warm digital scrapbook feel with effortless mobile utility: sun-washed off-white paper surfaces softened by delicate pastel aurora washes, deep espresso ink for crisp legibility, and tactile rounded paper cards with subtle dashed stitching and instant-print snapshot framing on featured moments.

## Colors

The palette is anchored on warm off-white paper (`#FEFCFB`) and deep espresso-charcoal ink (`#393834`), paired with a rich terracotta primary (`#A4483B`) for primary actions, sunlit peach (`#FFDBCE`) for warm secondary highlights, and sage leaf (`#3D6F4D`) for shared savings and fulfilled milestones. Soft blush and peach aurora tints (`#FADCD5`, `#FDE8D7`) wash gently behind hero moments and progress banners. Functional status colors (`success`, `warning`, `error`) are kept strictly separate for state feedback.

```yaml
colors:
  aurora-blush: "#FADCD5"
  aurora-peach: "#FDE8D7"
  success: "#2E7D4F"
  on-success: "#FFFFFF"
  warning: "#B86E14"
  on-warning: "#171717"
  light:
    primary: "#A4483B"
    on-primary: "#FFFFFF"
    primary-container: "#FFAC9F"
    on-primary-container: "#6F2118"
    secondary: "#955238"
    on-secondary: "#FFFFFF"
    secondary-container: "#FFDBCE"
    on-secondary-container: "#7F4028"
    tertiary: "#3D6F4D"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#BEF5CA"
    on-tertiary-container: "#2D5F3E"
    error: "#B3374E"
    on-error: "#FFFFFF"
    error-container: "#F76A80"
    on-error-container: "#68001F"
    background: "#FEFCFB"
    on-background: "#393834"
    surface: "#FEFCFB"
    surface-dim: "#E5E2DB"
    surface-bright: "#FEFCFB"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#FDF9F5"
    surface-container: "#F7F3EE"
    surface-container-high: "#F1EDE8"
    surface-container-highest: "#EBE8E2"
    on-surface: "#393834"
    surface-variant: "#EBE8E2"
    on-surface-variant: "#666460"
    outline: "#82807B"
    outline-variant: "#BCB9B3"
    inverse-surface: "#0E0E0D"
    inverse-on-surface: "#9F9C9A"
    inverse-primary: "#FF8E7E"
  dark:
    primary: "#F79F92"
    on-primary: "#5C221A"
    primary-container: "#73342B"
    on-primary-container: "#FFC2B8"
    secondary: "#FFB59A"
    on-secondary: "#693018"
    secondary-container: "#471602"
    on-secondary-container: "#E09072"
    tertiary: "#DDFFE2"
    on-tertiary: "#366746"
    tertiary-container: "#BEF5CA"
    on-tertiary-container: "#2D5F3E"
    error: "#FD6F85"
    on-error: "#490013"
    error-container: "#8A1632"
    on-error-container: "#FF97A3"
    background: "#0E0E0D"
    on-background: "#E8E5DD"
    surface: "#0E0E0D"
    surface-dim: "#0E0E0D"
    surface-bright: "#2D2C28"
    surface-container-lowest: "#000000"
    surface-container-low: "#141311"
    surface-container: "#1A1A17"
    surface-container-high: "#20201D"
    surface-container-highest: "#262622"
    on-surface: "#E8E5DD"
    surface-variant: "#262622"
    on-surface-variant: "#ADABA4"
    outline: "#77756F"
    outline-variant: "#494842"
    inverse-surface: "#FDF9F6"
    inverse-on-surface: "#565553"
    inverse-primary: "#914B41"
```

## Typography

Duaan pairs **Crimson Pro** for warm, bookish editorial display titles and section headings (inspired by Claude's literary serif voice) with **PT Sans** for crisp humanist body copy, category pills, and tabular price figures. Keep long button labels in sentence case so pills stay compact; reserve uppercase tracking for short 1–2 word category tags and metadata badges.

```yaml
typography:
  display-lg:
    fontFamily: "Crimson Pro"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Crimson Pro"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.4px
  headline-lg:
    fontFamily: "Crimson Pro"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Crimson Pro"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.15px
  title-lg:
    fontFamily: "PT Sans"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "PT Sans"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "PT Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "PT Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0.1px
  body-sm:
    fontFamily: "PT Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.2px
  label-lg:
    fontFamily: "PT Sans"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 18px
    letterSpacing: 0.2px
  label-md:
    fontFamily: "PT Sans"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 16px
    letterSpacing: 0.4px
  label-sm:
    fontFamily: "PT Sans"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 14px
    letterSpacing: 0.6px
```

## Layout & Spacing

Designed mobile-first at 390px width with a 16px outer page margin and a 12px–16px gutter rhythm on a strict 4px base grid. Primary discovery feeds use a 2-column Pinterest-style masonry layout with airy vertical breathing room (`12px`–`16px` gaps) so photography leads. Detail, Patungan, and Profile views use single-column stacked paper cards with generous `16px`–`20px` internal padding.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 20px
  section: 24px
  page-margin: 16px
```

## Elevation & Depth

Hierarchy relies on warm tonal paper layering (`surface` -> `surface-container-low` -> `surface-container`) paired with delicate dashed-border rounded paper cards (`border-dashed border-outline-variant`) for scrapbook warmth. Featured instant-print photo cards may use a subtle 1–2 degree tilt and soft warm ambient shadow (`0 8px 20px rgba(57, 56, 52, 0.08)`), while floating capsule navigation bars and the primary `+` FAB sit cleanly above scrolling content with soft warm elevation.

## Shapes

Cards and containers use generous, friendly rounded corners (`16px`–`24px`) while chips, avatar rings, status tags, and floating action pills use full `9999px` capsule geometry. Nested thumbnails step down in radius (`12px` inside `16px`–`20px` padded cards) so corners feel concentric.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel tactile and immediate: chip selections, heart toggles, and switch transitions snap within `120ms`, while bottom-sheet extractions and progress ring fills ease smoothly over `240ms`. Only `transform`, `opacity`, and `color` animate.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Warm, playful, and conversational—blending natural Indonesian lifestyle phrases ("Belum Dibeli", "Patungan 60%", "Buka di Google Maps", "+ Catat Tabungan") with crisp English UI labels ("Surprise Mode", "Auto-Extracted", "Invite / QR Pair") that match how young Indonesian urbanites talk. Prices always use `Rp` with dot thousand-separators and `tabular-nums` (e.g. `Rp 185.000`, `Rp 3.600.000`). Action buttons name the exact outcome ("Simpan ke Wishlist", "Buka di Google Maps", "+ Catat Tabungan").

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Avatar** → `@components/avatar.html` — `avatar-image`, `avatar-editable`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Toggle** → `@components/toggle.html` — `toggle-standard`, `toggle-label`, `toggle-description`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
