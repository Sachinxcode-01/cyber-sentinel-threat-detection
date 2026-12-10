import { describe, expect, it } from 'vitest';
import { validateImageBytes, sniffImageMime } from '@/core/image/image-validator';
import { classifyPayload, assertPayloadWithinLimit, maskSensitiveValue } from '@/core/qr/payload-classifier';
import { assessScheme } from '@/core/qr/dangerous-scheme-detector';
import { analyzeQrPayload } from '@/core/qr/qr-analyzer';
import { parseWifiPayload } from '@/core/qr/payload-parser';
import { buildSanitizedVisualReportPayload } from '@/lib/export-report';
import { analyzeThreat } from '@/core/detection/engine';
import { scoreQrFindings } from '@/services/visual-analysis/qr-analysis.service';
import { normalizeOcrText } from '@/core/ocr/text-normalizer';

describe('visual-processing security regressions', () => {
  it('rejects SVG (script-capable) and executable signatures', () => {
    const svg = new TextEncoder().encode(
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    );
    expect(sniffImageMime(svg)).toBeNull();
    expect(validateImageBytes(svg, 'image/svg+xml').success).toBe(false);
    const mz = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00]);
    expect(validateImageBytes(mz, 'image/png').success).toBe(false);
  });

  it('rejects mismatched declared type vs signature (disguised files)', () => {
    const png = new Uint8Array(24);
    png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(validateImageBytes(png, 'image/jpeg').success).toBe(false);
  });

  it('bounds resource use: oversized files and pixel bombs rejected before decode', () => {
    const zipBombHeader = new Uint8Array(24);
    zipBombHeader.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const view = new DataView(zipBombHeader.buffer);
    view.setUint32(16, 12000, false);
    view.setUint32(20, 12000, false);
    const result = validateImageBytes(zipBombHeader, 'image/png');
    expect(result.success).toBe(false);
  });

  it('flags every executable QR scheme and keeps payloads inert', () => {
    for (const payload of [
      'javascript:alert(document.cookie)',
      'data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==',
      'vbscript:msgbox(1)',
      'file:///etc/passwd',
      'intent://evil#Intent;scheme=https;end',
    ]) {
      const a = analyzeQrPayload(payload);
      expect(a.findings.some((f) => f.signalGroup === 'dangerous-url-scheme')).toBe(true);
      const scan = scoreQrFindings(a.findings, a.limitations, new Date().toISOString());
      expect(scan.riskScore).toBeGreaterThanOrEqual(25);
    }
  });

  it('never treats structure-only QR payloads as executable links in exports', () => {
    const outcome = analyzeThreat('Check https://sbi-kyc.example/verify and share OTP urgently');
    expect(outcome.success).toBe(true);
    if (!outcome.success) return;
    const payload = buildSanitizedVisualReportPayload(outcome.data, {
      mode: 'QR Image',
      qrPayloadType: 'url',
    });
    const urls = payload.extractedUrlsDefanged as string[];
    for (const u of urls) {
      expect(u).not.toMatch(/^https?:\/\//);
    }
    expect(JSON.stringify(payload)).not.toContain('Check https://sbi-kyc');
  });

  it('masks Wi-Fi passwords and private identifiers by default', () => {
    const wifi = parseWifiPayload('WIFI:S:CoffeeShop;T:WPA;P:correcthorsebatterystaple;;');
    expect(wifi?.passwordMasked).not.toContain('correcthorse');
    expect(maskSensitiveValue('+919876543210', 'phone')).toBe('•••3210');
    expect(maskSensitiveValue('jane.doe@example.com', 'email')).not.toContain('jane.doe');
  });

  it('rejects oversized QR payloads from further processing', () => {
    expect(assertPayloadWithinLimit('A'.repeat(8192)).ok).toBe(false);
  });

  it('rendered OCR text cannot inject markup into evidence rendering pipeline', () => {
    // The normalizer preserves text as data; React escapes it at render.
    // Here we assert script-like content survives only as inert text and the
    // detection engine still treats it as suspicious credential solicitation.
    const normalized = normalizeOcrText('<script>alert("xss")</script> share your OTP now');
    expect(normalized.text).toContain('<script>');
    const outcome = analyzeThreat(normalized.text);
    expect(outcome.success).toBe(true);
    if (!outcome.success) return;
    expect(outcome.data.findings.length).toBeGreaterThan(0);
  });

  it('classifies payment deep links as action-oriented but inert', () => {
    const c = classifyPayload('upi://pay?pa=attacker@okaxis&am=99999&tn=Refund');
    expect(c.type).toBe('upi-payment');
    expect(c.isActionOriented).toBe(true);
    expect(c.displayValue).not.toContain('upi://');
  });

  it('scheme assessment never marks http(s) as dangerous', () => {
    expect(assessScheme('https://example.com/path?q=1').isDangerous).toBe(false);
    expect(assessScheme('http://example.com').isDangerous).toBe(false);
  });
});
