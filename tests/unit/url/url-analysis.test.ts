import { describe, expect, it } from 'vitest';
import { analyzeThreat } from '@/core/detection/engine';
import {
  buildHostSuffixPathPrefixExpressions,
  canonicalizeUrlForLookup,
} from '@/core/url/canonicalization';
import { inspectIpAndInternalHost } from '@/core/url/ip-address-inspector';
import { parseUrlComponents } from '@/core/url/parser';
import { analyzeUrlStructure } from '@/core/url/structural-analyzer';
import { decodePunycodeLabel, inspectUnicodeHostname } from '@/core/url/unicode-inspector';
import benignUrls from '../../fixtures/benign-urls.json';
import unicodeUrls from '../../fixtures/unicode-urls.json';

describe('URL parsing, canonicalization, IP classification, Unicode, and brand heuristics', () => {
  it('extracts WHATWG + tldts components and redacts sensitive query values without altering original input', () => {
    const raw = 'https://secure-login.example.com/verify?session=secret9999&tab=security#top';
    const parsed = parseUrlComponents(raw);

    expect(parsed.valid).toBe(true);
    expect(parsed.originalInput).toBe(raw);
    expect(parsed.defangedUrl).toBe(
      'hxxps://secure-login.example.com/verify?session=secret9999&tab=security#top',
    );
    expect(parsed.protocol).toBe('https:');
    expect(parsed.subdomain).toBe('secure-login');
    expect(parsed.registrableDomain).toBe('example.com');
    expect(parsed.publicSuffix).toBe('com');
    expect(parsed.path).toBe('/verify');
    expect(parsed.hasFragment).toBe(true);
    expect(parsed.queryParamNames).toEqual(['session', 'tab']);
    expect(parsed.redactedQueryParams).toEqual([
      { key: 'session', value: '[REDACTED]', redacted: true },
      { key: 'tab', value: 'security', redacted: false },
    ]);
  });

  it('keeps benign and unfamiliar neutral domains at low risk without false positives', () => {
    for (const item of benignUrls) {
      const outcome = analyzeThreat(item.url, { mode: 'url', inputType: 'url' });
      expect(outcome.success).toBe(true);
      if (outcome.success) {
        expect(outcome.data.riskScore).toBeLessThanOrEqual(item.expectedMaxRisk);
      }
    }
  });

  it('classifies standard, private, cloud metadata, IPv6, and alternate IP representations', () => {
    expect(inspectIpAndInternalHost('127.0.0.1').classification).toBe('loopback');
    expect(inspectIpAndInternalHost('2130706433').canonicalIp).toBe('127.0.0.1');
    expect(inspectIpAndInternalHost('2130706433').isAlternateRepresentation).toBe(true);
    expect(inspectIpAndInternalHost('0x7f000001').canonicalIp).toBe('127.0.0.1');
    expect(inspectIpAndInternalHost('0177.0.0.1').canonicalIp).toBe('127.0.0.1');
    expect(inspectIpAndInternalHost('127.1').canonicalIp).toBe('127.0.0.1');
    expect(inspectIpAndInternalHost('169.254.169.254').classification).toBe('cloud-metadata');
    expect(inspectIpAndInternalHost('10.12.0.5').classification).toBe('private-rfc1918');
    expect(inspectIpAndInternalHost('[::1]').classification).toBe('loopback');
    expect(inspectIpAndInternalHost('[::ffff:127.0.0.1]').classification).toBe('loopback');
    expect(inspectIpAndInternalHost('[fd00:ec2::254]').classification).toBe('cloud-metadata');
    expect(inspectIpAndInternalHost('93.184.216.34').classification).toBe('public');
    expect(inspectIpAndInternalHost('93.184.216.34').isInternalOrRestricted).toBe(false);
  });

  it('detects mixed-script and confusable Unicode hostnames while supporting legitimate single-script IDNs', () => {
    // Mixed-script xn--pple-43d.example decodes to Cyrillic а + Latin pple
    const decoded = decodePunycodeLabel('xn--pple-43d');
    expect(decoded).toContain('\u0430');

    for (const fixture of unicodeUrls) {
      const analysis = analyzeUrlStructure(fixture.url);
      const isHomographFlagged =
        analysis.unicodeInfo.hasMixedScriptLabels ||
        analysis.unicodeInfo.confusableMatches.length > 0;
      expect(isHomographFlagged).toBe(fixture.expectMixedOrConfusable);
    }

    // Legitimate single-script IDN must not be classified as mixed-script homograph
    const idnInfo = inspectUnicodeHostname('xn--i1b6b1a6a2e.example');
    expect(idnInfo.isPunycode).toBe(true);
    expect(idnInfo.hasMixedScriptLabels).toBe(false);
    expect(idnInfo.confusableMatches).toHaveLength(0);
  });

  it('detects brand impersonation in subdomains and lookalikes while recognizing verified official domains', () => {
    const spoofedSub = analyzeUrlStructure('https://sbi.verify-kyc.account-help.example/login');
    expect(spoofedSub.brandInfo.isOfficialVerifiedDomain).toBe(false);
    expect(spoofedSub.brandInfo.matches[0]?.matchType).toBe('subdomain');
    expect(spoofedSub.brandInfo.matches[0]?.brand).toBe('sbi');

    const official = analyzeUrlStructure('https://www.onlinesbi.sbi/personal');
    expect(official.brandInfo.isOfficialVerifiedDomain).toBe(true);
    expect(official.brandInfo.matches).toHaveLength(0);
  });

  it('distinguishes strong, moderate, and weak structural indicators', () => {
    const shortenerOnly = analyzeUrlStructure('https://bit.ly/3abcXYZ');
    expect(shortenerOnly.isShortener).toBe(true);
    expect(shortenerOnly.indicators[0]?.strength).toBe('weak');

    const redirectAndPort = analyzeUrlStructure('http://portal.example:8443/auth?redirect=https://dest.example');
    expect(redirectAndPort.indicators.some((i) => i.strength === 'moderate')).toBe(true);

    const credsAndApk = analyzeUrlStructure('https://trusted.com@evil.example/app.apk');
    expect(credsAndApk.indicators.some((i) => i.strength === 'strong')).toBe(true);
  });

  it('canonicalizes URLs and generates bounded Safe Browsing v5 host-suffix/path-prefix expressions', () => {
    const canon = canonicalizeUrlForLookup('HTTPS://A.B.C.Example.COM/dir/../login/?k=1#frag');
    expect(canon?.canonicalUrl).toBe('https://a.b.c.example.com/login/?k=1');

    const exprs = buildHostSuffixPathPrefixExpressions(
      'https://a.b.c.example.com/one/two/page.html?id=42',
    );
    expect(exprs.length).toBeGreaterThan(0);
    expect(exprs.length).toBeLessThanOrEqual(30);
    expect(exprs).toContain('a.b.c.example.com/one/two/page.html?id=42');
    expect(exprs).toContain('example.com/');
  });
});
