import type { RiskLevel, ThreatCategory } from '@/core/detection/types';

export type DataMode = 'live' | 'sample' | 'empty';

export type ScanCategoryFilter =
  'All Categories' | 'Phishing' | 'Deceptive URLs' | 'Digital Arrest' | 'Malicious Apps';

export type RegionFilter = 'Global' | 'Asia Pacific' | 'India' | 'North America' | 'Europe';

export type TimeRangeFilter = 'Last 24 Hours' | 'Last 7 Days' | 'Last 30 Days';

export interface MetricSummary {
  id: string;
  title: string;
  value: string;
  deltaLabel?: string;
  deltaTone?: 'positive' | 'caution' | 'critical' | 'neutral';
  meta: string;
  unavailable?: boolean;
}

export interface ActivityHistogramPoint {
  slot: string;
  value: number;
  wave: number;
}

export interface RadarDimension {
  key: string;
  label: string;
  shortLabel: string;
  score: number; // 0-100
  description: string;
}

export interface TrendBarPoint {
  time: string;
  events: number;
  peak?: boolean;
}

export interface SequenceTimelinePoint {
  id?: string;
  time: string;
  flagged: number;
  cleared: number;
  activeNode?: boolean;
}

export interface DetectionEngineSummary {
  highRisk: { count: string; status: string };
  medium: { count: string; status: string };
  low: { count: string; status: string };
  resolved: { count: string; status: string };
  coverage: {
    id: string;
    label: string;
    percent: number;
    tone: 'primary' | 'caution';
  }[];
}

export interface GeographicArc {
  id: string;
  from: [number, number]; // [lat, lon]
  to: [number, number];
  label: string;
  category: string;
}

export interface RecentIndicatorSummary {
  id: string;
  scanId: string;
  title: string;
  category: ThreatCategory;
  severity: RiskLevel;
  evidence: string;
  analyzedAt: string;
}

export interface CommunicationSessionStats {
  phishingAssessments: number;
  emailAssessments: number;
  smsAssessments: number;
  messagingAssessments: number;
  highRiskCommunications: number;
  criticalFindings: number;
  credentialIndicators: number;
  impersonationIndicators: number;
  financialFraudIndicators: number;
  socialEngineeringIndicators: number;
}

export interface ApplicationSessionStats {
  applicationAssessments: number;
  apkMetadataInspections: number;
  permissionAssessments: number;
  fileReputationChecks: number;
  highRiskAppAssessments: number;
  criticalRiskAppAssessments: number;
  detectedPermissionIndicators: number;
  applicationIdentityConcerns: number;
  incompleteInspections: number;
}

export interface DashboardDataset {
  mode: DataMode;
  isIllustrative: boolean;
  sessionCount: number;
  categoryCounts: Record<ThreatCategory, number>;
  communicationStats: CommunicationSessionStats;
  applicationStats: ApplicationSessionStats;
  recentIndicators: RecentIndicatorSummary[];
  metrics: MetricSummary[];
  scamActivity: {
    histogram: ActivityHistogramPoint[];
    rangeStart: string;
    rangeEnd: string;
    waveMin: string;
    waveMid: string;
    waveMax: string;
  };
  riskRadar: {
    overallScore: string;
    subtitle: string;
    dimensions: RadarDimension[];
  };
  detectionTrend: {
    totalLabel: string;
    unitLabel: string;
    bars: TrendBarPoint[];
  };
  detectionSequence: {
    alertsValue: string;
    alertsLabel: string;
    resolvedValue: string;
    resolvedLabel: string;
    windowLabel: string;
    points: SequenceTimelinePoint[];
  };
  detectionEngine: DetectionEngineSummary;
  globeArcs: GeographicArc[];
}
