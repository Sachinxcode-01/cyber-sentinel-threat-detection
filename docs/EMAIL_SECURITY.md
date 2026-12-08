# Email Security & Safe Parsing Architecture (Phase 04)

## Supported Email Input Modes (`/scan/email`)

1. **Quick Email Content Analysis:** Subject, optional sender, and email body.
2. **Advanced Sender & Header Analysis:** Adds Reply-To and pasted RFC 5322 headers (`Authentication-Results`, `Return-Path`, `Received`, `Message-ID`).
3. **Local `.eml` File Inspection:** Transient local parsing of `.eml` / `.txt` files up to **2 MB** (`PROCESSING_LIMITS.maxEmailFileBytes`). No mailbox login, IMAP/OAuth sync, or password is ever requested.

## Safe Email & MIME Parsing (`src/core/email/`)

- **RFC 5322 Header Parser (`header-parser.ts`):** Handles folded headers, RFC 2047 encoded words (`=?UTF-8?B?...?=`, `=?UTF-8?Q?...?=`), duplicate header detection, and up to `200` headers. Sanitizes `From`/`Reply-To`/`Return-Path`/`To` email local parts in sanitized views.
- **Bounded MIME Inspector (`mime-inspector.ts`):** Enforces a maximum MIME nesting depth of `6`, max `40` parts, and max `25` attachments.
- **HTML Sanitization (`safe-text-rendering.ts`):** Strips `<script>`, `<style>`, `<noscript>`, `<head>`, remote `<img>` tracking pixels, and remote fonts, converting HTML bodies into inert plain text with defanged links (`hxxps://`).

## Sender Identity & Reply-To Analysis (`sender-analyzer.ts`, `reply-to-analyzer.ts`)

- Reuses Phase 03 `parseDomainComponents`, `analyzeBrandImpersonation`, and `inspectUnicodeHostname` (zero duplicated domain logic).
- Detects display-name brand claims on non-official domains, embedded email addresses inside display names, Unicode/homograph sender domains, and free-webmail `Reply-To` redirection.
- Contextually distinguishes operational mailing-service `Return-Path` domains (e.g., `amazonses.com`, `sendgrid.net`) instead of blindly flagging every divergence as malicious.

## Reported Email Authentication Results (`authentication-analyzer.ts`)

- Parses `Authentication-Results` headers for `SPF`, `DKIM`, and `DMARC` into explicit statuses (`reported-pass`, `reported-fail`, `softfail`, `neutral`, `none`, `temperror`, `permerror`, `unavailable`, `unknown`).
- **Provenance Lock:** Always labeled **"Reported email authentication results"**. CyberSentinel does **not** execute live DNS queries or cryptographic DKIM checks; pasted headers can be forged, a reported pass never guarantees safety, and a reported fail alone never proves malicious intent.

## Attachment Metadata Limitations (`attachment-summary.tsx`)

- Inspects filename, extension, double-extension patterns (e.g., `.pdf.exe`), declared MIME type, MIME mismatch, and declared size.
- Always displays: **"Attachment metadata assessment only — file contents have not been verified for malware."** Attachments are never executed, extracted, or uploaded.
