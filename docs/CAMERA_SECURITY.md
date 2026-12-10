# Camera Security — Phase 08

Live QR scanning (`/scan/qr`, Live Camera mode) uses `navigator.mediaDevices.getUserMedia()` with strict lifecycle controls.

## Consent & permissions

- The camera is **never** accessed automatically on page load. A permission request occurs only after the user presses **Start Camera**, with an on-screen explanation shown beforehand ("Video only · no microphone · local decode").
- Only `video` is requested (`audio: false`). Rear-camera preference (`facingMode: ideal environment`) is used on mobile; device selection and flip controls appear when multiple cameras exist. Torch toggles only when `getCapabilities().torch` confirms support.
- A **secure context** (HTTPS or localhost) is required; otherwise an explicit "insecure context" state is shown with the image-selection fallback.
- Denied/unavailable states offer clear next actions (browser settings hint or image selection). Desktop users without webcams lose nothing by using image mode.

## Headers

`next.config.ts` sets a route-scoped `Permissions-Policy` for `/scan/qr`:

```text
camera=(self), microphone=(), geolocation=(), interest-cohort=()
```

All other routes keep `camera=()` (default deny). Microphone access is disabled everywhere.

## Lifecycle guarantees

Tracks are stopped when:

- the user presses **Stop Camera**,
- a QR code is decoded (scanning pauses for review; **Scan again** restarts explicitly),
- the component unmounts (navigation away),
- the assessment is cleared.

Frames are decoded locally via ZXing/BarcodeDetector on throttled intervals (~350 ms) to bound CPU use; frames are never recorded, stored, or transmitted. Repeated frames never count as multiple scans — only distinct decoded payloads create assessments.

## Testing

Automated tests exercise permission denial and track cleanup with mocked media devices (`tests/security/visual-processing.test.ts`). A real-device smoke test is recommended before release where hardware is available; it is marked **unverified** in `IMPLEMENTATION_STATUS.md` until performed.
