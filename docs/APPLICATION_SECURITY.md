# Application Security Module (Phase 07)

## Overview

The CyberSentinel Application Security Inspector (`/scan/application`) provides defensive, non-executing assessment across five input modes:

1. **APK File Inspection (`apk-file`)**: Browser-local ZIP validation, Android Binary XML (`AndroidManifest.xml`) parsing, component & flag extraction, static certificate metadata inspection, and Web Crypto SHA-256 calculation inside an isolated Web Worker.
2. **Application Link Assessment (`install-url`)**: Structural URL analysis (WHATWG + `tldts`, Punycode, IP obfuscation, third-party APK mirror indicators) with zero remote fetching or file downloads.
3. **Permission Assessment (`permissions`)**: Contextual analysis of Android permissions, approval tiers (`normal`, `runtime-dangerous`, `special-access`, `manifest-service`), and correlated capability combinations.
4. **File Hash Reputation (`file-hash`)**: Local 64-character SHA-256 format validation and optional, consent-gated VirusTotal API v3 hash-only lookup (`POST /api/reputation/file`).
5. **Suspicious Installation Message (`install-message`)**: Detection of sideloading lures, Google Play Protect bypass instructions, remote-access requests (`AnyDesk`, `TeamViewer`), and C2 webhook patterns.

## Companion Workspaces

- **Android Permission Intelligence Explorer (`/scan/application/permissions`)**: Searchable catalog grounded in official Android `Manifest.permission` documentation, distinguishing legitimate uses from security considerations.
- **APK Static Metadata Comparison (`/scan/application/compare`)**: 100% browser-local side-by-side comparison of two APK metadata snapshots (package ID, version, SDK targets, permissions, components, certificate fingerprints, and SHA-256).

## Non-Executing Guarantee

CyberSentinel **never** downloads, installs, sandboxes, or executes APK binaries or embedded DEX/native code. Static indicators and heuristic scores (`0–100`) do not establish that an application is malware-free.
