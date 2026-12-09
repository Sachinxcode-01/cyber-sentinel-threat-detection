import type { AudienceUseCase } from '@/features/landing/types';

export const AUDIENCE_USE_CASES: readonly AudienceUseCase[] = [
  {
    id: 'students',
    label: 'Students',
    tagline: 'Scholarships, internships, part-time task offers, and fee portals',
    typicalConcern:
      'Fake scholarship disbursements, WhatsApp part-time task scams requiring registration deposits, and spoofed university fee links.',
    relevantScannerHref: '/scan/whatsapp',
    relevantScannerLabel: 'Open WhatsApp & Messaging Scanner',
    recommendedAction:
      'Never pay a fee to unlock a job or scholarship, and inspect fee portal domains using URL Anatomy before logging in.',
    educationalResourceHref: '/awareness',
    educationalResourceLabel: 'Explore Awareness Centre',
    exampleScenario:
      'Fictional scenario: Unsolicited Telegram HR invite promising Rs. 5,000/day after an initial Rs. 500 task deposit.',
  },
  {
    id: 'professionals',
    label: 'Professionals',
    tagline: 'Business email compromise, vendor invoice changes, and credential lures',
    typicalConcern:
      'Spoofed executive or payroll emails, Reply-To header mismatches, and urgent Microsoft/HR password-reset phishing links.',
    relevantScannerHref: '/scan/email',
    relevantScannerLabel: 'Open Email Security Scanner',
    recommendedAction:
      'Inspect sender vs. Reply-To headers and reported SPF/DKIM/DMARC status, and confirm payment changes via voice call.',
    educationalResourceHref: '/scan/url',
    educationalResourceLabel: 'Inspect Suspicious Links',
    exampleScenario:
      'Fictional scenario: Urgent vendor email with mismatched Reply-To domain requesting updated bank account details.',
  },
  {
    id: 'families',
    label: 'Families',
    tagline: 'Emergency impersonation, parcel holds, and household utility warnings',
    typicalConcern:
      'Urgent electricity disconnection SMS threats, fake relative emergency transfers, and customs parcel-hold calls.',
    relevantScannerHref: '/scan/sms',
    relevantScannerLabel: 'Open SMS Fraud Detector',
    recommendedAction:
      'Pause and call the family member or utility office using a saved contact number before acting on any urgent demand.',
    educationalResourceHref: '/awareness',
    educationalResourceLabel: 'Read Family Safety Guides',
    exampleScenario:
      'Fictional scenario: Late-evening SMS claiming power will be disconnected at 9:30 PM unless paid via an unverified link.',
  },
  {
    id: 'senior-citizens',
    label: 'Senior Citizens',
    tagline: 'Digital arrest coercion, KYC suspension threats, and remote-support traps',
    typicalConcern:
      'Video calls from fake police/CBI/TRAI officers threatening arrest, or callers asking to install AnyDesk for pension/bank KYC.',
    relevantScannerHref: '/scan/digital-arrest',
    relevantScannerLabel: 'Open Digital Arrest Scanner',
    recommendedAction:
      'Hang up immediately on any video call threatening arrest, refuse secrecy orders, and contact family or dial 1930.',
    educationalResourceHref: '/emergency',
    educationalResourceLabel: 'Open Emergency Assistance (1930)',
    exampleScenario:
      'Fictional scenario: Caller posing as TRAI/CBI claims Aadhaar is linked to a criminal case and demands escrow verification.',
  },
  {
    id: 'online-shoppers',
    label: 'Online Shoppers',
    tagline: 'Delivery tracking links, refund QR codes, and counterfeit store URLs',
    typicalConcern:
      'Lookalike e-commerce URLs, fake India Post/courier customs fees, and refund scams asking users to scan a UPI QR code.',
    relevantScannerHref: '/scan/url',
    relevantScannerLabel: 'Open URL Security Scanner',
    recommendedAction:
      'Check the true registrable domain before paying online, and never enter a UPI PIN to receive a refund.',
    educationalResourceHref: '/scan',
    educationalResourceLabel: 'Run Unified Threat Scan',
    exampleScenario:
      'Fictional scenario: SMS claiming a parcel is stuck at customs and linking to a lookalike courier payment domain.',
  },
  {
    id: 'everyday-users',
    label: 'Everyday Internet Users',
    tagline: 'Daily link hygiene, unfamiliar downloads, and suspicious notifications',
    typicalConcern:
      'Deciding whether an unexpected message, attachment, or APK link is safe before clicking or forwarding it.',
    relevantScannerHref: '/scan',
    relevantScannerLabel: 'Open Unified Scanner',
    recommendedAction:
      'Paste unfamiliar messages or links into CyberSentinel to review warning indicators before taking action.',
    educationalResourceHref: '/awareness',
    educationalResourceLabel: 'Browse Security Awareness',
    exampleScenario:
      'Fictional scenario: Forwarded message offering free government benefits via a shortened link and APK download.',
  },
];
