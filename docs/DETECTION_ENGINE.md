# CyberSentinel Detection Engine (Phase 02)

## Pipeline Architecture

All threat analysis runs through `analyzeThreat()` in `src/core/detection/engine.ts`. The engine is pure TypeScript with zero React, DOM, or external network dependencies, allowing identical deterministic execution locally in the browser and inside `POST /api/scan`.

```text
User Input
  └─> Input Validation (Zod + control/bidi stripping, max 10,000 chars)
        └─> URL Extraction (bounded max 25 URLs, exact original character spans)
              └─> Input Classification (text | url | mixed)
                    └─> Safe Text Normalization (NFKC, zero-width strip, homoglyph map, offsetMap)
                          └─> Parallel Detectors
                                ├─ Phishing Detector
                                ├─ URL Structural Detector (tldts)
                                ├─ Digital Arrest Detector
                                ├─ Application Risk Detector
                                └─ Social Engineering Detector
                                      └─> Signal Deduplication & Group Capping
                                            └─> Explainable Risk Scoring Engine
                                                  └─> Prioritized Safety Recommendations
```

## Detector Responsibilities

| Module | File | Scope |
|---|---|---|
| Phishing Detector | `src/core/detection/detectors/phishing.detector.ts` | OTP/PIN/password solicitation, KYC/account suspension pressure, fake refunds, QR/UPI reversal lures |
| URL Structural Detector | `src/core/detection/detectors/url.detector.ts` | `tldts` public-suffix parsing, Punycode/non-ASCII hostnames, IP hosts, embedded `user:pass@`, brand lookalikes, shorteners, `.apk`/executable paths, dangerous schemes |
| Digital Arrest Detector | `src/core/detection/detectors/digital-arrest.detector.ts` | Police/CBI/ED/NCB/customs claims, alleged parcel/warrant notices, video-call surveillance and family isolation demands |
| Application Risk Detector | `src/core/detection/detectors/application.detector.ts` | Unsolicited APK sideloading, Play Protect/unknown-source bypasses, `BIND_ACCESSIBILITY_SERVICE`/`READ_SMS`/`SYSTEM_ALERT_WINDOW`/`BIND_DEVICE_ADMIN` permissions, AnyDesk/TeamViewer remote-access requests |
| Social Engineering Detector | `src/core/detection/detectors/social-engineering.detector.ts` | Artificial urgency, secrecy/verification bypass, legal/financial fear induction, institution framing |

## Context-Aware False Positive Protection

- **Protective Guidance:** Rules marked `respectProtectiveContext` (e.g., general urgency or authority mentions) are suppressed when phrases such as `"Never share your OTP"` or `"Report scams at 1930"` are detected. Explicit credential solicitation (`"send your OTP"`) and deceptive URLs are **never** suppressed by protective phrasing.
- **Educational / News Context:** News reports and awareness bulletins (`"News report"`, `"scammers often pretend"`) suppress coercion/impersonation triggers so educational content is not falsely scored as critical.

## Known Limitations

- Heuristic pattern matching only; no statistical fraud probability model is used.
- No live URL reputation, WHOIS, DNS, or external threat feeds in Phase 02.
- No APK binary inspection or dynamic sandbox execution.
- Primary rule coverage targets English messages and common South Asian / Indian scam terminology.
