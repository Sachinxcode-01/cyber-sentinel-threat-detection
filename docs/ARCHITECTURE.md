# CyberSentinel Architecture (Phase 01)

## Layer Boundaries

1. **`src/app/` (Next.js App Router):**
   - Route group `(workspace)` wraps all dashboard and tool views with `<WorkspaceShell />`.
   - Server Components by default for route shells (`dashboard/page.tsx`, `scan/**/page.tsx`, `awareness/page.tsx`, `emergency/page.tsx`, etc.); Client Components isolated to interactive UI (`OperationsCenterDashboard`, `CyberGlobe`, charts, scanner input).
2. **`src/components/`:**
   - `branding/`: Original SVG mark (`CyberSentinelLogo`).
   - `layout/` & `navigation/`: `WorkspaceShell`, `AppHeader`, `AppSidebar`, `WorkspacePlaceholder`.
   - `globe/`: Lazy-loaded (`next/dynamic`, `ssr: false`) Three.js / R3F globe, GLSL shaders, geodesic math, and static SVG fallback.
   - `charts/`: Recharts (`ThreatDetectionTrendChart`) and custom interactive SVG visualizations (`ScamActivityChart`, `RiskAssessmentRadar`, `DetectionSequenceChart`).
   - `scanner/`: `ThreatScannerBar` and `ScannerWorkspace`.
3. **`src/core/`:**
   - `security/input-sanitizer.ts`: Control/bidi character stripping, URL defanging (`hxxps://`), safe external URL checking.
   - `detection/scanner-schema.ts`: Strict Zod input validation and local format classification (`url` | `message` | `application-info`).
4. **`src/data/` & `src/providers/`:**
   - `dashboard-data.ts` + `DashboardDataProvider`: Swappable data provider cleanly separating UI components from the Phase 01 illustrative sample dataset and production empty state.
5. **`src/stores/`:**
   - `workspace-store.ts`: Minimal Zustand store holding filter selections (`dataMode`, `region`, `category`, `timeRange`, `searchQuery`).

## Planned Phase 02+ Integration Points

- Replace the local Phase 01 notice in `validateScannerSubmission` / API route handlers with the actual explainable threat scoring pipeline.
- Feed live aggregated telemetry into `DashboardDataProvider` without altering chart or card component interfaces.
