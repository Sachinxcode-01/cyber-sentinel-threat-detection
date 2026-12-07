# Design Reference Analysis

- **Reference Shot:** [Cyber Defense Dashboard Design — Juice Lab](https://dribbble.com/shots/27622883-Cyber-Defense-Dashboard-Design)
- **Inspected Source Files:** Local high-resolution reference images (`4800×3600` outer presentation frame; inner dashboard frame `4320×2787`, corresponding to a `1440×929` `3×` desktop viewport).

## Pixel & Structural Observations (`1440×929` Normalized)

1. **Overall Composition:**
   - Compact vertical icon rail on the far left (`~68px` width) with brand mark at top, primary navigation stack, and two bottom utility icons.
   - Single-row top header (`~60px` height) containing 4 dark pill dropdown filters on the left and search, notification bell, and profile badge on the right.
   - Asymmetric 2-column workspace (`~78%` left/center operations stage + `~22%` / `306px` right analytics rail).
2. **Surface & Color Identity:**
   - Deep near-black background (`#020607` / `#020305`) with subtle petroleum-teal vignette behind the globe.
   - Sidebar (`#05090A`) with active pill (`#132728`, border `#1E3B3E`, turquoise icon `#2FE3DA`).
   - Cards (`#0B1113`–`#0E1719`) with `1px` dark teal-slate borders (`#1C292B`) and restrained `10px` corner radius.
3. **Hero Globe Stage:**
   - Floating page title and subtitle directly over the upper-left canvas (no hero banner card).
   - Centered 3D dark dotted-continent globe with turquoise Fresnel rim, faint polyhedral orbital lattice, curved geodesic arcs, and moving data particles.
   - Floating `Scam Detection Activity` card anchored bottom-left of the globe stage alongside the elevated `Suspicious Text or URL Scanner` command input bar.
4. **Right Rail Stack:**
   - Top: `Latest Risk Assessment` radial/concentric radar card.
   - Middle: `Threat Detection Trend` vertical bar histogram.
   - Bottom: `Scam Detection Engine` 2×2 classification grid + `Analysis Coverage` horizontal hatched progress bars.

## Component Mapping

| Reference Component | CyberSentinel Component |
|---|---|
| Security Operations Center | Cyber Security Operations Center |
| Threat Activity Timeline | Scam Detection Activity |
| Global Threat Globe | Cyber Threat Visualization |
| Global Threat Radar | Latest Risk Assessment (6-axis Radar) |
| Attack Volume Trend | Threat Detection Trend |
| Load Sequence | Detection Sequence |
| AI Threat Detection | Scam Detection Engine |
| Security Score | Latest Scan Risk Score |
| Threats Blocked | High-Risk Scans Detected |
| Protected Devices | Completed Scans |
| Active Incidents | Critical Risk Assessments |
| AI Confidence | Analysis Coverage |
| Ask Threat Intelligence | Suspicious Text or URL Scanner |
| Threat Analyst | Cybersecurity Assistant |

## Reference Limitations & Honest Adaptations

- The reference screenshot depicts static enterprise SOC mock numbers (`983,421 Events`, `161.35 Alerts`). CyberSentinel explicitly marks demonstration values as **Sample Data** / **Illustrative** and includes a one-click toggle to a zeroed **Empty State** so simulated numbers are never presented as live verified attacks.
- The reference `Global Threat Radar` semicircular gauge was adapted into a 6-axis concentric risk radar (`Phishing`, `URL Deception`, `Authority`, `Coercion`, `Malicious App`, `Social Eng.`) while preserving the outer perimeter ticks, concentric rings, sweep animation, and central score readout.
