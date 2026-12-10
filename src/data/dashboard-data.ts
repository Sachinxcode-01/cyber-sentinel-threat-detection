import { buildRadarDimensionsForScan } from '@/components/risk/risk-radar';
import type { ScanResult, ThreatCategory } from '@/core/detection/types';
import { getRiskLevelMeta } from '@/core/scoring/risk-levels';
import type {
  ApplicationSessionStats,
  CommunicationSessionStats,
  DashboardDataset,
  DataMode,
  RecentIndicatorSummary,
  RegionFilter,
  ScanCategoryFilter,
  TimeRangeFilter,
} from '@/types/dashboard';

interface FilterContext {
  mode: DataMode;
  region: RegionFilter;
  category: ScanCategoryFilter;
  timeRange: TimeRangeFilter;
  sessionScans?: Array<{ result: ScanResult }>;
  selectedScanId?: string | null;
}

const REGION_FACTOR: Record<RegionFilter, number> = {
  Global: 1,
  'Asia Pacific': 0.86,
  India: 0.72,
  'North America': 0.91,
  Europe: 0.78,
};

const TIME_RANGE_FACTOR: Record<TimeRangeFilter, number> = {
  'Last 24 Hours': 1,
  'Last 7 Days': 4.8,
  'Last 30 Days': 16.4,
};

const TIME_RANGE_MS: Record<TimeRangeFilter, number> = {
  'Last 24 Hours': 24 * 60 * 60 * 1000,
  'Last 7 Days': 7 * 24 * 60 * 60 * 1000,
  'Last 30 Days': 30 * 24 * 60 * 60 * 1000,
};

const CATEGORY_BOOST: Record<ScanCategoryFilter, number> = {
  'All Categories': 1,
  Phishing: 0.64,
  'Deceptive URLs': 0.58,
  'Digital Arrest': 0.42,
  'Malicious Apps': 0.49,
};

const FILTER_TO_CATEGORY: Record<Exclude<ScanCategoryFilter, 'All Categories'>, ThreatCategory> = {
  Phishing: 'phishing',
  'Deceptive URLs': 'deceptive-url',
  'Digital Arrest': 'digital-arrest',
  'Malicious Apps': 'malicious-application',
};

function scaleInt(base: number, factor: number): string {
  return Math.round(base * factor).toLocaleString('en-US');
}

function emptyCategoryCounts(): Record<ThreatCategory, number> {
  return {
    phishing: 0,
    'deceptive-url': 0,
    'digital-arrest': 0,
    'malicious-application': 0,
    'financial-fraud': 0,
    'social-engineering': 0,
    unknown: 0,
  };
}

function emptyCommunicationStats(): CommunicationSessionStats {
  return {
    phishingAssessments: 0,
    emailAssessments: 0,
    smsAssessments: 0,
    messagingAssessments: 0,
    highRiskCommunications: 0,
    criticalFindings: 0,
    credentialIndicators: 0,
    impersonationIndicators: 0,
    financialFraudIndicators: 0,
    socialEngineeringIndicators: 0,
  };
}

function emptyApplicationStats(): ApplicationSessionStats {
  return {
    applicationAssessments: 0,
    apkMetadataInspections: 0,
    permissionAssessments: 0,
    fileReputationChecks: 0,
    highRiskAppAssessments: 0,
    criticalRiskAppAssessments: 0,
    detectedPermissionIndicators: 0,
    applicationIdentityConcerns: 0,
    incompleteInspections: 0,
  };
}

