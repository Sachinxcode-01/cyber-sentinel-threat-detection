# CyberSentinel Risk Scoring Methodology (Phase 02)

- **Engine Version:** `2.0.0-phase02`
- **Rules Version:** `2026.12.0-phase02`

## Risk Classification Thresholds

| Score Range | Level (`RiskLevel`) | Display Label | Meaning |
|---|---|---|---|
| `0–19` | `low` | Low detected risk | Few or no scam indicators matched (not proof of safety) |
| `20–39` | `caution` | Caution | Mild warning signals; verify independently |
| `40–59` | `suspicious` | Suspicious | Multiple deceptive indicators present |
| `60–79` | `high` | High risk | Strong combination of scam or impersonation signals |
| `80–100` | `critical` | Critical risk | Severe multi-signal coercion, phishing, or sideloading risk |

## Heuristic Signal Weights & Group Caps

Configured centrally in `src/core/scoring/risk-weights.ts`:

| Signal Group | Base Weight | Group Cap |
|---|---:|---:|
| Artificial Urgency | 10 | 10 |
| Sensitive Credential Solicitation | 25 | 25 |
| Suspicious Financial Demand | 20 | 20 |
| Unsolicited Reward / Refund Lure | 15 | 15 |
| Account Suspension Threat | 15 | 15 |
| Institution / Courier Framing | 8 | 8 |
| Suspicious Authority Impersonation | 20 | 20 |
| Coercive Arrest Threat | 25 | 25 |
| Coercive Video-Call Isolation | 20 | 20 |
| Secrecy / Verification Bypass | 12 | 12 |
| Legal / Financial Fear Induction | 12 | 12 |
| Deceptive Domain Structure | 20 | 25 |
| Dangerous URL Scheme | 30 | 30 |
| Unusual URL Structure | 10 | 12 |
| Shortened URL | 5 | 5 |
| Unsolicited APK Installation Indicator | 25 | 25 |
| Device Security Bypass Request | 20 | 20 |
| High-Sensitivity App Permissions | 20 | 20 |
| Coercive Remote-Access Request | 20 | 20 |

## Deduplication & Contextual Modifiers

1. **Span & Rule Deduplication (`src/core/scoring/deduplication.ts`):** Findings sharing the same `signalGroup` and character span (or identical evidence) are deduplicated before scoring.
2. **Group Capping:** Multiple findings in the same `signalGroup` add at most 25% per additional finding up to the group cap so repetitive phrasing cannot inflate scores unfairly.
3. **Contextual Combinations (`src/core/scoring/scoring-engine.ts`):** Bounded bonuses (max +25 total) apply when high-risk indicators co-occur:
   - *Digital Arrest Combination (+15):* Authority impersonation + arrest/isolation threat + financial demand/urgency/fear.
   - *Credential & Link Phishing (+12):* Credential solicitation or account threat + deceptive/suspicious/shortened URL or urgency.
   - *App Sideloading Pressure (+15):* APK/permission/security-bypass indicator + urgency/financial/remote-access pressure.
   - *Remote Takeover Risk (+15):* Remote-access request + financial/credential/authority pressure.
4. **Deterministic Bounds:** Scores are clamped to `[0, 100]` and never randomized.

## Validation Limitations

Weights are engineering heuristics rather than probabilities trained on live production telemetry. The UI explicitly labels all scores as **indicator-based risk assessments**, never as probabilities of fraud or guarantees of safety.
