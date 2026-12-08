import type { TextRuleDefinition } from '@/core/detection/rules/rule-matcher';
import { SIGNAL_WEIGHTS } from '@/core/scoring/risk-weights';

export const MESSAGING_RULES: readonly TextRuleDefinition[] = [
  {
    ruleId: 'SMS-001',
    version: '2026.12.0-phase04',
    signalGroup: 'account-threat',
    category: 'phishing',
    communicationCategory: 'government-impersonation',
    channels: ['sms', 'whatsapp', 'general-text'],
    title: 'Electricity bill or utility disconnection threat',
    description:
      'Claims electricity or utility service will be disconnected tonight unless an immediate bill update or helpline call is made.',
    severity: 'high',
    weight: SIGNAL_WEIGHTS['account-threat'],
    pattern:
      /\b(?:electricity|power|gas|water)\s+(?:power|meter|connection|supply|bill)\s+(?:will\s+be\s+|is\s+)?(?:disconnected|cut\s+off)\s+(?:tonight|today|within\s+\d+\s+hours?)|(?:update\s+(?:your\s+)?last\s+month\s+bill|call\s+(?:our\s+)?electricity\s+officer)\b/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
  {
    ruleId: 'SMS-002',
    version: '2026.12.0-phase04',
    signalGroup: 'delivery-scam',
    category: 'phishing',
    communicationCategory: 'fake-delivery',
    channels: ['sms', 'whatsapp', 'email', 'notification', 'general-text'],
    title: 'Fake delivery, India Post, or FASTag suspension notice',
    description:
      'Claims a parcel cannot be delivered due to incomplete address/customs duty, or warns of FASTag/e-Challan blacklisting requiring an immediate click or payment.',
    severity: 'suspicious',
    weight: SIGNAL_WEIGHTS['delivery-scam'],
    pattern:
      /\b(?:(?:india\s*post|parcel|package|courier|shipment)\s+(?:could\s+not\s+be\s+delivered|is\s+held|returned\s+to\s+warehouse|incomplete\s+address)|fastag\s+(?:wallet|account)?\s*(?:is\s+)?(?:suspended|blacklisted|blocked|kyc\s+pending)|pending\s+e-?challan\s+(?:fine|notice)\s+pay\s+via)\b/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
  {
    ruleId: 'SMS-003',
    version: '2026.12.0-phase04',
    signalGroup: 'reward-manipulation',
    category: 'financial-fraud',
    communicationCategory: 'government-impersonation',
    channels: ['sms', 'whatsapp', 'general-text'],
    title: 'Fake government benefit, subsidy, or PM scheme payout lure',
    description:
      'Promises government subsidy, PM-KISAN/welfare benefit, or tax credit disbursement conditioned on clicking an unverified link or paying a processing charge.',
    severity: 'suspicious',
    weight: SIGNAL_WEIGHTS['reward-manipulation'],
    pattern:
      /\b(?:pm[\s-]?kisan|govt\.?\s+subsidy|government\s+(?:grant|scheme|relief|bonus)|free\s+(?:laptop|recharge|ration)\s+yojana)\b[^.!?\n]{0,80}\b(?:claim|register|verify|update|link|click|fee)\b/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
  {
    ruleId: 'WA-001',
    version: '2026.12.0-phase04',
    signalGroup: 'employment-scam',
    category: 'financial-fraud',
    communicationCategory: 'employment-scam',
    channels: ['whatsapp', 'sms', 'email', 'general-text'],
    title: 'Unsolicited part-time task or job offer with advance fee',
    description:
      'Offers easy daily earnings for liking videos/reviews or remote tasks while requesting Telegram onboarding, registration fees, or prepaid task deposits.',
    severity: 'high',
    weight: SIGNAL_WEIGHTS['employment-scam'],
    pattern:
      /\b(?:earn\s+(?:rs\.?|inr|\$)?\s*\d{3,6}\s*(?:daily|per\s+day|weekly)|part[\s-]time\s+(?:online\s+)?job\s+(?:from\s+home|offer)|like\s+youtube\s+videos?\s+(?:and\s+)?earn|prepaid\s+task\s+deposit|hr\s+manager\s+recruiting\s+via\s+(?:whatsapp|telegram)|pay\s+(?:a\s+)?(?:job\s+)?(?:registration|onboarding|training)\s+fee)\b/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
  {
    ruleId: 'WA-002',
    version: '2026.12.0-phase04',
    signalGroup: 'investment-scam',
    category: 'financial-fraud',
    communicationCategory: 'investment-scam',
    channels: ['whatsapp', 'email', 'sms', 'general-text'],
    title: 'Unrealistic investment return or VIP trading group promise',
    description:
      'Promises guaranteed daily profits, doubled crypto/stock returns, or VIP institutional block-trade access with withdrawal-unlock fees.',
    severity: 'high',
    weight: SIGNAL_WEIGHTS['investment-scam'],
    pattern:
      /\b(?:guaranteed\s+(?:daily\s+)?(?:profit|returns?)|double\s+your\s+(?:money|crypto|bitcoin|usdt)|zero[\s-]risk\s+(?:trading|investment|returns?)|vip\s+(?:stock|crypto|forex)\s+(?:trading\s+)?group|pay\s+(?:\d+%\s+)?(?:withdrawal|tax|unlock)\s+fee\s+to\s+withdraw)\b/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
  {
    ruleId: 'WA-003',
    version: '2026.12.0-phase04',
    signalGroup: 'trust-exploitation',
    category: 'social-engineering',
    communicationCategory: 'financial-coercion',
    channels: ['whatsapp', 'sms', 'general-text'],
    title: 'New-number family or friend emergency money request',
    description:
      'Claims to be a relative or friend messaging from a new/lost phone number requesting an immediate money transfer without voice verification.',
    severity: 'high',
    weight: SIGNAL_WEIGHTS['trust-exploitation'],
    pattern:
      /\b(?:(?:this\s+is\s+(?:mom|dad|your\s+(?:son|daughter|friend|cousin))|lost\s+my\s+phone|using\s+(?:a\s+)?new\s+number|phone\s+is\s+broken)\b[^.!?\n]{0,120}\b(?:send|transfer|pay|upi|urgent|emergency|hospital|need\s+money))\b/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
  {
    ruleId: 'WA-004',
    version: '2026.12.0-phase04',
    signalGroup: 'support-impersonation',
    category: 'social-engineering',
    communicationCategory: 'fake-customer-support',
    channels: ['whatsapp', 'sms', 'email', 'general-text'],
    title: 'Fake customer support helpline or remote-access instruction',
    description:
      'Directs the user to contact an unverified WhatsApp/mobile helpline or install screen-sharing software for refund, KYC, or complaint resolution.',
    severity: 'high',
    weight: SIGNAL_WEIGHTS['support-impersonation'],
    pattern:
      /\b(?:official\s+customer\s+(?:care|support)\s+(?:whatsapp|helpline)|install\s+(?:anydesk|teamviewer|quicksupport|rustdesk)\s+(?:to\s+)?(?:resolve|refund|verify)|share\s+(?:your\s+)?(?:9-digit\s+)?(?:anydesk|teamviewer)\s+(?:code|id))\b/i,
    respectProtectiveContext: true,
    respectEducationalContext: true,
  },
];