function buildEmptyDataset(mode: 'live' | 'empty', timeRange: TimeRangeFilter): DashboardDataset {
  return {
    mode,
    isIllustrative: false,
    sessionCount: 0,
    categoryCounts: emptyCategoryCounts(),
    communicationStats: emptyCommunicationStats(),
    applicationStats: emptyApplicationStats(),
    recentIndicators: [],
    metrics: [
      {
        id: 'risk-score',
        title: 'Latest Scan Risk Score',
        value: '--',
        deltaLabel: 'No scan yet',
        deltaTone: 'neutral',
        meta: 'Awaiting user submission',
        unavailable: true,
      },
      {
        id: 'high-risk-detected',
        title: 'High-Risk Scans Detected',
        value: '0',
        deltaLabel: '0%',
        deltaTone: 'neutral',
        meta: 'Session scans >= 60 risk',
      },
      {
        id: 'completed-scans',
        title: 'Completed Scans',
        value: '0',
        deltaLabel: 'In-memory',
        deltaTone: 'neutral',
        meta: 'Resets on page refresh',
      },
      {
        id: 'critical-assessments',
        title: 'Critical Risk Assessments',
        value: '0',
        deltaLabel: '0%',
        deltaTone: 'neutral',
        meta: 'No critical flags',
      },
    ],
    scamActivity: {
      histogram: Array.from({ length: 26 }, (_, i) => ({
        slot: `${i + 1}`,
        value: 0,
        wave: 0,
      })),
      rangeStart: '0',
      rangeEnd: '0',
      waveMin: '0',
      waveMid: '0',
      waveMax: '0',
    },
    riskRadar: {
      overallScore: '--',
      subtitle: 'Awaiting first scan',
      dimensions: [
        {
          key: 'phishing',
          label: 'Phishing Indicators',
          shortLabel: 'Phishing',
          score: 0,
          description: 'Credential harvesting & spoofed sender cues',
        },
        {
          key: 'url',
          label: 'URL Deception',
          shortLabel: 'URL Deception',
          score: 0,
          description: 'Lookalike domains & homoglyph links',
        },
        {
          key: 'authority',
          label: 'Authority Impersonation',
          shortLabel: 'Authority',
          score: 0,
          description: 'Fake law enforcement or bank officials',
        },
        {
          key: 'financial',
          label: 'Financial Coercion',
          shortLabel: 'Coercion',
          score: 0,
          description: 'Urgent transfer demands or UPI/escrow pressure',
        },
        {
          key: 'malware-app',
          label: 'Malicious App Indicators',
          shortLabel: 'Malicious App',
          score: 0,
          description: 'Excessive permissions or sideloaded packages',
        },
        {
          key: 'social-eng',
          label: 'Social Engineering',
          shortLabel: 'Social Eng.',
          score: 0,
          description: 'Fear, secrecy, or artificial countdown tactics',
        },
      ],
    },
    detectionTrend: {
      totalLabel: '0',
      unitLabel: 'Session Scans',
      bars: [
        { time: '00:00', events: 0 },
        { time: '02:00', events: 0 },
        { time: '04:00', events: 0 },
        { time: '06:00', events: 0 },
        { time: '08:00', events: 0 },
        { time: '10:00', events: 0 },
        { time: '12:00', events: 0 },
        { time: '14:00', events: 0 },
        { time: '16:00', events: 0 },
        { time: '18:00', events: 0 },
        { time: '20:00', events: 0 },
        { time: '22:00', events: 0 },
      ],
    },
    detectionSequence: {
      alertsValue: '0',
      alertsLabel: 'Flagged',
      resolvedValue: '0',
      resolvedLabel: 'Low Risk',
      windowLabel: timeRange,
      points: [
        { time: 'T-4', flagged: 0, cleared: 0 },
        { time: 'T-3', flagged: 0, cleared: 0 },
        { time: 'T-2', flagged: 0, cleared: 0 },
        { time: 'T-1', flagged: 0, cleared: 0 },
        { time: 'Now', flagged: 0, cleared: 0 },
      ],
    },
    detectionEngine: {
      highRisk: { count: '0', status: 'Idle' },
      medium: { count: '0', status: 'Idle' },
      low: { count: '0', status: 'Idle' },
      resolved: { count: '0', status: 'Session' },
      coverage: [
        { id: 'phishing-cov', label: 'Phishing Classification', percent: 0, tone: 'primary' },
        { id: 'arrest-cov', label: 'Digital Arrest Detection', percent: 0, tone: 'caution' },
        { id: 'app-cov', label: 'Application Risk Checks', percent: 0, tone: 'primary' },
      ],
    },
    globeArcs: [],
  };
}

