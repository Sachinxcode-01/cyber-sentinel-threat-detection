# URL Security Analysis Methodology (Phase 03)

CyberSentinel inspects submitted URLs deterministically and locally in pure TypeScript (`src/core/url/`) without ever visiting, crawling, rendering, or resolving submitted destinations.

## 1. Parsing & Component Extraction (`src/core/url/parser.ts`)

1. **Input Preservation:** The original submitted string (`originalInput`) is preserved separately from any normalized representation and converted into a non-clickable defanged string (`defangedUrl`, e.g., `hxxps://`, `javascript[colon]`) for safe UI display.
2. **WHATWG URL Parsing:** Standard parsing extracts protocol, username/password authority flags, hostname, port, path, query parameters, and fragment presence.
3. **Public-Suffix Domain Resolution (`src/core/url/domain-parser.ts`):** Powered by `tldts` (`allowPrivateDomains: true`) to separate `subdomain`, `registrableDomain`, `domainWithoutSuffix`, and `publicSuffix` accurately (e.g., `.co.in`, `.gov.in`).
4. **Canonical IP Inspection (`src/core/url/ip-address-inspector.ts`):** Parses standard dotted-decimal IPv4, alternate IPv4 encodings (32-bit decimal integers, hex `0x...`, octal `0177...`, shorthand `127.1`), and IPv6 addresses (including `::ffff:` IPv4-mapped forms) to classify `loopback`, `private-rfc1918`, `cgnat`, `link-local`, `cloud-metadata`, `ula`, `multicast`, `reserved`, or `public`.

## 2. Structural Indicators (`src/core/url/structural-analyzer.ts`)

Indicators are differentiated by strength (`strong`, `moderate`, `weak`):
- **Strong:** Dangerous non-web schemes (`javascript:`, `data:`, `vbscript:`, `file:`, `intent:`), embedded credentials (`@`), raw/obfuscated/internal IP destinations, mixed-script or confusable Unicode homographs, brand impersonation heuristics, and direct `.apk`/executable download paths.
- **Moderate:** Unsupported non-HTTP(S) schemes, unusual ports, redirect-style query parameters (`redirect`, `next`, `url`, `target`, `continue`), excessive percent-encoding, uncommon TLDs paired with login/KYC paths, and HTTP links carrying sensitive paths.
- **Weak:** Known URL shorteners (`src/data/url-shorteners.json`), long URLs (> 100 chars) or deep subdomain nesting (>= 3 levels), and single-script Punycode IDNs.

## 3. Brand Impersonation Heuristics (`src/core/url/brand-similarity.ts`)

Evaluates domain labels against the versioned reference dataset in `src/data/trusted-domains/` (`banking.json`, `government.json`, `technology.json`, `metadata.json`):
- Flags brand tokens appearing in subdomains outside verified official domains.
- Flags lookalike second-level domains via Levenshtein distance and visual character substitution normalization (`0`→`o`, `1`→`l`, `rn`→`m`, `vv`→`w`) plus Unicode confusable skeletons.
- Recognizes exact official verified domains cleanly.
- **Policy:** Unlisted domains are never treated as malicious by default; similarity is a heuristic warning, not definitive proof.

## 4. Unicode & Homograph Inspection (`src/core/url/unicode-inspector.ts`)

Aligned with Unicode UTS #39 concepts:
- Decodes Punycode (`xn--`) labels via pure-TypeScript RFC 3492 decoding.
- Identifies script families per label (Latin, Cyrillic, Greek, Devanagari, Arabic, Han, etc.).
- Flags mixed-script labels, invisible/zero-width characters, bidirectional control characters, and visually confusable characters.
- Supports legitimate single-script internationalized domain names (IDNs) without classifying all non-ASCII domains as malicious.

## 5. Detection Limitations

- CyberSentinel never probes a remote server, inspects TLS certificates, follows redirects, or renders page content.
- HTTPS does not prove legitimacy; HTTP alone does not prove malice; shortened or long URLs alone are weak contextual signals.
