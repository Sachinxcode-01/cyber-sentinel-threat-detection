import { describe, expect, it } from 'vitest';
import { analyzeThreat } from '@/core/detection/engine';
import { SCANNER_MAX_LENGTH } from '@/core/security/input-validation';
import { SlidingWindowRateLimiter } from '@/core/security/rate-limiter';
import { redactSensitiveText } from '@/core/security/redaction';
import { defangText, isPrivateOrInternalHost } from '@/core/security/safe-url';

describe('security controls & adversarial inputs', () => {
  it('safely handles script-like and HTML-like payloads without executing or rejecting analysis', () => {
    const xssPayload = '<script>alert("xss")</script> URGENT: Share your OTP immediately!';
    const outcome = analyzeThreat(xssPayload);
    expect(outcome.success).toBe(true);
    if (outcome.success) {
      expect(outcome.data.findings.some((f) => f.signalGroup === 'credential-solicitation')).toBe(
        true,
      );
    }
  });

  it('flags dangerous URL schemes such as javascript: and data:', () => {
    const outcome = analyzeThreat('Click here: javascript:alert(document.cookie)');
    expect(outcome.success).toBe(true);
    if (outcome.success) {
      expect(outcome.data.urlDetails[0]?.dangerousScheme).toBe(true);
      expect(outcome.data.urlDetails[0]?.rawDefanged).toContain('javascript[colon]');
    }
  });

  it('rejects empty, whitespace-only, and oversized inputs (> SCANNER_MAX_LENGTH)', () => {
    expect(analyzeThreat('   \n\t  ').success).toBe(false);
    expect(analyzeThreat('a'.repeat(SCANNER_MAX_LENGTH + 1)).success).toBe(false);
  });

  it('completes bounded analysis rapidly even on long repetitive inputs', () => {
    const repetitive = `${'urgent verify account '.repeat(400)}http://example.com`;
    const started = performance.now();
    const outcome = analyzeThreat(repetitive.slice(0, SCANNER_MAX_LENGTH));
    const elapsed = performance.now() - started;
    expect(outcome.success).toBe(true);
    expect(elapsed).toBeLessThan(500);
  });

  it('redacts sensitive OTPs, card/Aadhaar numbers, Bearer tokens, and email local parts', () => {
    const raw =
      'OTP: 849201 PIN is 4821 Aadhaar 1234 5678 9012 Bearer secretTokenXYZ123 user.name@bank.example';
    const redacted = redactSensitiveText(raw);
    expect(redacted).not.toContain('849201');
    expect(redacted).not.toContain('4821');
    expect(redacted).not.toContain('1234 5678 9012');
    expect(redacted).not.toContain('secretTokenXYZ123');
    expect(redacted).not.toContain('user.name@');
    expect(redacted).toContain('@bank.example');
    expect(redactSensitiveText('OTP signal detected for phishing')).toBe(
      'OTP signal detected for phishing',
    );
  });

  it('defangs URLs and dangerous schemes without truncating long text', () => {
    const longText = `${'a'.repeat(220)} https://evil.example/login javascript:alert(1)`;
    const defanged = defangText(longText);
    expect(defanged.length).toBeGreaterThan(220);
    expect(defanged).toContain('hxxps://evil.example/login');
    expect(defanged).not.toContain('https://evil.example/login');
    expect(defanged).toContain('javascript[colon]alert(1)');
  });

  it('identifies private/internal IPv4 and loopback hosts for SSRF protection', () => {
    expect(isPrivateOrInternalHost('127.0.0.1')).toBe(true);
    expect(isPrivateOrInternalHost('169.254.169.254')).toBe(true);
    expect(isPrivateOrInternalHost('10.0.0.5')).toBe(true);
    expect(isPrivateOrInternalHost('localhost')).toBe(true);
    expect(isPrivateOrInternalHost('93.184.216.34')).toBe(false);
  });

  it('enforces sliding-window rate limits per client key', () => {
    const limiter = new SlidingWindowRateLimiter(60_000, 2);
    expect(limiter.check('client-a', 1000).allowed).toBe(true);
    expect(limiter.check('client-a', 2000).allowed).toBe(true);
    const blocked = limiter.check('client-a', 3000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);
  });
});
