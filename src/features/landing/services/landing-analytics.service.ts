import { trackEvent, type AnalyticsMetaValue } from '@/lib/analytics';

export type LandingAnalyticsEvent =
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

/**
 * Privacy-preserving landing interaction tracker.
 * Delegates strictly to consent-gated `trackEvent` with non-PII categorical metadata only.
 * Never transmits submitted text, URLs, credentials, or personal identifiers.
 */
export function trackLandingInteraction(
  event: LandingAnalyticsEvent,
  meta?: Record<string, AnalyticsMetaValue | undefined>,
): void {
  trackEvent(event, meta);
}
