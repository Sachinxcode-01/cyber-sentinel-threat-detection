# Detection Evaluation Report (Phase 04)

- **Evaluation Date:** `2026-12-08`
- **Engine Version:** `4.0.0-phase04`
- **Rules Version:** `2026.12.0-phase04`
- **Evaluation Script / Test Suite:** `tests/unit/detection/phase04-evaluation.test.ts`
- **Evaluation Dataset:** `tests/fixtures/phase04-evaluation-dataset.json` (separated from development fixtures in `tests/fixtures/phishing/`, `sms/`, `messaging/`, `email-headers/`, and `legitimate-messages/`)

## Dataset Composition & Labelling Methodology

- **Total Synthetic Samples:** `24` (`12` labelled `threat`, `12` labelled `benign`)
- **Channel Distribution:**
  - `email`: `6` samples (`3` threat, `3` benign)
  - `sms`: `7` samples (`4` threat, `3` benign)
  - `whatsapp`: `6` samples (`3` threat, `3` benign)
  - `general-text`: `5` samples (`2` threat, `3` benign)
- **Labelling Methodology:** Synthetic scenarios constructed using reserved `.example` / `.example.org` domains and RFC 5737 TEST-NET IPs (`198.51.100.*`), covering credential phishing, KYC fraud, utility disconnection, fake delivery, job/task scams, VIP investment lures, fake customer support, BEC wire redirection, refund QR scams, emergency impersonation, protective OTP warnings, routine receipts, and news/educational articles. Threshold for threat prediction: `riskScore >= 40` (`suspicious` or higher).

## Measured Evaluation Results

| Metric | Measured Value |
|---|---|
| True Positives (TP) | `11` |
| False Positives (FP) | `0` |
| True Negatives (TN) | `12` |
| False Negatives (FN) | `1` |
| Precision | `1.0000` |
| Recall | `0.9167` |
| F1 Score | `0.9565` |
| False-Positive Rate (FPR) | `0.0000` |
| False-Negative Rate (FNR) | `0.0833` |
| Average Processing Latency | `36.841 ms` |

### Channel-Level Accuracy

| Channel | Correct / Total |
|---|---|
| `email` | `6 / 6` |
| `sms` | `7 / 7` |
| `whatsapp` | `5 / 6` |
| `general-text` | `5 / 5` |

## Known Limitations

- **Synthetic Evaluation Scope:** Measured metrics on a 24-sample synthetic benchmark do **not** represent real-world detection accuracy across unseen adversarial campaigns, regional languages, or obfuscated payloads.
- **False Negative Analysis (`1 / 12` threats):** Single-indicator WhatsApp investment text (`eval4-06`, lacking an embedded URL, UPI/crypto handle, or explicit deadline) triggered `WA-002` (`24` points, classified as `Caution`) below the `>= 40` threat threshold.
- **Language Coverage:** Primary rules target English, Hindi, and Hinglish patterns; other regional languages are not yet covered.

## Phase 08 — Visual (OCR / QR) Evaluation Methodology

Phase 08 separates three independent measurements; OCR confidence is never reported as detection accuracy.

- **OCR extraction quality** (measured against synthetic screenshot fixtures in `tests/fixtures/ocr/`): character/word error rate vs ground-truth text, recognition success rate by language (eng/hin/kan) and image condition (blur, contrast, rotation), and per-image latency. Browser-worker OCR cannot run under jsdom, so live OCR metrics require a manual browser pass and are marked **unverified** until recorded.
- **QR decoding quality** (fixtures in `tests/fixtures/qr/`): decode success rate, payload classification correctness across the 10 supported types, handling of malformed/dangerous payloads, and rotation tolerance. Unit-verified for classification/parsing; pixel-level decoding verified via ZXing in-browser (manual smoke pending).
- **Security detection quality**: OCR-extracted and QR-derived findings reuse the Phase 02–07 centralized scoring, so precision/recall are measured by the existing labelled datasets (`evaluation-dataset.json`, `phase04-evaluation-dataset.json`) rather than a parallel visual benchmark. No real-world accuracy is claimed from synthetic screenshots alone.
