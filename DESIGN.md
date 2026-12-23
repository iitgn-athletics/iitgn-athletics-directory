---
name: IITGN Athletics Directory
description: Floodlit dark stadium track roster and Inter-IIT podium archive.
colors:
  bg-obsidian: "#0b0d10"
  surface-asphalt: "#13171d"
  surface-elevated: "#1b212a"
  surface-muted: "#181d25"
  ink-chalk: "#f5f4f0"
  ink-muted: "#b0b5c0"
  ink-subtle: "#8b92a0"
  border-hairline: "rgba(245, 244, 240, 0.11)"
  border-strong: "rgba(245, 244, 240, 0.22)"
  accent-cinder: "#f05d40"
  accent-hover: "#ff7154"
  accent-soft: "rgba(232, 82, 52, 0.16)"
  accent-ink: "#0b0d10"
  accent-text: "#ff9680"
  medal-bg: "rgba(234, 179, 8, 0.14)"
  medal-border: "rgba(234, 179, 8, 0.45)"
  medal-gold: "#fde047"
typography:
  display:
    fontFamily: "Barlow Condensed, system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 6vw, 4rem)"
    fontWeight: 700
    lineHeight: 0.96
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Barlow Condensed, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.1
  body:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Roboto, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Roboto, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
rounded:
  sm: "6px"
  md: "10px"
  lg: "14px"
  pill: "999px"
spacing:
  xs: "6px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.accent-cinder}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
    textColor: "{colors.accent-ink}"
  button-secondary:
    backgroundColor: "{colors.surface-elevated}"
    textColor: "{colors.ink-chalk}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  athlete-card:
    backgroundColor: "{colors.surface-asphalt}"
    textColor: "{colors.ink-chalk}"
    rounded: "{rounded.lg}"
    padding: "16px"
---

# Design System: IITGN Athletics Directory

<!-- impeccable:design-map -->
Name: IITGN Athletics Directory
Colors: primary: accent-cinder #f05d40; neutral: bg-obsidian #0b0d10; accent: medal-gold #fde047; neutral: surface-asphalt #13171d; neutral: surface-elevated #1b212a; neutral: ink-chalk #f5f4f0
Fonts: Barlow Condensed (display, headline); system-ui (body, label)
Spacing: xs 6px, sm 8px, md 12px, lg 16px, xl 24px
Radius: sm 6px, md 10px, lg 14px, pill 999px
North Star: "Floodlit Night Track"** — Obsidian asphalt surfaces, chalk-white type, and cinder-terracotta CTAs in `styles.css`.
Don't:
- Don't use `transition: all`, background gradients, eyebrows, nested cards, or `#f05d40` small text on dark backgrounds.
Do:
- Do use `:root` tokens, `minmax(0, 1fr)`, `>= 44px` tap targets, and `>= 16px` inputs.
Map: styles.css
Map: assets/fonts/barlow-condensed-600-latin.woff2
Map: assets/fonts/barlow-condensed-700-latin.woff2
Full: .impeccable/design-full.md (read a section when you need its detail)
