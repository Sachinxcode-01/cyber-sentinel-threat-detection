import type { AdvantageItem } from '@/features/landing/types';

export const ADVANTAGES_LIST: readonly AdvantageItem[] = [
  {
    id: 'privacy-first',
    title: 'Privacy-first processing',
    summary:
      'Core message and URL checks execute locally in transient session memory; optional external lookups require explicit user consent.',
    tag: 'Local Default',
    iconKey: 'lock',
  },
  {
    id: 'explainable-detection',
    title: 'Explainable detection',
    summary:
      'Every assessment lists which indicators triggered, how signal caps prevented double-counting, and why the score was assigned.',
    tag: 'Transparent Rules',
    iconKey: 'eye',
  },
  {
    id: 'multiple-categories',
    title: 'Multiple threat categories',
    summary:
      'Inspect phishing, deceptive links, digital arrest coercion, risky APK prompts, SMS smishing, and email headers in one platform.',
    tag: 'Unified Coverage',
    iconKey: 'layers',
  },
  {
    id: 'accessible-cybersecurity',
    title: 'Accessible cybersecurity',
    summary:
      'Plain-language findings replace opaque SOC jargon so non-technical users can recognize warning signs with confidence.',
    tag: 'Plain English',
    iconKey: 'book',
  },
  {
    id: 'rapid-assessment',
    title: 'Rapid initial assessment',
    summary:
      'Lightweight pure-TypeScript heuristics deliver immediate indicator feedback in the browser without waiting on remote queues.',
    tag: 'Zero Queue',
    iconKey: 'zap',
  },
  {
    id: 'evidence-driven',
    title: 'Evidence-driven risk scoring',
    summary:
      'Structured rule weights and contextual false-positive guards produce repeatable 0–100 indicator assessments instead of opaque guesses.',
    tag: '0–100 Index',
    iconKey: 'scale',
  },
  {
    id: 'practical-recommendations',
    title: 'Practical safety recommendations',
    summary:
      'Actionable steps tell users what not to click, when to disconnect a call, and which official helpline or portal to contact.',
    tag: 'Actionable',
    iconKey: 'shield',
  },
  {
    id: 'guest-accessibility',
    title: 'Guest accessibility',
    summary:
      'All core scanners and the operations dashboard remain available without mandatory account registration or login gates.',
    tag: 'No Gatekeeping',
    iconKey: 'user-check',
  },
  {
    id: 'responsive-experience',
    title: 'Responsive experience',
    summary:
      'Designed for desktop analysts and mobile citizens alike, with accessible touch targets and keyboard navigation.',
    tag: 'Desktop & Mobile',
    iconKey: 'smartphone',
  },
  {
    id: 'educational-value',
    title: 'Educational value',
    summary:
      'Interactive URL anatomy and threat breakdowns train users to spot impersonation patterns in future daily interactions.',
    tag: 'Public Safety',
    iconKey: 'graduation',
  },
];