function buildLiveSessionDataset(
  sessionScans: Array<{ result: ScanResult }>,
  category: ScanCategoryFilter,
  timeRange: TimeRangeFilter,
  selectedScanId?: string | null,
): DashboardDataset {
  const cutoffMs = Date.now() - TIME_RANGE_MS[timeRange];
  const withinWindow = sessionScans
    .map((s) => s.result)
    .filter((r) => {
      const ts = Date.parse(r.analyzedAt);
      return Number.isNaN(ts) || ts >= cutoffMs;
    });

  const filtered =
    category === 'All Categories'
      ? withinWindow
      : withinWindow.filter((r) => r.categories.includes(FILTER_TO_CATEGORY[category]));

  if (filtered.length === 0) {
    return buildEmptyDataset('live', timeRange);
  }

  const latest =
    (selectedScanId ? filtered.find((r) => r.scanId === selectedScanId) : undefined) ??
    filtered[0]!;
  const latestMeta = getRiskLevelMeta(latest.riskLevel);
  const highAndCriticalCount = filtered.filter(
    (r) => r.riskLevel === 'high' || r.riskLevel === 'critical',
  ).length;
  const criticalCount = filtered.filter((r) => r.riskLevel === 'critical').length;
  const mediumCount = filtered.filter(
    (r) => r.riskLevel === 'caution' || r.riskLevel === 'suspicious',
  ).length;
  const lowCount = filtered.filter((r) => r.riskLevel === 'low').length;

  const categoryCounts = emptyCategoryCounts();
  const communicationStats = emptyCommunicationStats();
  const applicationStats = emptyApplicationStats();

  for (const r of filtered) {
    for (const cat of r.categories) {
      categoryCounts[cat] = (categoryCounts[cat] ?? 0) + 1;
    }

    if (r.applicationAssessment || r.inputType === 'apk') {
      applicationStats.applicationAssessments += 1;
      const app = r.applicationAssessment;
      if (app?.apkMetadata) {
        applicationStats.apkMetadataInspections += 1;
      }
      if (app?.mode === 'permissions' || (app?.permissionAnalysis?.requestedPermissions.length ?? 0) > 0) {
        applicationStats.permissionAssessments += 1;
      }
      if (app?.reputation && (app.reputation.status === 'report-found' || app.reputation.status === 'not-found')) {
        applicationStats.fileReputationChecks += 1;
      }
      if (r.riskLevel === 'high') {
        applicationStats.highRiskAppAssessments += 1;
      }
      if (r.riskLevel === 'critical') {
        applicationStats.criticalRiskAppAssessments += 1;
      }
      if (app?.permissionAnalysis) {
        applicationStats.detectedPermissionIndicators += app.permissionAnalysis.combinations.length;
      }
      if (app?.identityAssessment?.impersonationSignals.length) {
        applicationStats.applicationIdentityConcerns += app.identityAssessment.impersonationSignals.length;
      }
      if (app && app.coverage.unavailableStages.length > 0) {
        applicationStats.incompleteInspections += 1;
      }
    }

    const ch = r.channel ?? r.communicationAssessment?.channel ?? 'unknown';
    const isCommScan =
      ch === 'email' ||
      ch === 'sms' ||
      ch === 'whatsapp' ||
      ch === 'notification' ||
      r.categories.includes('phishing');
    if (r.categories.includes('phishing')) communicationStats.phishingAssessments += 1;
    if (ch === 'email') communicationStats.emailAssessments += 1;
    if (ch === 'sms') communicationStats.smsAssessments += 1;
    if (ch === 'whatsapp' || ch === 'notification') communicationStats.messagingAssessments += 1;
    if (isCommScan && (r.riskLevel === 'high' || r.riskLevel === 'critical')) {
      communicationStats.highRiskCommunications += 1;
    }

    for (const f of r.findings) {
      if (f.severity === 'critical') communicationStats.criticalFindings += 1;
      if (f.signalGroup === 'credential-solicitation') communicationStats.credentialIndicators += 1;
      if (
        f.signalGroup === 'brand-impersonation' ||
        f.signalGroup === 'sender-impersonation' ||
        f.signalGroup === 'authority-impersonation' ||
        f.signalGroup === 'support-impersonation'
      ) {
        communicationStats.impersonationIndicators += 1;
      }
      if (
        f.category === 'financial-fraud' ||
        f.signalGroup === 'financial-demand' ||
        f.signalGroup === 'payment-redirection'
      ) {
        communicationStats.financialFraudIndicators += 1;
      }
      if (f.category === 'social-engineering') {
        communicationStats.socialEngineeringIndicators += 1;
      }
    }
  }

  const recentIndicators: RecentIndicatorSummary[] = [];
  for (const r of filtered) {
    for (const f of r.findings) {
      recentIndicators.push({
        id: `${r.scanId}-${f.id}`,
        scanId: r.scanId,
        title: f.title,
        category: f.category,
        severity: f.severity,
        evidence: f.evidence,
        analyzedAt: r.analyzedAt,
      });
      if (recentIndicators.length >= 8) break;
    }
    if (recentIndicators.length >= 8) break;
  }

  const chronological = [...filtered].reverse();
  const histogram = Array.from({ length: 26 }, (_, i) => {
    const offset = Math.max(0, chronological.length - 26);
    const scan = chronological[offset + i];
    return {
      slot: String(i + 1),
      value: scan ? Math.max(8, scan.riskScore) : 0,
      wave: scan ? Math.max(8, Math.min(100, scan.findings.length * 18 + 10)) : 0,
    };
  });

  const maxScoreInSession = Math.max(...filtered.map((r) => r.riskScore));
  const avgScore = Math.round(filtered.reduce((acc, r) => acc + r.riskScore, 0) / filtered.length);

  // Group session scans by 2-hour buckets across the day
  const hourBuckets = Array.from({ length: 12 }, (_, idx) => ({
    hour: idx * 2,
    time: `${String(idx * 2).padStart(2, '0')}:00`,
    events: 0,
  }));
  for (const r of filtered) {
    const hr = new Date(r.analyzedAt).getHours();
    const bucketIdx = Math.min(11, Math.floor(hr / 2));
    const target = hourBuckets[bucketIdx];
    if (target) {
      target.events += 1;
    }
  }
  const peakEvents = Math.max(...hourBuckets.map((b) => b.events));
  const trendBars = hourBuckets.map((b) => ({
    time: b.time,
    events: b.events,
    peak: b.events > 0 && b.events === peakEvents,
  }));

  const seqSource = chronological.slice(-5);
  const activeSequenceIdx = seqSource.findIndex((r) => r.scanId === latest.scanId);
  const resolvedActiveIdx = activeSequenceIdx >= 0 ? activeSequenceIdx : seqSource.length - 1;
  const sequencePoints =
    seqSource.length > 0
      ? seqSource.map((r, idx) => ({
          id: r.scanId,
          time: new Date(r.analyzedAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
          flagged: r.riskScore >= 40 ? r.riskScore : Math.max(0, r.findings.length * 15),
          cleared: r.riskScore < 40 ? Math.max(20, 100 - r.riskScore) : 0,
          activeNode: idx === resolvedActiveIdx,
        }))
      : buildEmptyDataset('live', timeRange).detectionSequence.points;

  const totalScans = filtered.length;
  const pct = (count: number) => Math.round((count / totalScans) * 100);
  const flaggedCount = filtered.filter((r) => r.riskScore >= 40).length;
  const urlScanCount = filtered.filter(
    (r) => r.inputType === 'url' || r.urlDetails.length > 0,
  ).length;
  const structuralWarningCount = filtered.reduce(
    (acc, r) => acc + r.urlDetails.reduce((uAcc, u) => uAcc + (u.warnings.length > 0 ? 1 : 0), 0),
    0,
  );
  const reputationCheckedCount = filtered.filter(
    (r) =>
      r.reputation &&
      (r.reputation.assessmentStatus === 'complete' || r.reputation.assessmentStatus === 'partial'),
  ).length;
  const providerListedCount = filtered.filter((r) => r.reputation?.hasListedThreat).length;
  const incompleteReputationCount = filtered.filter(
    (r) =>
      r.reputation &&
      (r.reputation.assessmentStatus === 'partial' ||
        r.reputation.assessmentStatus === 'unavailable'),
  ).length;

  const latestTone =
    latest.riskLevel === 'critical' || latest.riskLevel === 'high'
      ? ('critical' as const)
      : latest.riskLevel === 'suspicious' || latest.riskLevel === 'caution'
        ? ('caution' as const)
        : ('positive' as const);

  return {
    mode: 'live',
    isIllustrative: false,
    sessionCount: totalScans,
    categoryCounts,
    communicationStats,
    applicationStats,
    recentIndicators,
    metrics: [
      {
        id: 'risk-score',
        title: 'Latest Scan Risk Score',
        value: `${latest.riskScore}/100`,
        deltaLabel: latestMeta.shortLabel,
        deltaTone: latestTone,
        meta: 'Indicator-based assessment',
      },
      {
        id: 'high-risk-detected',
        title: 'High-Risk Scans Detected',
        value: String(highAndCriticalCount),
        deltaLabel: `${pct(highAndCriticalCount)}%`,
        deltaTone: highAndCriticalCount > 0 ? 'critical' : 'neutral',
        meta:
          providerListedCount > 0
            ? `${providerListedCount} provider-listed (not auto-blocked)`
            : 'Score >= 60 (not auto-blocked)',
      },
      {
        id: 'completed-scans',
        title: 'Completed Scans',
        value: String(totalScans),
        deltaLabel: 'Session',
        deltaTone: 'positive',
        meta:
          urlScanCount > 0
            ? `${urlScanCount} URL scans · ${reputationCheckedCount} rep. checks`
            : 'In-memory · resets on refresh',
      },
      {
        id: 'critical-assessments',
        title: 'Critical Risk Assessments',
        value: String(criticalCount),
        deltaLabel: criticalCount > 0 ? 'Urgent' : '0%',
        deltaTone: criticalCount > 0 ? 'critical' : 'neutral',
        meta:
          incompleteReputationCount > 0
            ? `${incompleteReputationCount} partial/incomplete rep.`
            : `${structuralWarningCount} URL warnings · score 80–100`,
      },
    ],
    scamActivity: {
      histogram,
      rangeStart: '1',
      rangeEnd: String(Math.min(26, totalScans)),
      waveMin: '0',
      waveMid: String(avgScore),
      waveMax: String(maxScoreInSession),
    },
    riskRadar: {
      overallScore: String(latest.riskScore),
      subtitle: `${latestMeta.label} (${latest.findings.length} indicators)`,
      dimensions: buildRadarDimensionsForScan(latest),
    },
    detectionTrend: {
      totalLabel: String(totalScans),
      unitLabel: totalScans === 1 ? 'Session Scan' : 'Session Scans',
      bars: trendBars,
    },
    detectionSequence: {
      alertsValue: String(flaggedCount),
      alertsLabel: 'Flagged',
      resolvedValue: String(lowCount),
      resolvedLabel: 'Low Risk',
      windowLabel: timeRange,
      points: sequencePoints,
    },
    detectionEngine: {
      highRisk: {
        count: String(highAndCriticalCount),
        status: highAndCriticalCount > 0 ? 'Alert' : 'None',
      },
      medium: {
        count: String(mediumCount),
        status: mediumCount > 0 ? 'Caution' : 'None',
      },
      low: {
        count: String(lowCount),
        status: lowCount > 0 ? 'Low Risk' : 'None',
      },
      resolved: {
        count: String(totalScans),
        status: 'Assessed',
      },
      coverage: [
        {
          id: 'phishing-cov',
          label: 'Phishing Signals',
          percent: pct(
            categoryCounts.phishing + categoryCounts['financial-fraud'] > 0
              ? Math.min(totalScans, categoryCounts.phishing)
              : 0,
          ),
          tone: 'primary',
        },
        {
          id: 'arrest-cov',
          label: 'Digital Arrest Signals',
          percent: pct(categoryCounts['digital-arrest']),
          tone: 'caution',
        },
        {
          id: 'app-cov',
          label: 'Application & URL Checks',
          percent: pct(
            filtered.filter(
              (r) =>
                r.inputType === 'apk' ||
                r.categories.includes('malicious-application') ||
                r.categories.includes('deceptive-url') ||
                Boolean(r.reputation?.hasListedThreat),
            ).length,
          ),
          tone: 'primary',
        },
      ],
    },
    globeArcs: [],
  };
}

export function getDashboardDataset({
  mode,
  region,
  category,
  timeRange,
  sessionScans = [],
  selectedScanId = null,
}: FilterContext): DashboardDataset {
  if (mode === 'empty') {
    return buildEmptyDataset('empty', timeRange);
  }

  if (mode === 'live') {
    return buildLiveSessionDataset(sessionScans, category, timeRange, selectedScanId);
  }

  const f = REGION_FACTOR[region] * CATEGORY_BOOST[category];
  const volumeFactor = f * TIME_RANGE_FACTOR[timeRange];

  return {
    mode: 'sample',
    isIllustrative: true,
    sessionCount: 0,
    categoryCounts: {
      phishing: 9420,
      'deceptive-url': 6840,
      'digital-arrest': 3120,
      'malicious-application': 2410,
      'financial-fraud': 1890,
      'social-engineering': 709,
      unknown: 0,
    },
    communicationStats: emptyCommunicationStats(),
    applicationStats: emptyApplicationStats(),
    recentIndicators: [],
    metrics: [
      {
        id: 'risk-score',
        title: 'Latest Scan Risk Score',
        value: '98%',
        deltaLabel: 'Sample +2.1%',
        deltaTone: 'positive',
        meta: 'Illustrative safety posture',
      },
      {
        id: 'high-risk-detected',
        title: 'High-Risk Scans Detected',
        value: scaleInt(14872, volumeFactor),
        deltaLabel: 'Sample +18%',
        deltaTone: 'positive',
        meta: 'Illustrative flagged threats',
      },
      {
        id: 'completed-scans',
        title: 'Completed Scans',
        value: scaleInt(24389, volumeFactor),
        deltaLabel: 'Sample +14%',
        deltaTone: 'positive',
        meta: 'Illustrative community checks',
      },
      {
        id: 'critical-assessments',
        title: 'Critical Risk Assessments',
        value: scaleInt(38, volumeFactor),
        deltaLabel: 'Sample -12%',
        deltaTone: 'caution',
        meta: 'Illustrative urgent escalations',
      },
    ],
    scamActivity: {
      histogram: [
        { slot: '1', value: 24, wave: 18 },
        { slot: '2', value: 32, wave: 22 },
        { slot: '3', value: 28, wave: 30 },
        { slot: '4', value: 45, wave: 72 },
        { slot: '5', value: 36, wave: 44 },
        { slot: '6', value: 52, wave: 26 },
        { slot: '7', value: 78, wave: 38 },
        { slot: '8', value: 64, wave: 66 },
        { slot: '9', value: 92, wave: 32 },
        { slot: '10', value: 70, wave: 28 },
        { slot: '11', value: 84, wave: 46 },
        { slot: '12', value: 96, wave: 84 },
        { slot: '13', value: 88, wave: 54 },
        { slot: '14', value: 68, wave: 34 },
        { slot: '15', value: 74, wave: 48 },
        { slot: '16', value: 86, wave: 76 },
        { slot: '17', value: 95, wave: 36 },
        { slot: '18', value: 81, wave: 29 },
        { slot: '19', value: 66, wave: 52 },
        { slot: '20', value: 79, wave: 88 },
        { slot: '21', value: 85, wave: 62 },
        { slot: '22', value: 61, wave: 31 },
        { slot: '23', value: 48, wave: 24 },
        { slot: '24', value: 35, wave: 19 },
        { slot: '25', value: 28, wave: 14 },
        { slot: '26', value: 39, wave: 22 },
      ].map((d) => ({
        slot: d.slot,
        value: Math.max(8, Math.round(d.value * (0.65 + 0.35 * f))),
        wave: Math.max(8, Math.round(d.wave * (0.65 + 0.35 * f))),
      })),
      rangeStart: '316',
      rangeEnd: '564',
      waveMin: '72',
      waveMid: '50',
      waveMax: '100',
    },
    riskRadar: {
      overallScore: scaleInt(983, f),
      subtitle: 'Sample Threat Signals',
      dimensions: [
        {
          key: 'phishing',
          label: 'Phishing Indicators',
          shortLabel: 'Phishing',
          score: Math.round(88 * (0.8 + 0.2 * f)),
          description: 'Spoofed banking alerts, OTP lure phrases, urgent login prompts',
        },
        {
          key: 'url',
          label: 'URL Deception',
          shortLabel: 'URL Deception',
          score: Math.round(82 * (0.8 + 0.2 * f)),
          description: 'Typosquatted domains, shortened redirects, lookalike TLDs',
        },
        {
          key: 'authority',
          label: 'Authority Impersonation',
          shortLabel: 'Authority',
          score: Math.round(91 * (0.8 + 0.2 * f)),
          description: 'Fake cyber-crime / customs / police video-call coercion signals',
        },
        {
          key: 'financial',
          label: 'Financial Coercion',
          shortLabel: 'Coercion',
          score: Math.round(79 * (0.8 + 0.2 * f)),
          description: 'Immediate escrow transfer, gift-card, or UPI verification traps',
        },
        {
          key: 'malware-app',
          label: 'Malicious App Indicators',
          shortLabel: 'Malicious App',
          score: Math.round(68 * (0.8 + 0.2 * f)),
          description: 'Sideloaded APK risks, screen-share & accessibility abuse',
        },
        {
          key: 'social-eng',
          label: 'Social Engineering',
          shortLabel: 'Social Eng.',
          score: Math.round(85 * (0.8 + 0.2 * f)),
          description: 'Isolation tactics, artificial deadlines, emotional panic triggers',
        },
      ],
    },
    detectionTrend: {
      totalLabel: scaleInt(983421, volumeFactor),
      unitLabel: 'Events (Sample)',
      bars: [
        { time: '00:00', events: 240 },
        { time: '01:00', events: 310 },
        { time: '02:00', events: 195 },
        { time: '03:00', events: 420 },
        { time: '04:00', events: 290 },
        { time: '05:00', events: 360 },
        { time: '06:00', events: 480, peak: true },
        { time: '07:00', events: 340 },
        { time: '08:00', events: 410 },
        { time: '09:00', events: 280 },
        { time: '10:00', events: 520, peak: true },
        { time: '11:00', events: 460 },
        { time: '12:00', events: 610, peak: true },
        { time: '13:00', events: 495 },
        { time: '14:00', events: 550 },
        { time: '15:00', events: 690, peak: true },
        { time: '16:00', events: 430 },
        { time: '17:00', events: 640 },
        { time: '18:00', events: 760, peak: true },
        { time: '19:00', events: 685 },
        { time: '20:00', events: 790, peak: true },
        { time: '21:00', events: 590 },
      ].map((b) => ({
        ...b,
        events: Math.round(b.events * f),
      })),
    },
    detectionSequence: {
      alertsValue: (161.35 * volumeFactor).toFixed(2),
      alertsLabel: 'Alerts',
      resolvedValue: (96.15 * volumeFactor).toFixed(2),
      resolvedLabel: 'Resolved',
      windowLabel: timeRange,
      points: [
        { time: '14:16', flagged: 58, cleared: 42 },
        { time: '14:24', flagged: 62, cleared: 44, activeNode: true },
        { time: '14:32', flagged: 74, cleared: 50 },
        { time: '14:36', flagged: 55, cleared: 48 },
        { time: '14:40', flagged: 78, cleared: 54 },
      ],
    },
    detectionEngine: {
      highRisk: { count: scaleInt(89, volumeFactor), status: 'Critical' },
      medium: { count: scaleInt(215, volumeFactor), status: 'Monitoring' },
      low: { count: scaleInt(1203, volumeFactor), status: 'Stable' },
      resolved: { count: scaleInt(532, volumeFactor), status: '+48' },
      coverage: [
        { id: 'phishing-cov', label: 'Phishing Classification', percent: 97, tone: 'primary' },
        { id: 'arrest-cov', label: 'Digital Arrest Detection', percent: 94, tone: 'caution' },
        { id: 'app-cov', label: 'Application Risk Checks', percent: 89, tone: 'primary' },
      ],
    },
    globeArcs: [
      {
        id: 'arc-1',
        from: [37.77, -122.41],
        to: [51.5, -0.12],
        label: 'Illustrative Phishing Relay',
        category: 'Phishing',
      },
      {
        id: 'arc-2',
        from: [28.61, 77.2],
        to: [1.35, 103.81],
        label: 'Illustrative Scam Call Routing',
        category: 'Digital Arrest',
      },
      {
        id: 'arc-3',
        from: [40.71, -74.0],
        to: [-23.55, -46.63],
        label: 'Illustrative Deceptive URL Cluster',
        category: 'Deceptive URLs',
      },
      {
        id: 'arc-4',
        from: [50.11, 8.68],
        to: [35.68, 139.65],
        label: 'Illustrative Malicious APK Mirror',
        category: 'Malicious Apps',
      },
      {
        id: 'arc-5',
        from: [25.2, 55.27],
        to: [19.07, 72.87],
        label: 'Illustrative Impersonation Signal',
        category: 'Digital Arrest',
      },
      {
        id: 'arc-6',
        from: [-33.86, 151.2],
        to: [37.56, 126.97],
        label: 'Illustrative Credential Lure',
        category: 'Phishing',
      },
    ],
  };
}
