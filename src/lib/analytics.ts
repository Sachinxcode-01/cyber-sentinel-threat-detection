import { CONSENT_STORAGE_KEY, useComplianceStore } from '@/stores/compliance-store';

export type AnalyticsEventName =
  | 'page_view'
  | 'web_vital'
  | 'scan_completed'
  | 'cta_clicked'
  | 'contact_submitted'
  | 'consent_updated'
  | 'landing_view'
  | 'hero_scan_clicked'
  | 'dashboard_clicked'
  | 'feature_opened'
  | 'demo_started'
  | 'demo_completed'
  | 'faq_expanded'
  | 'emergency_help_clicked'
  | 'official_resource_clicked'
  | 'registration_clicked';

export type AnalyticsMetaValue = string | number | boolean;

export function hasAnalyticsConsent(): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof navigator !== 'undefined' && navigator.doNotTrack === '1') return false;
  const state = useComplianceStore.getState();
  if (state.hydrated) {
    return state.cookiePreferences.diagnostics;
  }
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { cookiePreferences?: { diagnostics?: boolean } } | null;
    return Boolean(parsed?.cookiePreferences?.diagnostics);
  } catch {
    return false;
  }
}

function sanitizeMeta(
  meta?: Record<string, AnalyticsMetaValue | undefined>,
): Record<string, AnalyticsMetaValue> {
  if (!meta) return {};
  const cleaned: Record<string, AnalyticsMetaValue> = {};
  for (const [key, val] of Object.entries(meta)) {
    if (val === undefined) continue;
    if (!/^[a-zA-Z0-9_]{1,32}$/.test(key)) continue;
    if (typeof val === 'string') {
      cleaned[key] = val.slice(0, 64);
    } else if (typeof val === 'number' && Number.isFinite(val)) {
      cleaned[key] = val;
    } else if (typeof val === 'boolean') {
      cleaned[key] = val;
    }
  }
  return cleaned;
}

/**
 * Consent-gated, zero-PII first-party analytics tracker.
 * Emits nothing unless diagnostic/analytics consent is enabled in useComplianceStore.
 */
export function trackEvent(
  event: AnalyticsEventName,
  meta?: Record<string, AnalyticsMetaValue | undefined>,
  options?: { bypassConsentCheck?: boolean },
): void {
  if (typeof window === 'undefined') return;
  if (!options?.bypassConsentCheck && !hasAnalyticsConsent()) return;

  const payload = {
    event,
    path: window.location.pathname,
    meta: sanitizeMeta(meta),
    timestamp: new Date().toISOString(),
  };

  try {
    const body = JSON.stringify(payload);
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      navigator.sendBeacon('/api/analytics', blob);
    } else if (typeof fetch === 'function') {
      void fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
      }).catch(() => undefined);
    }

    const maybeWindow = window as Window & {
      gtag?: (...args: unknown[]) => void;
    };
    if (typeof maybeWindow.gtag === 'function') {
      maybeWindow.gtag('event', event, payload.meta);
    }
  } catch {
    // Analytics must never interrupt user workflows
  }
}
