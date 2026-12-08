# CyberSentinel API Documentation (Phase 03)

By default, CyberSentinel performs **client-local deterministic analysis** via `executeLocalScan()`. Optional server-side endpoints support API scanning and user-consented external URL reputation checks.

## Endpoints

### `GET /api/health`

Returns service health, active engine/rules versions, and safe non-secret threat-intelligence provider configuration status.

**Response (`200 OK`, `Cache-Control: no-store`):**

```json
{
  "status": "ok",
  "service": "cyber-sentinel",
  "engineVersion": "3.0.0-phase03",
  "rulesVersion": "2026.12.0-phase03",
  "storage": "none",
  "providers": [
    {
      "providerId": "local-rules-engine",
      "providerName": "Local URL & Heuristic Detection Engine",
      "enabled": true,
      "configured": true,
      "availabilityState": "configured",
      "scope": "local"
    },
    {
      "providerId": "google-safe-browsing",
      "providerName": "Google Safe Browsing (v5 Hash-Prefix)",
      "enabled": false,
      "configured": false,
      "availabilityState": "disabled",
      "scope": "hash-prefix"
    },
    {
      "providerId": "urlhaus",
      "providerName": "abuse.ch URLhaus",
      "enabled": false,
      "configured": false,
      "availabilityState": "disabled",
      "scope": "url"
    }
  ]
}
```

---

### `POST /api/scan`

Runs the local Zod-validated threat detection pipeline without logging request bodies or persisting submissions.

- **Request Body:** `{ "content": string, "inputType"?: "auto" | "text" | "url" | "apk" | "mixed", "mode"?: "unified" | "phishing" | "email" | "sms" | "whatsapp" | "url" | "digital-arrest" | "application", "channel"?: "email" | "sms" | "whatsapp" | "notification" | "general-text" | "unknown" }`
- **Rate Limit:** 30 requests / 60s per client key.

---

### `POST /api/reputation`

Executes user-consented external threat reputation lookups for eligible public HTTP/HTTPS URLs.

**Request Headers:** `Content-Type: application/json`

**Request Body:**

```json
{
  "url": "https://example.com",
  "providers": ["google-safe-browsing", "urlhaus"],
  "consent": true
}
```

- `url`: non-whitespace URL string (`4` to `4096` characters).
- `providers` *(optional)*: non-empty subset of `["google-safe-browsing", "urlhaus"]`.
- `consent`: boolean, **must be `true`**.

**Success Response (`200 OK`, `Cache-Control: no-store`):**

```json
{
  "success": true,
  "data": {
    "assessmentStatus": "partial",
    "coverageLabel": "Partial external reputation coverage (1/2 providers completed)",
    "providers": [
      {
        "providerId": "google-safe-browsing",
        "providerName": "Google Safe Browsing (v5 Hash-Prefix)",
        "status": "no-match",
        "threatCategories": [],
        "checkedAt": "2026-12-07T16:30:00.000Z",
        "expiresAt": "2026-12-07T16:35:00.000Z",
        "scope": "hash-prefix",
        "limitations": ["..."],
        "attribution": "Google Safe Browsing (non-commercial academic integration)"
      },
      {
        "providerId": "urlhaus",
        "providerName": "abuse.ch URLhaus",
        "status": "unavailable",
        "threatCategories": [],
        "checkedAt": null,
        "expiresAt": null,
        "scope": "url",
        "limitations": ["..."]
      }
    ],
    "distinctThreatCategories": [],
    "hasListedThreat": false,
    "checkedAt": "2026-12-07T16:30:00.000Z",
    "limitations": ["..."]
  }
}
```

**Error Responses:**

| HTTP Status | Error Code | Condition |
|---|---|---|
| `400` | `CONSENT_REQUIRED` | `consent` is missing or `false` |
| `400` | `INVALID_INPUT` | Invalid URL, whitespace in URL, length `> 4096`, or unsupported provider ID |
| `400` | `MALFORMED_JSON` | Invalid JSON request body |
| `413` | `PAYLOAD_TOO_LARGE` | Request body exceeds `16 KB` (`/api/reputation`) or `32 KB` (`/api/scan`) |
| `415` | `UNSUPPORTED_MEDIA_TYPE` | Missing `application/json` Content-Type |
| `429` | `RATE_LIMIT_EXCEEDED` | Exceeds per-client window (`20 req/60s` on `/api/reputation`; `Retry-After` header included) |
| `500` | `INTERNAL_ERROR` | Generic safe error without stack traces, credentials, or raw URLs |

## Security & Caching Headers

- All API responses return `Cache-Control: no-store`.
- Server-side logs never emit raw user-submitted URLs or provider credentials.
