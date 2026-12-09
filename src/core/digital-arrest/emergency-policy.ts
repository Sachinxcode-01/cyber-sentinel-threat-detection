import type { DetectionFinding } from '@/core/detection/types';
import type {
  EmergencyActionPlan,
  EmergencyDecision,
  EmergencySituationId,
  QuestionnaireResponses,
} from '@/core/digital-arrest/types';

export const EMERGENCY_SITUATION_PLANS: Record<EmergencySituationId, EmergencyActionPlan> = {
  'ongoing-communication': {
    situationId: 'ongoing-communication',
    title: 'Ongoing Suspicious Call, Video Call, or Threatening Chat',
    urgencyLevel: 'critical-emergency',
    immediateSteps: [
      'Disconnect the video or phone call immediately — real Police, CBI, ED, TRAI, or Courts never place citizens under "digital arrest".',
      'Do not stay isolated: move into a room with a trusted family member, friend, or colleague right now.',
      'Block the caller number or chat handle only after taking screenshots of the caller ID, profile, and message thread.',
    ],
    doNotDo: [
      'Do not show Aadhaar, PAN, passport, or bank cards on camera.',
      'Do not obey demands to keep the interaction secret from family or your bank.',
    ],
    evidenceToPreserve: [
      'Screenshots of the WhatsApp/Skype/Zoom/Telegram caller profile and chat messages.',
      'Caller phone numbers, date/time of call, and any fake warrant/FIR PDFs received.',
    ],
    officialNote:
      'Dial 1930 (India) or your local police helpline to verify or report impersonation calls.',
  },
  'immediate-payment-demand': {
    situationId: 'immediate-payment-demand',
    title: 'Immediate Payment, Escrow, or "Safe Custody" Demand',
    urgencyLevel: 'critical-emergency',
    immediateSteps: [
      'Stop all transfers immediately — do NOT transfer funds, break Fixed Deposits, or scan QR codes for "verification" or "bail".',
      'No government agency or RBI account accepts citizen funds for "safe custody" or "asset verification".',
      'If someone is pressuring you at a bank branch or online, tell a bank official or family member immediately.',
    ],
    doNotDo: [
      'Do not share UPI PIN, netbanking passwords, or card CVV.',
      'Do not convert savings into cryptocurrency or gift cards.',
    ],
    evidenceToPreserve: [
      'Requested UPI IDs, bank account numbers, IFSC codes, or crypto wallet addresses.',
      'Payment demand messages and any claimed case or notice reference numbers.',
    ],
    officialNote:
      'Report active extortion attempts via 1930 or https://cybercrime.gov.in/. CyberSentinel does not auto-submit complaints.',
  },
  'money-transferred': {
    situationId: 'money-transferred',
    title: 'Money Already Transferred',
    urgencyLevel: 'critical-emergency',
    immediateSteps: [
      'Dial 1930 (India National Cyber Crime Helpline) IMMEDIATELY — reporting within the golden hour gives banks the best chance to flag beneficiary accounts.',
      'Call your bank’s official fraud helpline (printed on the back of your card or official passbook) to request an urgent fraud freeze/dispute.',
      'Submit a formal complaint at https://cybercrime.gov.in/ with exact UTR/transaction reference numbers.',
    ],
    doNotDo: [
      'Do not pay any follow-up "recovery agent", "tax", or "unfreeze" fee — recovery scams target recent victims.',
      'Do not expect CyberSentinel to reverse transfers; only your bank and law enforcement can act on financial holds, and recovery cannot be guaranteed.',
    ],
    evidenceToPreserve: [
      'Bank transaction ID / UTR number, exact amount, timestamp, and beneficiary account/UPI ID.',
      'Bank SMS alerts, payment receipts, and chat/call screenshots.',
    ],
    officialNote:
      'You must personally dial 1930 and submit your complaint on https://cybercrime.gov.in/. Financial recovery depends on bank/police action and cannot be promised.',
  },
  'credentials-disclosed': {
    situationId: 'credentials-disclosed',
    title: 'Sensitive Credentials, OTP, PIN, or ID Details Disclosed',
    urgencyLevel: 'critical-emergency',
    immediateSteps: [
      'From a separate, trusted device, change your netbanking, UPI, email, and primary account passwords immediately.',
      'Call your bank’s official helpline to temporarily block debit/credit cards, UPI, or netbanking access if OTPs, PINs, or CVVs were shared.',
      'Revoke active sessions on your email and banking accounts and enable authenticator/hardware 2FA.',
    ],
    doNotDo: [
      'Do not reuse the exposed password on any other banking, email, or work account.',
      'Do not trust follow-up calls claiming to "cancel" a compromise by asking for another OTP.',
    ],
    evidenceToPreserve: [
      'Exact time credentials or identity documents were shared and which service was involved.',
      'Any phishing links, SMS sender IDs, or fake forms where details were entered.',
    ],
    officialNote:
      'If unauthorized debits appear, report immediately on 1930 and https://cybercrime.gov.in/.',
  },
  'suspicious-app-installed': {
    situationId: 'suspicious-app-installed',
    title: 'Suspicious APK or Unverified Application Installed',
    urgencyLevel: 'urgent-containment',
    immediateSteps: [
      'Turn off Wi-Fi and mobile data (enable Airplane Mode) immediately to stop potential OTP/SMS forwarding or C2 communication.',
      'Open device Settings → Apps and uninstall any recently sideloaded APK or unknown app; revoke Accessibility Service and Device Admin permissions first if uninstall is blocked.',
      'Using a separate clean device, change banking and email passwords and alert your bank if SMS/OTP permissions were granted.',
    ],
    doNotDo: [
      'Do not open banking or UPI apps on the affected device until it is cleaned or factory-reset.',
      'Do not install "cleanup" APKs sent over chat.',
    ],
    evidenceToPreserve: [
      'App name, package identifier, download URL/source chat, and SHA-256 hash if available (before uninstalling/resetting).',
      'List of permissions granted (e.g., READ_SMS, BIND_ACCESSIBILITY_SERVICE).',
    ],
    officialNote:
      'If unauthorized transactions occurred after installing the app, dial 1930 and file a complaint at https://cybercrime.gov.in/.',
  },
  'remote-access-granted': {
    situationId: 'remote-access-granted',
    title: 'Remote Access or Screen-Sharing Granted (AnyDesk / TeamViewer / QuickSupport)',
    urgencyLevel: 'critical-emergency',
    immediateSteps: [
      'Disconnect the active remote session and turn off Wi-Fi / mobile data immediately.',
      'Uninstall AnyDesk, TeamViewer, QuickSupport, RustDesk, or any screen-sharing tool the caller instructed you to install.',
      'Call your bank immediately from another phone to lock UPI/netbanking if you opened a banking app while sharing your screen.',
    ],
    doNotDo: [
      'Do not enter PINs, passwords, or OTPs while screen-sharing or remote control is active.',
      'Do not reconnect the device to the internet before confirming remote-access services are fully removed.',
    ],
    evidenceToPreserve: [
      'The 9-digit session ID or caller handle that requested remote access.',
      'Screenshots of the chat/SMS instructing you to install the remote-access tool.',
    ],
    officialNote:
      'Report attempted or completed unauthorized transfers immediately via 1930 and https://cybercrime.gov.in/.',
  },
};

