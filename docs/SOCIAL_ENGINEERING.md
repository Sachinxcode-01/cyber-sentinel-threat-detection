# Social Engineering Intelligence (Phase 04)

## Manipulation Dimensions (`src/core/detection/detectors/social-engineering.detector.ts`)

Every manipulation score (`0–100`) is derived deterministically from documented `DetectionFinding` rule matches—never from random values or psychological profiling:

1. `urgency` — Artificial countdowns or immediate-action deadlines
2. `fear` — Threats of suspension, arrest, asset freeze, or service disconnection
3. `authority` — Claims of police, regulatory, executive, or government authority
4. `secrecy` — Demands to hide the communication from family, bank staff, or colleagues
5. `financial-pressure` — Urgent payment, deposit, fee, or beneficiary redirection demands
6. `reward-manipulation` — Unsolicited refunds, cashbacks, guaranteed returns, or easy-job lures
7. `trust-exploitation` — Brand, customer-support, or family/friend identity exploitation
8. `credential-solicitation` — Direct asks for OTPs, PINs, passwords, CVVs, or recovery codes
9. `isolation` — Video-call surveillance or continuous-call isolation instructions
10. `verification-avoidance` — Instructions not to call official numbers or visit branches

## Visualization & Limitations (`src/features/social-engineering/`)

- `ManipulationRadar` reuses `RiskAssessmentRadar` with the established turquoise visual language and is explicitly labeled as **heuristic indicator strength**, not psychological profiling or determination of sender mental state.
- `ManipulationBreakdown` provides full accessible progress bars, numeric readouts (`0–100`), descriptions, and matched cue snippets across all 10 dimensions.
