# CyberSentinel Risk Scoring Methodology (Phase 04)

- **Engine Version:** `4.0.0-phase04`
- **Rules Version:** `2026.12.0-phase04`

## Risk Classification Thresholds

| Score Range | Level (`RiskLevel`) | Display Label | Meaning |
|---|---|---|---|
| `0–19` | `low` | Low detected risk | Few or no indicators matched (never proof of safety) |
| `20–39` | `caution` | Caution | Mild warning signals; verify independently |
| `40–59` | `suspicious` | Suspicious | Multiple deceptive indicators present |
| `60–79` | `high` | High risk | Strong combination of scam, impersonation, or verified listing signals |
| `80–100` | `critical` | Critical risk | Severe multi-signal coercion, sideloading, or corroborated threat-list match |

## Explainable Hybrid Scoring (`src/core/scoring/scoring-engine.ts`, `reputation-scoring.ts`)

1. **Local Signal Groups & Caps:** Centralized in `src/core/scoring/risk-weights.ts`. Each group caps repeated indicators to prevent score inflation.
2. **External Threat Intelligence (`external-threat-intelligence`, weight `45`, cap `45`):**
   - Applied **only** for `status === 'listed'` records whose `expiresAt` timestamp has not elapsed.
   - Multiple providers reporting the same URL are **deduplicated** into a single capped contribution while retaining all provider attributions in the evidence description.
   - `no-match`, `unavailable`, `rate-limited`, `not-checked`, and `error` statuses contribute `0` (no negative adjustments and no risk inflation).
3. **Verified Listing Policy Floor (`calculateHybridScore`):**
   - A fresh verified provider threat-list match establishes a minimum High Risk floor (`70`), rising to Critical Risk (`82`) when corroborated by multiple threat categories or strong local structural signals.
4. **Separate Assessment Coverage Indicator:** Every scan tracks `localStructural`, `domainAnalysis`, `unicodeInspection`, `channelDetection`, `senderAnalysis`, `headerAuthentication`, `attachmentMetadata`, and external `assessmentStatus` (`complete`, `partial`, `local-only`, `unavailable`) independently of the risk score. Missing email headers or unavailable authentication never inflate risk.
5. **Phase 04 Communication Contextual Modifiers (`src/core/scoring/contextual-scoring.ts`):** Bounded combination bonuses for Sender Impersonation + Credential/Link Pressure, BEC Payment Redirection + Reply-To/Secrecy, High-Risk Attachment Metadata + Coercive Lure, Reported Auth Failure + Content Signals, and Unsolicited Lures + Fee/URL.

## Limitations

Scores are deterministic indicator assessments, never statistical probabilities of fraud.
