# Emergency Response Architecture (`/emergency`)

## Design & Safety Guarantees
- **Available Without Authentication:** `/emergency` is a public route accessible in Guest Mode without signing in.
- **Zero Animation Delays:** Immediate containment steps and `1930` / `cybercrime.gov.in` links render immediately with no entrance delay animations.
- **Score-Independent Decision Policy (`src/core/digital-arrest/emergency-policy.ts`):** `evaluateEmergencyPolicy` triggers emergency plans directly from active situational conditions regardless of the numerical `0–100` risk score.
- **Honest Boundaries:** CyberSentinel never claims to submit complaints automatically and never promises financial recovery.

## Supported Emergency Situations (`src/features/emergency/`)
1. `ongoing-communication` — Ongoing suspicious call, video call, or threatening chat.
2. `immediate-payment-demand` — Immediate payment, escrow, FD break, or "safe custody" demand.
3. `money-transferred` — Money already transferred (golden-hour `1930`, bank fraud desk, and `https://cybercrime.gov.in/` UTR reporting).
4. `credentials-disclosed` — OTP, PIN, password, CVV, or ID details disclosed.
5. `suspicious-app-installed` — Sideloaded APK or unknown app installed.
6. `remote-access-granted` — Screen-sharing / remote access granted (AnyDesk, TeamViewer, QuickSupport, RustDesk).

## Official Resources
- **India National Cyber Crime Helpline:** `1930` (`tel:1930`)
- **National Cyber Crime Reporting Portal:** `https://cybercrime.gov.in/`
- **Chakshu / Sanchar Saathi:** `https://sancharsaathi.gov.in/`
