# Versioned Detection Rules Registry (Phase 04)

- **Active Rules Version:** `2026.12.0-phase04`
- **Registry Module:** `src/core/detection/rules/registry.ts` (`COMMUNICATION_RULE_REGISTRY`)

## Rule Schema (`CommunicationDetectionRule`)

Every rule in the validated registry enforces unique `id` checking (throwing on duplicate IDs at initialization) and declares:

- `id` & `version`
- `channels`: applicable `CommunicationChannel[]` (`email`, `sms`, `whatsapp`, `notification`, `general-text`, `unknown`)
- `category` (`ThreatCategory`) & `communicationCategory` (`CommunicationThreatCategory`)
- `signalGroup`, `severity`, and `weight` (mapped to `SIGNAL_WEIGHTS` in `src/core/scoring/risk-weights.ts`)
- `requiredContext` & `exclusionContext` evaluated via `src/core/detection/context/context-matcher.ts`
- `recommendationIds` mapped to `src/data/safety-recommendations/index.ts`

## Rule Modules (`src/core/detection/rules/`)

| Module | Coverage |
|---|---|
| `phishing.rules.ts` | `PHISH-001`..`007`: OTP/PIN solicitation, KYC links, account freeze threats, QR/UPI refunds |
| `banking.rules.ts` | `BANK-001`..`004`: Payment redirection, BEC executive wire/gift cards, refund fees, expired KYC |
| `messaging.rules.ts` | `SMS-001`..`003`, `WA-001`..`004`: Electricity threats, India Post/FASTag, PM scheme lures, job/task scams, VIP investment groups, new-number family emergencies, fake WhatsApp/AnyDesk support |
| `credential.rules.ts` | `CRED-001`..`003`: Passwords/2FA/seed phrases, CVV/Aadhaar/PAN solicitation, verification-avoidance |
| `impersonation.rules.ts` | `IMP-001`..`004`: Agency/court impersonation, courier framing, Hinglish/Hindi authority scripts |
| `coercion.rules.ts` | `COERCE-001`..`008`: Digital arrest, video-call isolation, artificial urgency, secrecy, legal fear |
| `application.rules.ts` | `APP-*`: Sideloaded APKs, Play Protect bypass, high-risk Android permissions, remote access, C2 webhooks |
| `protective-language.rules.ts` | `PROT-001`..`004`: Protective advisories & educational/news framing |
