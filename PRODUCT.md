# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML/CSS/JS (zero build tools, zero bundlers, zero external runtime CDN dependencies), hosted on GitHub Pages (`https://iitgn-athletics.github.io/iitgn-athletics-directory/`) with Google Sheets + Google Apps Script + GitHub Actions sync.

## Users

- **Primary users:** Current IIT Gandhinagar Athletics team members, alumni athletes, and team captains opening the link from the team's WhatsApp group description on mobile (`360px–430px` in-app browser) as well as desktop.
- **Jobs:** Look up teammates and alumni by face, events, graduation year, or Inter-IIT medals; contact teammates via phone/LinkedIn; add or update their own profile in seconds; celebrate Inter-IIT medalists with podium photos, race videos, and relay leg breakdowns.

## Product Purpose

A fast, direct-load team directory and Inter-IIT medal showcase for IITGN Athletics — zero login gate, live synced from Google Sheets, with automatic June graduation rollover to Alumni.

## Operating Context

- `index.html`: Landing hero + Inter-IIT 2026 4×100m Gold Relay spotlight + Team & Alumni Directory (tabs, search, graduation year & discipline filters, `128×128` face-centered portrait cards with click-to-enlarge lightbox, and `+ Add / Update Profile` modal with client-side `<canvas>` JPEG compression and partial-update preservation).
- `medals.html`: Dedicated **Inter-IIT Medal Winners** showcase page loading `medals.json` (podium photos, race performance `<video>` players, summaries, and leg-by-leg relay breakdowns).

## Capabilities and Constraints

- Zero frontend build step or external runtime CDN links.
- Search engines blocked (`robots.txt` + `noindex, nofollow`).
- Phone numbers normalized to `+91XXXXXXXXXX`, gated by `Show Phone` opt-in in Google Sheet.
- Graduation rollover runs automatically after June (July 1st onward) in both `scripts/sync_sheet.py` and `app.js`.
- Partial updates via `#profile-modal` preserve blank optional fields in `scripts/apps_script.gs` and `app.js`.

## Brand Commitments

- **Name:** IITGN Athletics Directory
- **Visual Direction:** Bold dark stadium / high-contrast track aesthetic across all pages (`index.html` and `medals.html`).
- **Flagship Proof Asset:** Inter-IIT 2026 Men's 4×100m Relay Gold Medal (`43.55s`, Lane 4 white jersey, `assets/medals/inter-iit-2026-4x100m.mp4`).
