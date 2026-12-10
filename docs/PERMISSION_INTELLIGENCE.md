# Android Permission Intelligence Methodology

## Official Reference & Registry

Permission definitions in `src/data/application-security/android-permissions.json` are structured after [Android Manifest.permission](https://developer.android.com/reference/android/Manifest.permission) across 16 categories (`network`, `storage-media`, `camera`, `microphone`, `contacts`, `sms`, `location`, `phone`, `notifications`, `background`, `bluetooth`, `app-install`, `accessibility`, `device-admin`, `overlay`, `other`).

## Capability Distinctions

CyberSentinel distinguishes:
- **Normal permissions** (e.g., `INTERNET`, `ACCESS_NETWORK_STATE`) — granted automatically at install time.
- **Runtime dangerous permissions** (e.g., `READ_SMS`, `CAMERA`, `ACCESS_FINE_LOCATION`) — require explicit runtime user approval.
- **Special App Access** (e.g., `SYSTEM_ALERT_WINDOW`, `REQUEST_INSTALL_PACKAGES`, `MANAGE_EXTERNAL_STORAGE`) — gated behind dedicated Android Special App Access settings.
- **Manifest-declared services** (e.g., `BIND_ACCESSIBILITY_SERVICE`, `BIND_DEVICE_ADMIN`, `BIND_NOTIFICATION_LISTENER_SERVICE`) — require explicit user activation in Accessibility / Device Admin / Notification settings.

## Contextual Combination Analysis

Requested permissions alone never produce an automatic malware verdict. Correlated capability combinations (`src/data/application-security/permission-combinations.json`) evaluate:
- Sensitive communications (`READ_SMS`, `RECEIVE_SMS`, `BIND_NOTIFICATION_LISTENER_SERVICE`) + `INTERNET`
- Broad UI interaction/overlay (`BIND_ACCESSIBILITY_SERVICE`, `SYSTEM_ALERT_WINDOW`) + sensitive data or `QUERY_ALL_PACKAGES`
- Device management / package installation (`BIND_DEVICE_ADMIN`, `REQUEST_INSTALL_PACKAGES`) + background persistence or untrusted sideloading source

Every combination surfaces legitimate possibilities (such as password managers, accessibility tools, or enterprise MDM) alongside risk explanations.
