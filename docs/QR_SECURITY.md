# QR Security — Phase 08

Decoding uses **ZXing Browser** (`@zxing/browser`, `@zxing/library`, already dependencies), with the native **BarcodeDetector API** as an accelerator where feature detection confirms support. Decoding is read-only: payloads are inert strings that are classified and analyzed, never executed.

## Payload types (`payload-classifier.ts`)

`url`, `upi-payment`, `plain-text`, `wifi`, `contact`, `email`, `telephone`, `sms`, `application-deep-link`, `unknown`. Payloads longer than 4,096 characters are rejected from further processing. Every action-oriented type is labelled as such in the UI ("CyberSentinel has not performed any action").

## Security policy (§21)

Decoded payloads **never** automatically: open websites, launch payment apps, initiate transactions, send SMS/email, place calls, join Wi-Fi, import contacts, open custom schemes, or execute script.

- **Dangerous schemes** (`javascript:`, `data:`, `vbscript:`, `file:`, `blob:`, `intent:`, `android-app:`, unsupported schemes) are flagged through the existing `dangerous-url-scheme` signal group (shared scoring — no parallel QR engine).
- **URLs** flow through the Phase 03 structural analyzer (`analyzeUrlStructure`): protocol, registrable domain, Unicode/homograph checks, brand impersonation, shorteners — the destination is never visited, crawled, or prefetched. External reputation lookups remain per-lookup consent-gated and receive only the URL, never the image.
- **Privacy masking** — Wi-Fi passwords are never shown by default (only a hidden marker), contact identifiers and phone/email/UPI targets are masked. Raw payloads reveal only on explicit user action and are never persisted.

## UPI payment inspection (§22)

`upi-parser.ts` extracts `pa` (payee address), `pn` (payee name), `am`/`cu` (amount/currency), `tr`, `tn` from `upi://pay` payloads and presents them as **reported, unverified** values:

- Payee identity is explicitly *not* verified; account ownership cannot be checked without an authorized service.
- Malformed payloads and invalid amounts produce warnings.
- Refund/reward notes (e.g., "refund credit") raise the `unsolicited-lure` signal — receiving money never requires scanning a payment QR or entering a UPI PIN.
- Official reference: NPCI UPI FAQs (`https://www.npci.org.in/what-we-do/upi/faqs`).

A payment QR is not inherently suspicious; scoring reflects matched structural/contextual indicators only.

## Multi-code images

The installed ZXing build decodes **one** QR code per image (no `QRCodeMultiReader` export). The UI states this honestly and instructs users to crop and inspect each code separately; results never claim "all codes inspected".

## Camera

See `CAMERA_SECURITY.md`. Frame decoding is throttled (~350 ms), runs locally, and stops all tracks on decode/stop/unmount.

## Scoring integration

`qr-analyzer.ts` emits `DetectionFinding`s using existing signal groups; `qr-analysis.service.ts` scores them via `calculateExplainableScore` (deduplication + contextual modifiers) and merges URL findings without double-counting.
