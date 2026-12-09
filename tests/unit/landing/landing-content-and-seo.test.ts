import { describe, expect, it, vi } from 'vitest';
import sitemap from '@/app/sitemap';
import { POST as postAnalytics } from '@/app/api/analytics/route';
import { SITE_CONFIG } from '@/config/site';
import { RISK_LEVEL_THRESHOLDS } from '@/core/scoring/risk-levels';
import { FAQ_CATEGORIES, FAQ_ITEMS } from '@/features/landing/content/faq';
import { RISK_BAND_EXPLAINERS } from '@/features/landing/content/landing-content';
import { faqFilterSchema, landingDemoInputSchema } from '@/features/landing/schemas';
import { trackLandingInteraction } from '@/features/landing/services/landing-analytics.service';

describe('Phase 06.2 landing content, schemas, SEO, and privacy analytics', () => {
  it('derives risk explainer bands directly from centralized RISK_LEVEL_THRESHOLDS', () => {
    expect(RISK_BAND_EXPLAINERS).toHaveLength(RISK_LEVEL_THRESHOLDS.length);
    for (let i = 0; i < RISK_LEVEL_THRESHOLDS.length; i += 1) {
      expect(RISK_BAND_EXPLAINERS[i]?.level).toBe(RISK_LEVEL_THRESHOLDS[i]?.meta.level);
      expect(RISK_BAND_EXPLAINERS[i]?.rangeLabel).toBe(RISK_LEVEL_THRESHOLDS[i]?.meta.rangeLabel);
    }
  });

  it('validates demo and FAQ filter inputs strictly with Zod schemas', () => {
    expect(landingDemoInputSchema.safeParse({ content: 'ab', mode: 'unified' }).success).toBe(
      false,
    );
    expect(
      landingDemoInputSchema.safeParse({
        content: 'https://sbi-kyc.paypa1-verify.example/auth/login',
        mode: 'url',
      }).success,
    ).toBe(true);
    expect(faqFilterSchema.safeParse({ category: 'Privacy', query: 'storage' }).success).toBe(true);
  });

  it('includes the root landing page in sitemap.xml alongside /dashboard', () => {
    const urls = sitemap().map((e) => e.url);
    expect(urls).toContain(`${SITE_CONFIG.url}/`);
    expect(urls).toContain(`${SITE_CONFIG.url}/dashboard`);
  });

  it('covers all FAQ categories with non-empty answers', () => {
    const nonAllCategories = FAQ_CATEGORIES.filter((c) => c !== 'All');
    for (const cat of nonAllCategories) {
      expect(FAQ_ITEMS.some((item) => item.category === cat)).toBe(true);
    }
    for (const item of FAQ_ITEMS) {
      expect(item.question.trim().length).toBeGreaterThan(5);
      expect(item.answer.trim().length).toBeGreaterThan(20);
    }
  });

  it('accepts landing interaction events in /api/analytics and stays consent-gated client-side', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    trackLandingInteraction('hero_scan_clicked', { source: 'test' });
    // Consent defaults to false in fresh environment, so zero network call should fire
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();

    const res = await postAnalytics(
      new Request('http://localhost/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'demo_completed',
          path: '/',
          meta: { riskLevel: 'high', inputType: 'url' },
        }),
      }),
    );
    expect(res.status).toBe(202);
  });
});
