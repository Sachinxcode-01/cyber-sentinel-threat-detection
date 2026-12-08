import { describe, expect, it } from 'vitest';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';
import { POST as postAnalytics } from '@/app/api/analytics/route';
import { POST as postContact } from '@/app/api/contact/route';
import { SITE_CONFIG } from '@/config/site';
import { contactFormSchema } from '@/lib/contact-schema';

describe('SEO metadata routes, contact validation, and consent analytics API', () => {
  it('generates valid robots.txt rules and sitemap URL', () => {
    const res = robots();
    expect(res.sitemap).toBe(`${SITE_CONFIG.url}/sitemap.xml`);
    expect(Array.isArray(res.rules)).toBe(true);
  });

  it('includes core workspace, contact, privacy, and terms routes in sitemap.xml', () => {
    const entries = sitemap();
    const urls = entries.map((e) => e.url);
    expect(urls).toContain(`${SITE_CONFIG.url}/dashboard`);
    expect(urls).toContain(`${SITE_CONFIG.url}/scan`);
    expect(urls).toContain(`${SITE_CONFIG.url}/scan/url`);
    expect(urls).toContain(`${SITE_CONFIG.url}/contact`);
    expect(urls).toContain(`${SITE_CONFIG.url}/privacy`);
    expect(urls).toContain(`${SITE_CONFIG.url}/terms`);
    expect(urls).not.toContain(`${SITE_CONFIG.url}/thank-you`);
  });

  it('rejects invalid contact submissions and preserves clear field-level errors', () => {
    const parsed = contactFormSchema.safeParse({
      name: 'A',
      email: 'not-an-email',
      category: 'scam-report',
      subject: 'Hi',
      message: 'Too short',
      consent: false,
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const fields = parsed.error.issues.map((i) => i.path[0]);
      expect(fields).toContain('name');
      expect(fields).toContain('email');
      expect(fields).toContain('subject');
      expect(fields).toContain('message');
      expect(fields).toContain('consent');
    }
  });

  it('accepts valid contact submission and returns a reference ID', async () => {
    const req = new Request('http://localhost/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Aarav Sharma',
        email: 'aarav@example.com',
        category: 'scam-report',
        subject: 'Fake KYC SMS campaign report',
        message: 'Received an SMS impersonating a bank requesting OTP verification on a lookalike link.',
        consent: true,
      }),
    });
    const res = await postContact(req);
    expect(res.status).toBe(201);
    const json = (await res.json()) as { success: boolean; data?: { referenceId: string } };
    expect(json.success).toBe(true);
    expect(json.data?.referenceId).toMatch(/^CS-[A-Z0-9]{6}$/);
  });

  it('validates and accepts anonymized analytics events with 202 status', async () => {
    const req = new Request('http://localhost/api/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event: 'page_view',
        path: '/dashboard',
        meta: { route: '/dashboard' },
      }),
    });
    const res = await postAnalytics(req);
    expect(res.status).toBe(202);
  });
});
