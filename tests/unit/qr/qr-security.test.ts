import { describe, expect, it } from 'vitest';
import { classifyPayload, maskSensitiveValue, assertPayloadWithinLimit } from '@/core/qr/payload-classifier';
import { parseUpiPayload, describeUpiForDisplay } from '@/core/qr/upi-parser';
import { assessScheme, extractScheme } from '@/core/qr/dangerous-scheme-detector';
import { parseWifiPayload, parseContactPayload, parseSimpleActionPayload } from '@/core/qr/payload-parser';
import { analyzeQrPayload } from '@/core/qr/qr-analyzer';
import { scoreQrFindings } from '@/services/visual-analysis/qr-analysis.service';

describe('QR payload classifier', () => {
  it('classifies supported payload types', () => {
    expect(classifyPayload('https://example.com/login').type).toBe('url');
    expect(classifyPayload('upi://pay?pa=a@okaxis&am=10').type).toBe('upi-payment');
    expect(classifyPayload('WIFI:S:Home;T:WPA;P:secret;;').type).toBe('wifi');
    expect(classifyPayload('tel:+919876543210').type).toBe('telephone');
    expect(classifyPayload('mailto:a@b.com').type).toBe('email');
    expect(classifyPayload('SMSTO:+919876543210:hello').type).toBe('sms');
    expect(classifyPayload('myapp://open/dashboard').type).toBe('application-deep-link');
    expect(classifyPayload('just some text').type).toBe('plain-text');
    expect(classifyPayload('').type).toBe('unknown');
  });

  it('marks action-oriented payloads inert, never executable', () => {
    expect(classifyPayload('upi://pay?pa=a@okaxis').isActionOriented).toBe(true);
    expect(classifyPayload('plain note').isActionOriented).toBe(false);
  });

  it('enforces payload size limits and masking', () => {
    expect(assertPayloadWithinLimit('x'.repeat(5000)).ok).toBe(false);
    expect(assertPayloadWithinLimit('short').ok).toBe(true);
    expect(maskSensitiveValue('password123', 'wifi-password')).toContain('hidden');
    expect(maskSensitiveValue('user.name@bank.example', 'email')).not.toContain('user.name');
  });
});

describe('UPI parser', () => {
  it('extracts reported fields without claiming verification', () => {
    const parsed = parseUpiPayload(
      'upi://pay?pa=merchant@okaxis&pn=Example%20Store&am=499.00&cu=INR&tr=TXN123&tn=Order%20payment',
    );
    expect(parsed.isWellFormed).toBe(true);
    expect(parsed.info.payeeName).toBe('Example Store');
    expect(parsed.info.amount).toBe(499);
    expect(parsed.info.currency).toBe('INR');
    expect(parsed.info.limitations.join(' ')).toContain('NOT independently verified');
  });

  it('flags malformed payloads and masks the payee address', () => {
    const parsed = parseUpiPayload('upi://pay?am=abc');
    expect(parsed.isWellFormed).toBe(false);
    const display = describeUpiForDisplay(
      parseUpiPayload('upi://pay?pa=someone@okaxis&am=10').info,
    );
    expect(display.payeeAddressMasked).toContain('•••');
    expect(display.payeeAddressMasked).not.toContain('someone');
  });
});

describe('dangerous scheme detector', () => {
  it('flags executable and app-launch schemes', () => {
    expect(assessScheme('javascript:alert(1)').isDangerous).toBe(true);
    expect(assessScheme('javascript:alert(1)').severity).toBe('critical');
    expect(assessScheme('data:text/html;base64,PHNjcmlwdD4=').isDangerous).toBe(true);
    expect(assessScheme('intent://scan#Intent;scheme=zxing;end').isDangerous).toBe(true);
    expect(assessScheme('https://example.com').isDangerous).toBe(false);
    expect(extractScheme('HTTPS://example.com')).toBe('https');
  });
});

describe('structured payload parsers', () => {
  it('masks Wi-Fi passwords', () => {
    const wifi = parseWifiPayload('WIFI:S:HomeNet;T:WPA;P:hunter2secret;;');
    expect(wifi?.ssid).toBe('HomeNet');
    expect(wifi?.passwordMasked).toContain('hidden');
    expect(wifi?.passwordMasked).not.toContain('hunter2');
  });

  it('masks contact identifiers', () => {
    const contact = parseContactPayload(
      'BEGIN:VCARD\nVERSION:3.0\nFN:Jane Example\nTEL:+919876543210\nEMAIL:jane@example.com\nEND:VCARD',
    );
    expect(contact?.name).toBe('Jane Example');
    expect(contact?.maskedIdentifiers.join(' ')).not.toContain('9876543210');
  });

  it('masks telephone and SMS targets', () => {
    expect(parseSimpleActionPayload('tel:+919876543210', 'telephone')?.maskedValue).toBe('•••3210');
    const sms = parseSimpleActionPayload('SMSTO:+919876543210:Your OTP is 1234', 'sms');
    expect(sms?.maskedValue).toBe('•••3210');
  });
});

describe('QR analyzer integration with scoring', () => {
  it('produces findings for dangerous schemes through the shared signal group', () => {
    const a = analyzeQrPayload('javascript:alert(document.cookie)');
    expect(a.findings.some((f) => f.signalGroup === 'dangerous-url-scheme')).toBe(true);
  });

  it('analyzes URL payloads via the Phase 03 structural analyzer', () => {
    const a = analyzeQrPayload('https://sbi-kyc-verify.example/login?otp=123456');
    expect(a.payloadType).toBe('url');
    expect(a.urlAnalysis).toBeDefined();
    expect(a.limitations.join(' ')).toContain('never visited');
  });

  it('flags refund-lure UPI notes as financial fraud signals', () => {
    const a = analyzeQrPayload('upi://pay?pa=scam@okaxis&pn=Refund%20Desk&am=1&tn=Get%20refund%20credit');
    expect(a.payloadType).toBe('upi-payment');
    expect(a.findings.some((f) => f.signalGroup === 'unsolicited-lure')).toBe(true);
  });

  it('scores through the centralized engine without a parallel risk scale', () => {
    const a = analyzeQrPayload('javascript:void(0)');
    const scan = scoreQrFindings(a.findings, a.limitations, new Date().toISOString());
    expect(scan.riskScore).toBeGreaterThan(0);
    expect(scan.riskScore).toBeLessThanOrEqual(100);
    expect(scan.engineVersion).toBeDefined();
  });

  it('does not treat a benign plain-text QR as high risk', () => {
    const a = analyzeQrPayload('Just a meeting note: room 204, bring ID.');
    const scan = scoreQrFindings(a.findings, a.limitations, new Date().toISOString());
    expect(scan.riskScore).toBe(0);
    expect(scan.riskLevel).toBe('low');
  });
});
