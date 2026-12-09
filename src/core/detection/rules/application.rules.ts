import type { TextRuleDefinition } from '@/core/detection/rules/rule-matcher';
import { SIGNAL_WEIGHTS } from '@/core/scoring/risk-weights';

export const APPLICATION_RULES: readonly TextRuleDefinition[] = [
  {
    ruleId: 'APP-001',
    signalGroup: 'apk-installation',
    category: 'malicious-application',
    title: 'Unsolicited APK installation indicator',
    description:
      'References a direct Android package (.apk) file, sideloading link, or installation outside an official app store. Note: an APK filename or link alone does not prove malware without binary inspection.',
    severity: 'high',
    weight: SIGNAL_WEIGHTS['apk-installation'],
    pattern:
      /\b(?:[a-z0-9_.-]+\.apk\b|install\s+(?:this\s+|the\s+)?(?:attached\s+)?apk|download\s+(?:the\s+)?apk\s+from|sideload\s+(?:the\s+)?app)\b/i,
    respectEducationalContext: true,
  },
  {
    ruleId: 'APP-002',
    signalGroup: 'security-bypass',
    category: 'malicious-application',
    title: 'Instruction to disable device security protections',
    description:
      'Asks the user to enable "Install unknown apps", turn off Google Play Protect, or bypass device security warnings.',
    severity: 'high',
    weight: SIGNAL_WEIGHTS['security-bypass'],
    pattern:
      /\b(?:allow\s+(?:install\s+)?from\s+unknown\s+sources|enable\s+unknown\s+sources|disable\s+(?:google\s+)?play\s+protect|turn\s+off\s+play\s+protect|ignore\s+(?:security|harmful\s+app)\s+warning)\b/i,
    respectEducationalContext: true,
  },
  {
    ruleId: 'APP-003',
    signalGroup: 'risky-permissions',
    category: 'malicious-application',
    title: 'High-sensitivity mobile permission indicator',
    description:
      'Mentions high-risk Android permissions (Accessibility Service, SMS reading, screen overlay, or Device Admin) commonly abused by spyware or banking trojans.',
    severity: 'high',
    weight: SIGNAL_WEIGHTS['risky-permissions'],
    pattern:
      /\b(?:BIND_ACCESSIBILITY_SERVICE|READ_SMS|RECEIVE_SMS|SEND_SMS|SYSTEM_ALERT_WINDOW|BIND_DEVICE_ADMIN|REQUEST_INSTALL_PACKAGES|grant\s+accessibility\s+(?:permission|access)|allow\s+sms\s+(?:reading|permission)|enable\s+device\s+admin)\b/i,
    respectEducationalContext: true,
  },
  {
    ruleId: 'APP-004',
    signalGroup: 'remote-access',
    category: 'malicious-application',
    title: 'Remote-access or screen-sharing tool request',
    description:
      'Instructs the user to install or share codes from AnyDesk, TeamViewer, QuickSupport, RustDesk, or screen-sharing apps.',
    severity: 'high',
    weight: SIGNAL_WEIGHTS['remote-access'],
    pattern:
      /\b(?:anydesk|teamviewer|quicksupport|rustdesk|ammyy|ultraviewer|share\s+(?:your\s+)?(?:9-digit|session)\s+code|install\s+screen\s*shar(?:e|ing)\s+app|enable\s+screen\s*shar(?:e|ing))\b/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
  {
    ruleId: 'APP-005',
    signalGroup: 'third-party-app-store',
    category: 'malicious-application',
    title: 'Third-party APK store or file-mirror distribution link',
    description:
      'References an unofficial Android app store or direct file-hosting mirror (APKPure, Aptoide, HappyMod, MediaFire, Telegram) commonly used for trojanized APKs.',
    severity: 'high',
    weight: SIGNAL_WEIGHTS['third-party-app-store'],
    pattern:
      /\b(?:apkpure|apkmirror|aptoide|happymod|uptodown|apkcombo|apkmonk|mediafire\.com|t\.me\/[^\s]+apk)\b/i,
    respectEducationalContext: true,
  },
  {
    ruleId: 'APP-006',
    signalGroup: 'c2-webhook',
    category: 'malicious-application',
    title: 'Hardcoded C2 webhook or exfiltration endpoint',
    description:
      'Contains a Telegram Bot API URL, Discord webhook, or dynamic tunnel endpoint commonly embedded in Android banking trojans to exfiltrate SMS/OTPs.',
    severity: 'critical',
    weight: SIGNAL_WEIGHTS['c2-webhook'],
    pattern:
      /(?:https?:\/\/api\.telegram\.org\/bot[^\s<>"']+|https?:\/\/(?:discord(?:app)?\.com)\/api\/webhooks\/[^\s<>"']+|https?:\/\/[^\s/]*\.(?:ngrok\.io|ngrok-free\.app|trycloudflare\.com|serveo\.net)[^\s<>"']*)/i,
  },
];
