# HyperFrames Composition Brief: CyberSentinel

## Objective
Create a 30-second, sleek, techy launch film for **CyberSentinel** ("Detect. Defend. Empower.") showcasing modern kinetic typography, real working-app threat analysis flow, and CyberSentinel's exact dark-obsidian & neon-turquoise Cyber Defense UI.

## Output
- Composition directory: `brag-output/composition/`
- Rendered video: `brag-output/brag.mp4`
- Format: `landscape` — `1920x1080` at `30fps`
- Duration: `30` seconds (`30.00s`, explicit extended length per user request)

## Source Material
- Project root: `.` (`cyber-sentinel`)
- Primary files read:
  - `src/styles/tokens.css`, `src/styles/typography.css`, `src/app/globals.css`
  - `src/features/landing/sections/HeroSection.tsx`, `src/features/landing/visualizations/HeroCyberGlobe.tsx`, `src/features/landing/content/features.ts`
  - `src/components/dashboard/OperationsCenterDashboard.tsx`, `src/components/scanner/ThreatScannerBar.tsx`
  - `src/components/risk/risk-gauge.tsx`, `src/components/risk/risk-radar.tsx`, `src/features/scan-report/components/highlighted-content.tsx`, `src/features/scan-report/components/url-details.tsx`
  - `src/components/branding/CyberSentinelLogo.tsx`, `public/geo/world-land-dots.json`, `README.md`
- Product name: **CyberSentinel**
- Tagline / strongest claim: **Detect. Defend. Empower.** / *"Your intelligent first line of defense against digital fraud."*
- Key UI / visual moments to recreate:
  1. Dotted-continent CyberGlobe (`assets/geo/world-land-dots.json`) inside counter-rotating orbital HUD rings.
  2. Unified Threat Scanner Bar (`ThreatScannerBar`) analyzing a fictional Digital Arrest + URL + UPI escrow lure (`URGENT TRAI & CBI Notice... Case #CBI-2026-8472... cbi.escrow-verify@ybl... https://sbi-kyc.paypa1-verify.xyz/auth/login`).
  3. Zero-fetch Defanged URL Anatomy (`hxxps://`, `sbi-kyc.`, `paypa1-verify.xyz`, `[REDACTED]`) + React-safe Highlighted Evidence.
  4. `RiskGauge` (`88 / 100 CRITICAL RISK`) + 6-Axis `RiskAssessmentRadar` + Emergency Helpline `1930` / `cybercrime.gov.in` + `Export JSON / PDF`.
  5. Six-surface Defense Matrix (`Phishing & Email`, `SMS & WhatsApp`, `Digital Arrest`, `APK Static Inspector`, `Consent-Gated Intel`, `Privacy-First`).
- Copy that must appear verbatim (grounded in source):
  - `Detect Threats.` / `Prevent Scams.` / `Stay Secure.`
  - `Detect. Defend. Empower.`
  - `Cyber Security Operations Center`
  - `Indicator-based risk assessment (not fraud probability)`
  - `Links are non-clickable and never fetched`

## Creative Direction
- Tone preset: `cinematic`
- Creative direction: Sleek, techy dark-ops cybersecurity film with modern kinetic typography (blur-in, slot-swap, monospace terminal telemetry, masked split reveals) and real working-app HUD scenes.
- Interpretation: Sharp `power4.out` / `expo.out` arrivals followed by dead-still settled holds (`>= 0.5s + 0.3s/word`) so every readout stays crisp and legible while camera/HUD transitions stay high-energy.
- Angle: Consumer-accessible, privacy-first local threat engine with full explainability—no black-box verdict, no forced uploads.
- Hook: Rotating dotted-continent CyberGlobe + kinetic `"Detect Threats. Prevent Scams. Stay Secure."` + slot-swapping threat vectors (`0.00s–4.39s`).
- Outro / punchline: Shield-node emblem + `CyberSentinel` + `Detect. Defend. Empower.` + grounded stack signature (`24.56s–30.00s`).
- Avoid:
  - Generic SaaS filler ("streamline your workflow", invented percentages/metrics)
  - Floating/bouncing UI loops on settled titles
  - Waveform/equalizer bars
  - Real personal data, real credentials, or clickable live malicious links (all sample data uses `.example` or existing fictional test preset `paypa1-verify.xyz` / `cbi.escrow-verify@ybl` defanged as text)

