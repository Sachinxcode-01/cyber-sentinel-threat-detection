import type { AssistantPageContextMeta } from '@/features/ai-assistant/types/assistant-window.types';

/**
 * Controlled route-to-context mapper.
 * Never reads live DOM inputs, form textareas, or raw unsubmitted scanner text.
 */
export function resolveAssistantPageContext(pathname: string | null | undefined): AssistantPageContextMeta {
  const path = pathname || '/';

  if (path === '/') {
    return {
      pathname: '/',
      pageTitle: 'CyberSentinel Landing',
      section: 'Platform Overview',
      summary: 'Public overview of local-first threat scanning, URL safety, and scam awareness.',
      suggestedPrompts: [
        'How does CyberSentinel analyze suspicious messages privately?',
        'What is a Digital Arrest scam and how do I spot it?',
      ],
    };
  }

  if (path === '/dashboard') {
    return {
      pathname: '/dashboard',
      pageTitle: 'Operations Center Dashboard',
      section: 'Analytics & Telemetry',
      summary: 'Live threat telemetry, risk vector radar, and session assessment overview.',
      suggestedPrompts: [
        'Explain the metrics and risk vectors on this dashboard.',
        'What is the difference between Live Session and Sample Data mode?',
      ],
    };
  }

  if (path === '/scan/url') {
    return {
      pathname: '/scan/url',
      pageTitle: 'Deceptive URL Scanner',
      section: 'URL Security',
      summary: 'Zero-fetch URL structural analysis, Punycode homographs, and brand lookalike checks.',
      suggestedPrompts: [
        'Explain URL risk indicators like Punycode and lookalike domains.',
        'How can I check if a shortened link is safe without opening it?',
      ],
    };
  }

  if (path === '/scan/phishing' || path === '/scan/email' || path === '/scan/sms' || path === '/scan/whatsapp') {
    return {
      pathname: path,
      pageTitle:
        path === '/scan/email'
          ? 'Email Security Scanner'
          : path === '/scan/sms'
            ? 'SMS Fraud Detector'
            : path === '/scan/whatsapp'
              ? 'WhatsApp & Messaging Security'
              : 'Phishing Detection Workspace',
      section: 'Communication Scanners',
      summary: 'Inspection of credential solicitation, SPF/DKIM/DMARC provenance, smishing, and chat lures.',
      suggestedPrompts: [
        'Explain what makes a suspicious message high risk for phishing.',
        'How do I verify SPF/DKIM/DMARC and Reply-To mismatches safely?',
      ],
    };
  }

  if (path === '/scan/digital-arrest') {
    return {
      pathname: '/scan/digital-arrest',
      pageTitle: 'Digital Arrest Scam Checker',
      section: 'Authority Coercion Defense',
      summary: 'Evaluation of police/CBI/ED/customs video-call impersonation and isolation tactics.',
      suggestedPrompts: [
        'Someone claiming to be CBI/Police is on a video call demanding verification transfer. What should I do?',
        'What are the immediate steps for a digital arrest scam?',
      ],
    };
  }

  if (path.startsWith('/scan/application')) {
    return {
      pathname: path,
      pageTitle: 'Application Security & APK Inspector',
      section: 'Mobile App Security',
      summary: 'Local APK manifest inspection, dangerous Android permission combinations, and SHA-256 checks.',
      suggestedPrompts: [
        'Explain why BIND_ACCESSIBILITY_SERVICE and READ_SMS together are dangerous.',
        'Why should I avoid sideloaded APK files sent over WhatsApp?',
      ],
    };
  }

  if (path.startsWith('/scan')) {
    return {
      pathname: path,
      pageTitle: 'Unified Threat Scanner',
      section: 'Threat Scanners',
      summary: 'Auto-classifying local deterministic threat assessment workspace.',
      suggestedPrompts: [
        'Explain how the unified risk score (0-100) is calculated.',
        'What immediate actions should I take for a high-risk scan?',
      ],
    };
  }

  if (path === '/intelligence') {
    return {
      pathname: '/intelligence',
      pageTitle: 'Threat Intelligence',
      section: 'Reputation Providers',
      summary: 'Status of configured threat intelligence providers and consented hash-prefix/URL lookups.',
      suggestedPrompts: [
        'How do consented URL reputation lookups preserve privacy?',
        'Explain provider coverage states like partial vs local-only.',
      ],
    };
  }

  if (path === '/analytics' || path === '/personal-analytics') {
    return {
      pathname: path,
      pageTitle: 'Threat Analytics',
      section: 'Analytics',
      summary: 'Session scan trends, severity breakdown, and threat category distribution.',
      suggestedPrompts: [
        'Summarize my current session analytics and severity trends.',
        'Which threat categories appear most frequently in my session?',
      ],
    };
  }

  if (path === '/history' || path === '/reports' || path === '/collections') {
    return {
      pathname: path,
      pageTitle: 'Scan History & Reports',
      section: 'Assessments',
      summary: 'In-memory session scan log and opt-in RLS-protected sanitized cloud summaries.',
      suggestedPrompts: [
        'Analyze my recent authorized scan assessments.',
        'How does CyberSentinel sanitize history before cloud sync?',
      ],
    };
  }

  if (path === '/awareness') {
    return {
      pathname: '/awareness',
      pageTitle: 'Awareness Centre',
      section: 'Education',
      summary: 'Defensive guides for phishing, digital arrest, APK safety, and account hardening.',
      suggestedPrompts: [
        'Give me a quick checklist to protect elderly family members from video-call scams.',
        'How do I harden my UPI and banking accounts against social engineering?',
      ],
    };
  }

  if (path === '/emergency') {
    return {
      pathname: '/emergency',
      pageTitle: 'Emergency Help & Containment',
      section: 'Incident Response',
      summary: 'Urgent containment steps and official India 1930 / cybercrime.gov.in reporting.',
      suggestedPrompts: [
        'I shared an OTP or sent money to a scammer — what are my exact containment steps right now?',
        'How do I report an active cyber fraud on Helpline 1930 and cybercrime.gov.in?',
      ],
    };
  }

  if (path === '/profile' || path.startsWith('/settings')) {
    return {
      pathname: path,
      pageTitle: path === '/profile' ? 'User Profile' : 'Account & Privacy Settings',
      section: 'Account & Privacy',
      summary: 'Identity management, external lookup consent, cloud sync, and accessibility preferences.',
      suggestedPrompts: [
        'How does CyberSentinel isolate my account data and conversations?',
        'What privacy settings control cloud sync and AI provider consent?',
      ],
    };
  }

  return {
    pathname: path,
    pageTitle: 'CyberSentinel Assistant',
    section: 'Workspace',
    summary: 'Privacy-first cybersecurity guidance and threat triage.',
    suggestedPrompts: [
      'Help me check a suspicious message or URL safely.',
      'What should I do if I clicked a phishing link?',
    ],
  };
}
