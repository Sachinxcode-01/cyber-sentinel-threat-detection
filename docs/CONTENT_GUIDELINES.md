# Landing Page Content Guidelines & Claim Verification (Phase 06.2)

## Evidence-Backed Claim Policy

Every product capability, architecture diagram, privacy boundary, technology item, and benchmark figure published on `/` is verified directly against the repository:

1. **Detection Capabilities:**
   - Core message, URL, email, SMS, WhatsApp, digital arrest, and APK-lure assessments execute deterministically via `src/core/detection/engine.ts` (`analyzeThreat`).
   - Core pipeline uses deterministic rules and contextual heuristics—**not** black-box ML. The optional AI Security Assistant (`/assistant`) is disclosed separately as consent-gated with automatic deterministic fallback.
   - Application Risk Assessment inspects text lures, sideloading domains, Android permission strings, C2 webhook patterns, and optional SHA-256 hash lookups—it is explicitly disclosed as metadata/heuristic analysis rather than binary malware sandboxing.
2. **Analytics Data Modes:**
   - `SecurityAnalyticsSection` cleanly separates **Live Session** (`useSessionScanStore`) from **Illustrative Sample Data** (`getDashboardDataset({ mode: 'sample' })`) with explicit mode badges and toggle controls.
   - No fabricated user counts, blocked attack counters, money saved, or live global attack claims are presented as real data.
3. **Evaluation Metrics:**
   - Benchmark values displayed in `MethodologySection` (`24` synthetic samples, Precision `1.0000`, Recall `0.9167`, F1 `0.9565`, FPR `0.0000`, evaluated `2026-12-08`, engine `4.0.0-phase04`) match `docs/EVALUATION.md` and `tests/unit/detection/phase04-evaluation.test.ts`, and are explicitly labeled as a synthetic development benchmark.
4. **Technology Stack:**
   - Only dependencies verified in `package.json` are displayed in `TechnologyStackSection`.
5. **Emergency & Official Resources:**
   - India National Cyber Crime Helpline (`1930`), National Cyber Crime Reporting Portal (`https://cybercrime.gov.in`), and CERT-In (`https://www.cert-in.org.in`) are provided with clear disclaimers that CyberSentinel is an independent academic CBP and cannot freeze accounts or recover funds.
