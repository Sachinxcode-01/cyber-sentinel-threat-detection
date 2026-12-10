# APK Static Inspection Architecture

## Processing Pipeline

1. **Pre-Validation (`validateApkFileMetadata`)**: Enforces `.apk` extension, allowed MIME types, non-empty size, and configurable `50 MiB` (`ARCHIVE_LIMITS.maxApkFileBytes`) ceiling before reading archive bytes.
2. **Bounded ZIP Central Directory Parsing (`validateAndExtractApkArchive`)**:
   - Verifies `PK\x03\x04` / `PK\x05\x06` signatures (rejecting PE `MZ`, ELF, or plaintext files).
   - Rejects Zip64 archives exceeding limits, multi-disk archives, truncated headers, path traversal (`..`, absolute/drive paths, null bytes), and duplicate security-sensitive entries.
   - Caps entry count (`20,000`), cumulative declared uncompressed size (`256 MiB`), compression ratio (`100:1`), and total inflated bytes (`24 MiB`).
   - Detects nested archives (`.apk`, `.zip`, `.jar`, etc.) without extracting them.
   - Uses bounded streaming `fflate.Inflate` on `AndroidManifest.xml`, optional `resources.arsc`, and `META-INF/*.RSA|*.DSA|*.EC` only.
3. **Android Binary XML Parsing (`parseAndroidBinaryManifest`)**:
   - Parses `RES_XML_TYPE` (`0x0003`) chunks, UTF-8/UTF-16LE string pools, resource ID maps, and element/attribute tables under node (`10,000`) and depth (`64`) caps.
   - Resolves `@0x7f...` app labels from bounded `resources.arsc` (`<= 12 MiB`) when present; marks unresolved references explicitly as unavailable rather than inventing labels.
4. **Static Certificate Metadata (`inspectApkCertificates`)**:
   - Parses X.509 DER certificates from JAR v1 PKCS#7 blocks and APK Signing Block v2/v3 (`APK Sig Block 42`).
   - Always reports `Metadata inspected only` (never claims cryptographic verification without full archive digest/Merkle verification).
5. **Web Worker Isolation (`src/workers/apk-inspection.worker.ts`)**:
   - Transfers the `ArrayBuffer` to a Web Worker, supports cancellation (`worker.terminate()`), enforces a `15s` processing timeout, and releases buffer references immediately upon completion or cancellation.

## Known Limitations

- Encrypted manifests, obfuscated/non-standard AXML chunks, and `resources.arsc` files larger than `12 MiB` can result in partial metadata or unresolved labels.
- Static inspection cannot observe dynamic code loading, native `.so` runtime behavior, or user-granted runtime permissions.
