# Visual Security — Phase 08

CyberSentinel Phase 08 adds privacy-first visual threat assessment: screenshot OCR, image-based scam detection, secure QR inspection (image + live camera), UPI payment QR assessment, and multi-image incident analysis. Everything runs **browser-locally**; images and camera frames are never uploaded.

## Workspaces

| Workspace | Route | Purpose |
|---|---|---|
| Visual Threat Scanner | `/scan/image` | Single-screenshot OCR → corrected-text review → evidence-mapped report |
| Multi-Image Incident Analysis | (within `/scan/image` workflow) | Several related screenshots processed sequentially with per-image provenance |
| QR Security Inspector | `/scan/qr` | QR image decode, live camera decode, manual payload review, UPI inspection |

## Pipeline

```text
Image Selection / Camera
  → Validation (signature, size, dimensions, pixels)
  → Preprocessing (crop / rotate / grayscale / contrast / threshold / sharpen)
  → OCR (Tesseract.js)            QR Decoder (ZXing / BarcodeDetector)
  → Text normalization            Payload classification
  → User text correction          UPI / URL / scheme analysis
  → Existing centralized detection + scoring engine
  → Evidence mapping to image regions
  → Explainable visual report + sanitized export
```

OCR text and QR findings feed the **same** `analyzeThreat` / `calculateExplainableScore` pipeline as pasted text — no parallel risk engine exists (see `SCORING_METHODOLOGY.md`).

## Key invariants

- **Inconclusive ≠ safe.** Failed OCR or undecodable QRs never yield a low-risk score.
- **Payloads are inert.** QR content is never navigated to, launched, dialed, messaged, or paid.
- **Local by default.** No image bytes, OCR text, or camera frames leave the browser. External reputation lookups (existing, consent-gated) receive only the registrable domain/URL of a decoded web link, never images.
- **Evidence honesty.** Findings are boxed on the image only when an OCR region maps reliably; otherwise they remain textual.

## Modules

- `src/core/image/` — validation, preprocessing, quality, orientation, coordinate transforms
- `src/core/ocr/` — Tesseract engine wrapper, language registry, normalizer, result mapper, recognition quality
- `src/core/qr/` — decoder, classifier, payload parsers, UPI parser, dangerous-scheme detector, analyzer
- `src/services/visual-analysis/` — single-image, QR, and multi-image orchestration
- `src/features/image-security/`, `src/features/qr-security/` — workspaces (hooks + components)
- `src/data/visual-security/` — supported languages, payload categories, recommendations

See also: `OCR_ENGINE.md`, `QR_SECURITY.md`, `IMAGE_PRIVACY.md`, `CAMERA_SECURITY.md`.
