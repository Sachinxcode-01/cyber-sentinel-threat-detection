import type { RiskLevel, ScannerMode, ThreatCategory } from '@/core/detection/types';

export interface LandingNavItem {
  id: string;
  label: string;
  href: string;
  sectionId?: string;
}

export interface ThreatStripItem {
  id: string;
  title: string;
  shortDesc: string;
  href: string;
  category: ThreatCategory | 'email' | 'sms';
}

export interface ProblemIndicatorExample {
  id: string;
  channel: string;
  ordinaryCue: string;
  suspiciousCue: string;
  whyItMatters: string;
}

export interface ProjectObjective {
  id: 'detect' | 'understand' | 'protect';
  number: string;
  title: string;
  summary: string;
  detail: string;
  href: string;
  ctaLabel: string;
}

export interface DemoScenarioPreset {
  id: string;
  label: string;
  channelLabel: string;
  mode: ScannerMode;
  description: string;
  input: string;
}

export interface PipelineStage {
  id: string;
  stepNumber: string;
  title: string;
  groupLabel: string;
  summary: string;
  technicalDetail: string;
  modulePath: string;
}

export interface BentoFeatureItem {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  ctaLabel: string;
  status: 'operational' | 'configurable';
  span: 'wide' | 'tall' | 'standard';
  highlights: readonly string[];
  visualType:
    | 'phishing'
    | 'url'
    | 'digital-arrest'
    | 'application'
    | 'email'
    | 'messaging'
    | 'intelligence'
    | 'explainable'
    | 'screenshot'
    | 'qr-security';
}

export interface EngineLayerNode {
  id: string;
  layer: string;
  title: string;
  classification: 'Deterministic Rules' | 'Contextual Heuristics' | 'Optional External Intel' | 'Scoring & Output';
  summary: string;
  technicalNotes: readonly string[];
  sourceFiles: readonly string[];
}

export interface ThreatCategoryTab {
  id: string;
  label: string;
  scannerHref: string;
  scannerLabel: string;
  meaning: string;
  whyItMatters: string;
  warningSigns: readonly string[];
  capabilities: readonly string[];
  protectiveActions: readonly string[];
  vectorProfile: {
    phishing: number;
    urlDeception: number;
    authorityCoercion: number;
    maliciousApp: number;
    socialEngineering: number;
  };
}

export interface UsageStep {
  id: string;
  stepNumber: string;
  title: string;
  summary: string;
  detail: string;
  previewType: 'open' | 'select' | 'submit' | 'review' | 'act' | 'manage';
  routeHref: string;
  routeLabel: string;
}

export interface AdvantageItem {
  id: string;
  title: string;
  summary: string;
  tag: string;
  iconKey:
    | 'lock'
    | 'eye'
    | 'layers'
    | 'book'
    | 'zap'
    | 'scale'
    | 'shield'
    | 'user-check'
    | 'smartphone'
    | 'graduation';
}

export interface AudienceUseCase {
  id: string;
  label: string;
  tagline: string;
  typicalConcern: string;
  relevantScannerHref: string;
  relevantScannerLabel: string;
  recommendedAction: string;
  educationalResourceHref: string;
  educationalResourceLabel: string;
  exampleScenario: string;
}

export interface PrivacyArchitectureNode {
  id: string;
  title: string;
  zone: 'device' | 'server-optional' | 'supabase';
  summary: string;
  controls: readonly string[];
  dataBoundary: string;
}

export interface TechStackCategory {
  id: string;
  responsibility: string;
  items: ReadonlyArray<{
    name: string;
    role: string;
    version?: string;
  }>;
}

export interface MethodologyStage {
  id: string;
  phase: string;
  title: string;
  summary: string;
  implementationNote: string;
}

export interface AwarenessArticle {
  id: string;
  title: string;
  category: string;
  summary: string;
  keyTakeaways: readonly string[];
  reviewedDate: string;
  href: string;
  ctaLabel: string;
}

export interface OfficialResourceItem {
  id: string;
  name: string;
  jurisdiction: string;
  channelType: 'helpline' | 'portal' | 'advisory';
  displayValue: string;
  href: string;
  description: string;
}

export type FaqCategory =
  | 'All'
  | 'General'
  | 'Threat Detection'
  | 'Privacy'
  | 'Account and Access'
  | 'Emergency Assistance';

export interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, 'All'>;
  question: string;
  answer: string;
  relatedHref?: string;
  relatedLabel?: string;
}

export interface RiskBandExplainer {
  level: RiskLevel;
  label: string;
  rangeLabel: string;
  sampleScore: number;
  summary: string;
  nextAction: string;
  limitationNote: string;
}
