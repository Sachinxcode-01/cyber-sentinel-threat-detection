# OCR Engine — Phase 08

Browser-local OCR uses **Tesseract.js v7** (`tesseract.js@7.0.0`, already a project dependency) with its own Web Worker infrastructure. No paid OCR API and no cloud AI service is required.

## Self-hosted assets (§11)

Assets are served from controlled application paths instead of a runtime CDN:

| Asset | Path | Source | License |
|---|---|---|---|
| Worker script | `/ocr/workers/worker.min.js` | `node_modules/tesseract.js/dist/` (v7.0.0) | Apache-2.0 |
| WASM cores | `/ocr/core/tesseract-core*.wasm(.js)` (+ lstm, + simd variants) | `node_modules/tesseract.js-core/` | Apache-2.0 |
| English model | `/ocr/langdata/eng.traineddata.gz` (10.9 MB) | tessdata 4.0.0 via `tessdata.projectnaptha.com` | Apache-2.0 |
| Hindi model | `/ocr/langdata/hin.traineddata.gz` (1.4 MB) | tessdata 4.0.0 | Apache-2.0 |
| Kannada model | `/ocr/langdata/kan.traineddata.gz` (1.9 MB) | tessdata 4.0.0 | Apache-2.0 |

The engine (`src/core/ocr/ocr-engine.ts`) is configured with `workerPath: '/ocr/workers/worker.min.js'`, `corePath: '/ocr/core/'`, `langPath: '/ocr/langdata/'`, `gzip: true`. Languages load on demand; the shared singleton keeps **one** worker (concurrency = 1). Traineddata responses are cached immutably via `next.config.ts` headers.

> Operational note: the ~37 MB of OCR assets are committed under `public/ocr/` so the feature works fully offline/local. In a production deployment these can be rebuilt by copying from `node_modules` and the tessdata 4.0.0 host.

## Lifecycle

- **Lazy init** — `import('tesseract.js')` and worker creation happen on first analysis, never at page render or on unrelated routes.
- **Progress** — worker `logger` events drive the progress bar (real engine progress, not a timer).
- **Cancellation/timeout** — Tesseract.js cannot gracefully cancel a running job, so abort/timeout terminates the worker and returns a `cancelled` result. The 30 s per-image timeout is configurable (`IMAGE_LIMITS.ocrTimeoutMs`).
- **Cleanup** — the worker is terminated on clear/unmount; image object URLs are revoked and canvases released.

## Output contract

`recognize()` requests `{ blocks: true, text: true }` so word/line boxes and per-word confidence are available. `result-mapper.ts` converts Tesseract `Page` output to the typed `OCRResult` (`src/core/image/types.ts`), preserving `undefined` confidence instead of fabricating values. Recognition confidence is **engine output only** — never detection accuracy.

## Languages vs detection coverage

| OCR language | Reads script | Threat-text analysis |
|---|---|---|
| `eng` | Latin | Full |
| `hin` | Devanagari | Partial (Hindi/Hinglish patterns) |
| `kan` | Kannada | Not semantic yet (Phase 12) |

The registry (`language-registry.ts`) and UI label this distinction explicitly.

## Known limitations

- OCR quality depends on image clarity, contrast, and rotation; manual enhancement helps but cannot invent unreadable characters.
- LSTM models cover the supported scripts; mixed-script screenshots may need single-language passes.
- Memory erasure in JavaScript is best-effort (references dropped, buffers released) — see `IMAGE_PRIVACY.md`.
