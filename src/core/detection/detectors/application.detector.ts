import { APPLICATION_RULES } from '@/core/detection/rules/application.rules';
import { evaluateTextRules } from '@/core/detection/rules/rule-matcher';
import type { DetectionFinding, DetectorContext } from '@/core/detection/types';
import { SIGNAL_WEIGHTS } from '@/core/scoring/risk-weights';

const HIGH_RISK_ANDROID_PERMISSIONS = [
  'READ_SMS',
  'RECEIVE_SMS',
  'BIND_ACCESSIBILITY_SERVICE',
  'SYSTEM_ALERT_WINDOW',
  'REQUEST_INSTALL_PACKAGES',
  'BIND_DEVICE_ADMIN',
  'SEND_SMS',
] as const;

const SHA256_RE = /\b[a-f0-9]{64}\b/gi;
const C2_WEBHOOK_RE =
  /(?:https?:\/\/api\.telegram\.org\/bot[^\s<>"']+|https?:\/\/(?:discord(?:app)?\.com)\/api\/webhooks\/[^\s<>"']+|https?:\/\/[^\s/]*\.(?:ngrok\.io|ngrok-free\.app|trycloudflare\.com|serveo\.net)[^\s<>"']*)/gi;
const SUSPICIOUS_IP_ENDPOINT_RE =
  /\b(?:https?:\/\/)?((?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d))(?::(\d{1,5}))?(?:\/[^\s<>"']*)?/g;

function isPrivateOrLoopbackIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts as [number, number, number, number];
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  );
}

export interface ApkIndicatorsSummary {
  permissions: string[];
  c2Webhooks: string[];
  suspiciousIps: string[];
  sha256Hashes: string[];
}

export function extractApkIndicators(text: string): ApkIndicatorsSummary {
  const upper = text.toUpperCase();
  const permissions = HIGH_RISK_ANDROID_PERMISSIONS.filter((perm) => upper.includes(perm));

  const webhooks = new Set<string>();
  C2_WEBHOOK_RE.lastIndex = 0;
  let wm: RegExpExecArray | null;
  while ((wm = C2_WEBHOOK_RE.exec(text)) !== null) {
    webhooks.add(wm[0].replace(/^https?:\/\//i, (s) => s.toLowerCase().replace('http', 'hxxp')));
    if (webhooks.size >= 5) break;
  }

  const ipSet = new Set<string>();
  SUSPICIOUS_IP_ENDPOINT_RE.lastIndex = 0;
  let ipm: RegExpExecArray | null;
  while ((ipm = SUSPICIOUS_IP_ENDPOINT_RE.exec(text)) !== null) {
    const ip = ipm[1];
    if (ip && !isPrivateOrLoopbackIpv4(ip)) {
      ipSet.add(ipm[2] ? `${ip}:${ipm[2]}` : ip);
    }
    if (ipSet.size >= 5) break;
  }

  const hashSet = new Set<string>();
  SHA256_RE.lastIndex = 0;
  let hm: RegExpExecArray | null;
  while ((hm = SHA256_RE.exec(text)) !== null) {
    hashSet.add(hm[0].toLowerCase());
    if (hashSet.size >= 5) break;
  }

  return {
    permissions: [...permissions],
    c2Webhooks: Array.from(webhooks),
    suspiciousIps: Array.from(ipSet),
    sha256Hashes: Array.from(hashSet),
  };
}

export function runApplicationDetector(ctx: DetectorContext): DetectionFinding[] {
  const findings = evaluateTextRules(APPLICATION_RULES, ctx);
  if (ctx.hasEducationalContext) {
    return findings;
  }

  const indicators = extractApkIndicators(ctx.original);

  if (indicators.permissions.length >= 2) {
    const hasOtpAndTakeoverCombo =
      (indicators.permissions.includes('READ_SMS') ||
        indicators.permissions.includes('RECEIVE_SMS')) &&
      (indicators.permissions.includes('BIND_ACCESSIBILITY_SERVICE') ||
        indicators.permissions.includes('SYSTEM_ALERT_WINDOW') ||
        indicators.permissions.includes('REQUEST_INSTALL_PACKAGES'));

    const firstPerm = indicators.permissions[0];
    const permIdx = firstPerm ? ctx.original.toUpperCase().indexOf(firstPerm) : -1;

    findings.push({
      id: 'APP-COMBO-001',
      ruleId: 'APP-COMBO-001',
      signalGroup: 'permission-combo',
      category: 'malicious-application',
      title: hasOtpAndTakeoverCombo
        ? 'High-risk Android spyware / banking trojan permission combination'
        : 'Multiple sensitive Android permissions requested together',
      description: hasOtpAndTakeoverCombo
        ? `Combines ${indicators.permissions.join(' + ')}, enabling silent SMS/OTP interception, overlay phishing, or automated UI abuse.`
        : `Requests multiple sensitive device permissions (${indicators.permissions.join(', ')}).`,
      evidence: indicators.permissions.join(', '),
      severity: hasOtpAndTakeoverCombo ? 'critical' : 'high',
      weight: SIGNAL_WEIGHTS['permission-combo'],
      ...(permIdx >= 0 && firstPerm ? { startIndex: permIdx, endIndex: permIdx + firstPerm.length } : {}),
    });
  }

  if (indicators.suspiciousIps.length > 0 && (indicators.permissions.length > 0 || /\.apk\b/i.test(ctx.original))) {
    const firstIp = indicators.suspiciousIps[0];
    const ipIdx = firstIp ? ctx.original.indexOf(firstIp) : -1;

    findings.push({
      id: 'APP-IP-001',
      ruleId: 'APP-IP-001',
      signalGroup: 'c2-webhook',
      category: 'malicious-application',
      title: 'Suspicious direct IP endpoint referenced alongside APK metadata',
      description:
        'References a raw IPv4 host/port alongside APK installation or Android permissions, typical of hardcoded command-and-control (C2) servers.',
      evidence: indicators.suspiciousIps.join(', '),
      severity: 'high',
      weight: SIGNAL_WEIGHTS['c2-webhook'],
      ...(ipIdx >= 0 && firstIp ? { startIndex: ipIdx, endIndex: ipIdx + firstIp.length } : {}),
    });
  }

  return findings;
}
