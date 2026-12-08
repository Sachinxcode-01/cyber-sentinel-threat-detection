# Design Skills & Animation Tooling (Phase 02 & Phase 03)

## Absolute Design Lock

The Phase 01 dashboard design (referenced against [Cyber Defense Dashboard Design — Juice Lab](https://dribbble.com/shots/27622883-Cyber-Defense-Dashboard-Design)) remains the visual source of truth. All Phase 02 and Phase 03 components strictly inherit `src/styles/tokens.css`, `typography.css`, and `animations.css` without changing the color palette (`#020607` canvas, `#19C0BA` / `#37E5DB` turquoise accents, `#0B1113` surfaces, `#1C292B` borders) or core dashboard geometry.

## Installed & Verified Tools

| Tool / Skill | Status | Version / Scope | Purpose & Verification |
|---|---|---|---|
| **UI/UX Pro Max** (`uipro init --ai antigravity`) | **Installed & Verified** | CLI `2.15.0` / Skill `2.5.0` in `.agents/skills/` | Queried for accessible live regions, inline validation, gauge accessibility, accessible consent dialogs, responsive tables, compact `<button aria-pressed>` anatomy controls, and GSAP `prefers-reduced-motion` patterns via Python 3.10.11. |
| **GSAP & @gsap/react** | **Installed & Verified** | `gsap@3.15.1`, `@gsap/react@2.1.2` | Used for scoped `useGSAP` animations on `RiskGauge`, `ScanProgress`, `ThreatScannerBar` focus ring, `ScanReportView`, `UrlAnatomy`, and `UrlReport` entrance choreography with `gsap.matchMedia('(prefers-reduced-motion: reduce)')`. |
| **21st.dev CLI** (`npx @21st-dev/cli`) | **Installed (CLI & Claude/Cursor/Codex skills)** | Skills installed/updated for `claude`, `cursor`, `codex`; deterministic `21st review` ran cleanly | Used `21st review` to audit `ThreatScannerBar.tsx`, identifying and resolving a `focus-outline-none` accessibility issue on the scanner textarea. |
| **Taste Skill** (`Leonxlnx/taste-skill`) | **Blocked by Host TLS Policy (Documented Limitation)** | N/A | `npx skills add Leonxlnx/taste-skill` failed with `schannel: SEC_E_UNTRUSTED_ROOT (0x80090325)` during GitHub HTTPS clone. Per security rules, TLS verification was **not** disabled. Core principles (anti-AI-slop, restrained hierarchy, reference-anchored visual fidelity) were applied manually. |
| **Hallmark** (`nutlope/hallmark`) | **Blocked by Host TLS Policy (Documented Limitation)** | N/A | `npx skills add nutlope/hallmark -g` failed with the same `schannel: SEC_E_UNTRUSTED_ROOT (0x80090325)` on GitHub HTTPS clone. Concise, plain-language microcopy and elimination of decorative clutter were enforced manually. |

## Secure 21st.dev MCP Configuration (Template Without Credentials)

21st.dev MCP is a **development-time** component discovery tool only—user-submitted messages and URLs are never sent to 21st.dev or any external AI service at runtime.

To configure 21st.dev MCP locally without committing secrets, add it to `~/.gemini/config/mcp_config.json` using a secret-managed token:

```json
{
  "mcpServers": {
    "21st": {
      "url": "https://21st.dev/api/mcp",
      "headers": {
        "x-api-key": "${TWENTYFIRST_API_KEY}"
      }
    }
  }
}
```

Never place real API keys in repository files, `NEXT_PUBLIC_*` environment variables, client bundles, or documentation.
