# Phishing & Communication Threat Detection (Phase 04)

## Supported Threat Categories (`CommunicationThreatCategory`)

CyberSentinel classifies submitted communications using multi-label threat categories (`src/core/detection/types.ts`) mapped directly to observed findings:

- `credential-phishing` (passwords, 2FA/recovery codes, OTPs, auth tokens)
- `banking-phishing` (spoofed bank portals, YONO/netbanking lures, numeric mobile sender IDs)
- `kyc-fraud` (expired KYC/PAN linking threats)
- `fake-account-suspension` (account/SIM/wallet freeze warnings)
- `refund-fraud` (UPI/QR collect-to-receive or fake tax/order refund lures)
- `fake-delivery` (India Post, FedEx, courier customs/redelivery fees, FASTag blacklisting)
- `employment-scam` (task/review-for-pay offers, prepaid task deposits, onboarding fees)
- `investment-scam` (guaranteed daily returns, VIP trading groups, withdrawal unlock fees)
- `fake-customer-support` (unverified WhatsApp/mobile helplines, AnyDesk/TeamViewer demands)
- `government-impersonation` (electricity disconnection threats, PM scheme payouts, CBI/TRAI/ED/Customs)
- `identity-theft` (CVV, ATM/UPI PIN, Aadhaar/PAN document solicitation)
- `business-email-compromise` (urgent executive wire transfers, gift-card requests, secrecy cues)
- `payment-redirection` (changed beneficiary bank account / invoice redirection)
- `malicious-app-promotion` (sideloaded APKs, executable email attachments)
- `financial-coercion` (family/friend new-number emergency transfers, crypto demands)
- `social-engineering` & `deceptive-url` & `digital-arrest`
- `insufficient-evidence` / `unknown` when no threat rules match

## Contextual Detection Engine (`src/core/detection/context/`)

1. **Clause-Level Negation & Protective Guidance (`negation-handler.ts`):** Recognizes advisories such as *"Never share your OTP"* or *"Banks will never ask for your PIN"* without letting an earlier disclaimer suppress an active attack later in the same message.
2. **Quotation & Educational Context (`quotation-analyzer.ts`):** Suppresses false positives on news articles, awareness campaigns, and quoted scam examples (`> "..."`).
3. **Intent Analysis (`intent-analyzer.ts`):** Separates `SensitiveDataIndicator` matches into `informational`, `protective-warning`, `suspicious-request`, and `coercive-demand`.
4. **Evidence Offsets (`normalizer.ts`, `message-inspector.tsx`):** Preserves character-level indices back to the unmodified input string so `MessageInspector` highlights exact evidence spans safely without `dangerouslySetInnerHTML`.