export const ALL_EMERGENCY_SITUATIONS: readonly EmergencySituationId[] = [
  'ongoing-communication',
  'immediate-payment-demand',
  'money-transferred',
  'credentials-disclosed',
  'suspicious-app-installed',
  'remote-access-granted',
];

/**
 * Independent emergency decision policy: triggers immediate protective workflows
 * based on active situational conditions regardless of the numerical 0-100 risk score.
 */
export function evaluateEmergencyPolicy(params: {
  situations?: EmergencySituationId[];
  questionnaire?: QuestionnaireResponses;
  findings?: DetectionFinding[];
}): EmergencyDecision {
  const activeSet = new Set<EmergencySituationId>(params.situations ?? []);
  const q = params.questionnaire ?? {};
  const findings = params.findings ?? [];

  if (q.video_call_isolation === 'yes' || q.arrest_warrant_threat === 'yes') {
    activeSet.add('ongoing-communication');
  }
  if (q.escrow_transfer_demand === 'yes') {
    activeSet.add('immediate-payment-demand');
  }
  if (q.money_already_sent === 'yes') {
    activeSet.add('money-transferred');
  }
  if (q.remote_access_app === 'yes') {
    activeSet.add('remote-access-granted');
  }

  for (const f of findings) {
    if (f.signalGroup === 'arrest-threat' || f.signalGroup === 'coercive-isolation') {
      activeSet.add('ongoing-communication');
    }
    if (f.signalGroup === 'financial-demand' || f.signalGroup === 'financial-handle-coercion') {
      activeSet.add('immediate-payment-demand');
    }
    if (f.signalGroup === 'remote-access') {
      activeSet.add('remote-access-granted');
    }
    if (
      f.signalGroup === 'apk-installation' ||
      f.signalGroup === 'permission-combo' ||
      f.signalGroup === 'security-bypass'
    ) {
      activeSet.add('suspicious-app-installed');
    }
    if (f.signalGroup === 'credential-solicitation') {
      activeSet.add('credentials-disclosed');
    }
  }

  const activeSituations = Array.from(activeSet);
  const actionPlans = activeSituations.map((id) => EMERGENCY_SITUATION_PLANS[id]);
  const hasCriticalSituation =
    activeSituations.length > 0 &&
    actionPlans.some((p) => p.urgencyLevel === 'critical-emergency');

  const triggerEmergency = activeSituations.length > 0;
  const severity: EmergencyDecision['severity'] = hasCriticalSituation
    ? 'critical-emergency'
    : triggerEmergency
      ? 'urgent-containment'
      : 'precautionary';

  let headline = 'Precautionary Safety & Reporting Guidance';
  let summary =
    'No active emergency situation was selected, yet official reporting channels (1930 and cybercrime.gov.in) remain available whenever needed.';

  if (activeSituations.includes('money-transferred')) {
    headline = 'Immediate Financial Fraud Action Required — Dial 1930 Now';
    summary =
      'Because funds may have been transferred, contact 1930 (India) and your bank’s official fraud helpline immediately with your transaction/UTR reference.';
  } else if (triggerEmergency) {
    headline = 'Immediate Protective Action Recommended';
    summary =
      'Active coercion, payment demand, credential exposure, or device-takeover indicators are present. Follow the containment steps below right away — regardless of numerical score.';
  }

  return {
    triggerEmergency,
    severity,
    activeSituations,
    headline,
    summary,
    actionPlans,
    indiaHelpline: '1930',
    indiaPortalUrl: 'https://cybercrime.gov.in/',
    policyNotes: [
      'Emergency guidance triggers directly from active risk situations independent of any 0–100 score.',
      'CyberSentinel does not automatically file complaints with 1930 or cybercrime.gov.in and cannot promise financial recovery.',
    ],
  };
}