## Visual Identity (LOOK Specification)
- Background: `#020607` (deep `#020305`, card `#0b1214`, surface `#0b1113`, elevated `#10191b`, hairline border `#1c292b`)
- Text: `#fbfbfb` (primary), `#9a9e9f` (secondary), `#8a9496` (muted)
- Accent: `#19c0ba` (primary), `#37e5db` (bright turquoise), `#123946` (petroleum dark)
- Risk semantics: `#eab308` (caution), `#f97316` (high), `#ef4444` (critical)
- Display font: `Geist` (`assets/fonts/Geist-Regular.woff2`, `Geist-Medium.woff2`, `Geist-SemiBold.woff2`, `Geist-Bold.woff2`)
- Body / Mono font: `Geist` + `Geist Mono` (`assets/fonts/GeistMono-Regular.woff2`, `GeistMono-Medium.woff2`, `GeistMono-Bold.woff2`)
- Visual references from the project: `assets/brand/logo-mark.svg`, `assets/geo/world-land-dots.json`, `src/styles/tokens.css`, `src/components/dashboard/OperationsCenterDashboard.tsx`.

## Storyboard
Use `brag-output/brag-plan.md` as the creative contract:
1. `scene-1-hook` (`0.00s`, `4.39s`) — CyberGlobe HUD + kinetic `"Detect Threats. Prevent Scams. Stay Secure."` + slot-swap threat categories.
2. `scene-2-scanner` (`4.39s`, `4.35s`) — Operations Center Unified Threat Scanner bar receiving fictional scam lure, cursor click (`7.09s`), pipeline stage sweep into `8.74s` strong cue.
3. `scene-3-evidence` (`8.74s`, `4.37s`) — Zero-fetch Defanged URL Anatomy (`hxxps://`, subdomain vs registrable domain, `[REDACTED]` query) + Highlighted Evidence spans.
4. `scene-4-verdict` (`13.11s`, `5.45s`) — `RiskGauge` (`88 / 100 CRITICAL RISK`) + 6-Axis `RiskAssessmentRadar` locking on `17.47s` + Helpline `1930` / `Export JSON / PDF`.
5. `scene-5-matrix` (`18.56s`, `6.00s`) — 6-card Defense Matrix (`Phishing & Email`, `SMS & WhatsApp`, `Digital Arrest`, `APK Static Inspector`, `Consent-Gated Intel`, `Privacy-First`).
6. `scene-6-outro` (`24.56s`, `5.44s`) — CyberGlobe convergence + Shield-Node mark + `CyberSentinel` + `Detect. Defend. Empower.` locked at `27.30s` and held through `30.00s`.

## Audio
- Audio role: Driving modern electronic beat (`happy-beats-business-moves-vol-12-by-ende-dot-app.mp3`, 109.96 BPM).
- Music: `assets/music/happy-beats-business-moves-vol-12-by-ende-dot-app.mp3` (`data-volume="0.78"`, `data-fade-in="0.35"`, `data-fade-out="1.4"`).
- Music cue guidance: `happy-beats-business-moves-vol-12-by-ende-dot-app.music-cues.json` — strong cues at `8.74s`, `13.11s`, `17.47s`, `18.56s`, `22.93s`, `24.56s`, `27.30s`.
- Audio-reactive treatment: Subtle; `assets/music/audio-data.json` (3520 frames, 30fps, 8 bands) modulates globe halo brightness, HUD border glow, and Defense Matrix active borders at build time via sampled frame values.
- Audio-coupled moments:
  - Scene 1 slot-swap ticks (`1.64s`, `2.73s`)
  - Scene 2 simulated typing (`5.34s`–`6.56s`), button click (`7.09s`), scan launch (`8.74s`)
  - Scene 3 glitch accent (`9.83s`), evidence lock (`10.93s`)
  - Scene 4 verdict impact (`13.11s`), `88/100` bell lock (`17.47s`)
  - Scene 5 matrix beat-grid switches (`19.10s`, `20.19s`, `21.28s`, `22.37s`)
  - Scene 6 logo chime (`27.30s`)
- Audio files: Placed in `brag-output/composition/assets/music/` and `brag-output/composition/assets/sfx/`.

## HyperFrames Instructions
Follow `hyperframes` (`format.md`, `motion.md`, `look.md`), `hyperframes-cli`, `hyperframes-registry`, and `media-use`:
- Every timed element has `class="clip"`, `data-start`, `data-duration`, unique `id`, and matching `data-composition-id`.
- Sub-compositions wrap everything inside `<template>`, size `#root` with `position: absolute; inset: 0;`, use `gsap.fromTo` (never `.from()`), register `window.__timelines["<id>"] = tl` synchronously at the end of the script, never use `Date.now()`, `requestAnimationFrame()`, unseeded `Math.random()`, or `repeat: -1`.
- Embed `world-land-dots.json` and `audio-data.json` inline or as JS data modules (`assets/data.js`) so there are zero runtime network fetches!
- Run `hyperframes check --json` and fix every error (including WCAG contrast & layout overlap checks), inspect `snapshot` PNGs visually, and preview/render cleanly.
