# Image & Camera Privacy — Phase 08

Screenshots may contain private conversations, financial information, email addresses, phone numbers, personal photographs, authentication codes, and identity documents. Phase 08 treats all of them as highly sensitive.

## Processing guarantees

- **Browser-local by default.** OCR (Tesseract.js worker) and QR decoding (ZXing / BarcodeDetector) execute entirely in the user's browser. Selected images and camera frames are never uploaded, never sent to analytics/telemetry, and never written to logs.
- **No automatic cloud sync.** Visual analysis content is not stored in Supabase. Only the sanitized `ScanResult` (scores, categories, defanged URLs, masked evidence) may enter the existing session store — with the same rules as other scanners. Raw images, unredacted OCR text, complete QR payloads, Wi-Fi passwords, and payment credentials are never persisted.
- **Guests included.** All visual features work without an account; authentication is never required for emergency assessment.
- **External lookups.** Optional reputation checks for decoded URLs require explicit per-lookup consent (existing flow) and transmit only the URL being checked — never the QR image or screenshot.

## Transient-memory lifecycle

| Resource | Handling |
|---|---|
| Selected `File` | Held in React state; object URL preview revoked on replace/clear/unmount |
| Decoded bitmap | `ImageBitmap.close()` after preprocessing |
| Preprocessed canvas | Dimensions zeroed on disposal (`disposeVisualAssessment` / `disposeQrAssessment`) |
| OCR worker | Terminated on clear/cancel/unmount; single shared worker |
| Camera stream | All tracks stopped on decode, stop, navigation, and unmount |
| Session store | Only `ScanResult` + sanitized preview text; cleared on reset/refresh (existing behavior) |

JavaScript offers **no guaranteed secure memory erasure**: dropped references make buffers eligible for garbage collection, but previously allocated memory cannot be proven overwritten. Clear Assessment releases references and terminates workers; it does not promise forensic-grade wiping.

## Input hardening (§38)

- Files are validated by **magic-byte signature** (PNG/JPEG/WebP), not extension or declared MIME alone; declared/signature mismatch is rejected.
- SVG (script-capable XML), executables/archives, and animated formats are rejected.
- Limits (configurable in `src/core/image/types.ts`): 10 MiB per file, 20 megapixels decoded, 4096 px per dimension, 5 images per assessment, 30 s OCR timeout, 4,096-char QR payload cap.
- Dimensions are read from PNG/JPEG/WebP headers and re-checked after browser decode before any expensive processing; canvases are allocation-bounded via downscaling.
- Remote image URLs are never accepted as processing sources.

## Exports (§31)

`downloadVisualJsonReport` (in `src/lib/export-report.ts`) produces a sanitized JSON report: risk classification, categories, defanged URLs, finding titles (evidence snippets truncated), recommendations, and limitations. It excludes raw screenshots, unredacted OCR text, and complete QR payloads. URLs in exports are defanged (`hxxps://`) so they cannot become executable links.

## Redaction

Existing `redactSensitiveText` / safe-rendering utilities are reused for previews. QR displays mask Wi-Fi passwords (never shown by default), contact identifiers, phone/email targets, and UPI addresses; raw payloads appear only after explicit user action.
