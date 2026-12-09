# Digital Arrest Detection Architecture

## Overview
The Digital Arrest Scam Analyzer (`/scan/digital-arrest`) evaluates coercive impersonation scams claiming Police, CBI, ED, NCB, TRAI, Customs, RBI, SEBI, MHA, Interpol, courier companies (FedEx, DHL, Blue Dart), or Courts.

## Implemented Capabilities (`src/core/digital-arrest/` & `src/features/digital-arrest/`)
1. **Four Assessment Modes (`assessment-mode-selector.tsx`):**
   - **Suspicious Message:** Single message, notice, or SMS/WhatsApp threat text.
   - **Call / Chat Transcript:** Multi-turn transcript (`Caller:` / `Recipient:` lines parsed by `parseTranscriptText`).
   - **Guided Questionnaire (`questionnaire-engine.ts`):** 8 structured situational questions accepting `yes`, `no`, or `unknown`. Answers marked `unknown` never silently score as safe or confirmed — they generate explicit precautionary verification guidance.
   - **Combined Assessment:** Evaluates message/transcript text alongside guided questionnaire answers.
2. **Contextual Authority Inspection (`authority-classifier.ts` & `src/data/digital-arrest/authority-registry.json`):**
   - Detects claimed authorities across English, Hindi (Devanagari), and Hinglish.
   - Respects protective advisories (`"Never share your OTP"`, `"report at 1930"`) and educational/news reporting (`"News report: According to police..."`) so ordinary government references are not misclassified as active scams.
   - **Verification Boundary:** Explicitly states that CyberSentinel cannot verify whether a real officer, badge number, or warrant document is authentic.
3. **Unified Explainable Scoring (`assessment-engine.ts`):**
   - Text/transcript analysis delegates to `analyzeThreat(..., { mode: 'digital-arrest' })` and all scoring (including questionnaire findings) delegates to `calculateExplainableScore`.
   - Generates 10-dimension `ManipulationRadar`, 4-stage `IncidentTimeline`, `MessageInspector` evidence highlighting, `FinancialRiskPanel`, and sanitized JSON/PDF exports.
4. **Score-Independent Emergency Policy (`emergency-policy.ts`):**
   - Triggers immediate protective recommendations and India helpline `1930` / `https://cybercrime.gov.in/` shortcuts whenever active call isolation, payment demands, transfers, or remote-access installation are reported — independent of the numeric `0–100` score.
