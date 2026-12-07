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
      /\b(?:BIND_ACCESSIBILITY_SERVICE|READ_SMS|RECEIVE_SMS|SYSTEM_ALERT_WINDOW|BIND_DEVICE_ADMIN|REQUEST_INSTALL_PACKAGES|grant\s+accessibility\s+(?:permission|access)|allow\s+sms\s+(?:reading|permission)|enable\s+device\s+admin)\b/i,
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
];
