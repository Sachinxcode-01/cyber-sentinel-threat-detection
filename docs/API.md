# CyberSentinel API Documentation (Phase 02)

By default, the CyberSentinel scanner executes **client-local deterministic analysis** via `executeLocalScan()` so sensitive user messages remain strictly in transient browser memory. For server-integrated consumers, a validated, rate-limited API endpoint is exposed.

## Endpoints

### `GET /api/health`

Returns service health and active deterministic engine metadata.

**Response (`200 OK`):**

```json
{
  "status": "ok",
  "service": "cyber-sentinel",
  "engineVersion": "2.0.0-phase02",
  "rulesVersion": "2026.12.0-phase02",
  "storage": "none"
}
```

### `POST /api/scan`

Runs the shared Zod-validated detection pipeline without logging request bodies or persisting submissions.

**Request Headers:**
- `Content-Type: application/json`

**Request Body:**

```json
{
  "content": "Suspicious message or URL",
  "inputType": "auto",
  "mode": "unified"
}
```

- `content`: string (`4` to `10,000` characters after control/bidi sanitization).
- `inputType` *(optional)*: `"auto" | "text" | "url" | "mixed"` (default `"auto"`).
- `mode` *(optional)*: `"unified" | "phishing" | "url" | "digital-arrest" | "application"` (default `"unified"`).

**Success Response (`200 OK`):**

```json
{
  "success": true,
  "data": {
    "scanId": "cs-...",
    "engineVersion": "2.0.0-phase02",
    "rulesVersion": "2026.12.0-phase02",
    "inputType": "mixed",
    "riskScore": 72,
    "riskLevel": "high",
    "categories": ["phishing", "deceptive-url"],
    "findings": [],
    "scoreContributions": [],
    "contextualModifiers": [],
    "recommendations": [],
    "extractedUrls": ["hxxp://..."],
    "urlDetails": [],
    "analyzedAt": "2026-12-07T00:00:00.000Z",
    "durationMs": 1.4,
    "limitations": []
  }
}
```

**Error Responses:**

| HTTP Status | Error Code | Condition |
|---|---|---|
| `400` | `MALFORMED_JSON` | Request body is not valid JSON |
| `400` | `INVALID_INPUT` | Empty, whitespace-only, `< 4` chars, `> 10,000` chars, or unsupported `inputType`/`mode` |
| `413` | `PAYLOAD_TOO_LARGE` | Request body exceeds `32 KB` |
| `415` | `UNSUPPORTED_MEDIA_TYPE` | Missing `application/json` Content-Type |
| `429` | `RATE_LIMIT_EXCEEDED` | Exceeds 30 requests per 60s window per client IP (`Retry-After` header included) |
| `500` | `INTERNAL_ERROR` | Safe generic error without internal stack or raw input disclosure |

## Security & Caching Headers

- All `/api/scan` and `/api/health` responses set `Cache-Control: no-store`.
- Raw `content` is never written to server logs.
