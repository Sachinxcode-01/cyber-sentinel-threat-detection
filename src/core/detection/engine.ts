import {
  classifyCommunicationChannel,
  classifyInputType,
  detectEducationalContext,
  detectProtectiveGuidance,
} from '@/core/detection/classifier';
import {
  extractApkIndicators,
  runApplicationDetector,
} from '@/core/detection/detectors/application.detector';
import { runCredentialTheftDetector } from '@/core/detection/detectors/credential-theft.detector';
import { runDigitalArrestDetector } from '@/core/detection/detectors/digital-arrest.detector';
import { extractCoercionEntities } from '@/core/detection/detectors/entity-extractor';
import { runFinancialFraudDetector } from '@/core/detection/detectors/financial-fraud.detector';
import { runImpersonationDetector } from '@/core/detection/detectors/impersonation.detector';
import { runPhishingDetector } from '@/core/detection/detectors/phishing.detector';
import { runSmishingDetector } from '@/core/detection/detectors/smishing.detector';
import {
  buildManipulationIndicators,
  runSocialEngineeringDetector,
} from '@/core/detection/detectors/social-engineering.detector';
import { runUrlDetector } from '@/core/detection/detectors/url.detector';
import { normalizeTextForDetection } from '@/core/detection/normalizer';
import type {
  AssessmentCoverage,
  CommunicationAssessment,
  CommunicationChannel,
  CommunicationSenderContext,
  CommunicationThreatCategory,
  DetectionFinding,
  DetectorContext,
  ExtractedIocs,
  InputTypePreference,
  ScannerMode,
  ScanResult,
} from '@/core/detection/types';
import { extractUrlsWithSpans } from '@/core/detection/url-extractor';
import { analyzeEmailAuthentication } from '@/core/email/authentication-analyzer';
import { parseEmailSubmission, type EmailSubmissionInput } from '@/core/email/email-parser';
import { analyzeSenderIdentity } from '@/core/email/sender-analyzer';
import type {
  AttachmentIndicator,
  EmailAuthenticationAssessment,
  ParsedEmailResult,
  SenderAssessment,
} from '@/core/email/types';
import { buildSafetyRecommendations } from '@/core/scoring/recommendations';
import { RULES_VERSION, SCORING_ENGINE_VERSION, SIGNAL_WEIGHTS } from '@/core/scoring/risk-weights';
import {
  buildPlainEnglishExplanations,
  calculateExplainableScore,
  computeThreatVectorScores,
} from '@/core/scoring/scoring-engine';
import { validateScanInput } from '@/core/security/input-validation';
import { PROCESSING_LIMITS } from '@/core/security/processing-limits';
import { redactSensitiveText } from '@/core/security/redaction';
import { truncateSafely } from '@/core/security/sanitization';

export const PHASE04_LIMITATIONS: readonly string[] = [
  'Heuristic indicator assessment only — risk scores reflect matched structural, linguistic, sender, and optional reputation patterns, not a statistical probability of fraud.',
  'Reported email authentication results (SPF/DKIM/DMARC) are parsed from submitted headers without live DNS or cryptographic verification; headers can be forged.',
  'Attachment assessment inspects metadata only — file contents are never executed or scanned for malware binaries.',
  'External URL reputation lookups are strictly optional, require explicit user consent, and never receive full email bodies or SMS messages.',
  'CyberSentinel never visits, crawls, renders, or follows redirects on submitted URLs or email remote images.',
  'False positives and false negatives remain possible; primary rule coverage targets English and South Asian / Indian scam patterns.',
];

let scanCounter = 0;

function createScanId(): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return `cs-${globalThis.crypto.randomUUID().slice(0, 12)}`;
  }
  scanCounter += 1;
  return `cs-${Date.now().toString(36)}-${scanCounter}`;
}

export interface AnalyzeThreatOptions {
  mode?: ScannerMode;
  inputType?: InputTypePreference;
  channel?: CommunicationChannel;
  senderContext?: CommunicationSenderContext;
  /** Optional explicit timestamp override for deterministic tests. */
  analyzedAt?: string;
}

export interface AnalyzeCommunicationInput {
  content?: string;
  mode?: ScannerMode;
  inputType?: InputTypePreference;
  channel?: CommunicationChannel;
  senderContext?: CommunicationSenderContext;
  email?: EmailSubmissionInput;
  analyzedAt?: string;
}

export type AnalyzeThreatOutcome =
  | { success: true; data: ScanResult }
  | {
      success: false;
      code:
        | 'INVALID_INPUT'
        | 'INVALID_EMAIL_FORMAT'
        | 'OVERSIZED_EMAIL'
        | 'PARSING_FAILURE'
        | 'EXCESSIVE_MIME_DEPTH';
      error: string;
    };

export function deriveCommunicationCategories(
  findings: DetectionFinding[],
): CommunicationThreatCategory[] {
  const weights = new Map<CommunicationThreatCategory, number>();
  for (const f of findings) {
    let cat: CommunicationThreatCategory = f.communicationCategory ?? 'social-engineering';
    if (!f.communicationCategory) {
      if (f.signalGroup === 'credential-solicitation') cat = 'credential-phishing';
      else if (f.signalGroup === 'account-threat') cat = 'fake-account-suspension';
      else if (f.signalGroup === 'deceptive-domain' || f.signalGroup === 'dangerous-url-scheme') {
        cat = 'deceptive-url';
      } else if (f.signalGroup === 'authority-impersonation') cat = 'government-impersonation';
      else if (f.signalGroup === 'arrest-threat' || f.signalGroup === 'coercive-isolation') {
        cat = 'digital-arrest';
      } else if (
        f.signalGroup === 'financial-demand' ||
        f.signalGroup === 'financial-handle-coercion' ||
        f.signalGroup === 'crypto-scam-indicator'
      ) {
        cat = 'financial-coercion';
      } else if (f.signalGroup === 'apk-installation' || f.signalGroup === 'risky-permissions') {
        cat = 'malicious-app-promotion';
      } else if (f.category === 'phishing') {
        cat = 'banking-phishing';
      }
    }
    weights.set(cat, (weights.get(cat) ?? 0) + f.weight);
  }

  const ordered = Array.from(weights.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([cat]) => cat);

  if (ordered.length === 0) {
    return ['insufficient-evidence'];
  }
  return ordered;
}

function buildEmailMetadataFindings(params: {
  senderAssessment?: SenderAssessment;
  emailAuthentication?: EmailAuthenticationAssessment;
  attachments: AttachmentIndicator[];
  hasUrgencyOrLureInBody: boolean;
}): DetectionFinding[] {
  const findings: DetectionFinding[] = [];
  const { senderAssessment, emailAuthentication, attachments, hasUrgencyOrLureInBody } = params;

  if (senderAssessment) {
    for (const m of senderAssessment.mismatches) {
      const isReplyTo = m.kind === 'reply-to-domain-difference' || m.kind === 'return-path-domain-difference';
      if (m.severity === 'low') {
        // Low-severity Return-Path operational divergence is recorded in senderAssessment without inflating risk
        continue;
      }
      findings.push({
        id: `EMAIL-${m.kind}`,
        ruleId: isReplyTo ? 'EMAIL-REPLYTO-001' : 'EMAIL-SENDER-001',
        ruleVersion: '2026.12.0-phase04',
        signalGroup: isReplyTo ? 'reply-to-mismatch' : 'sender-impersonation',
        category: 'phishing',
        communicationCategory:
          m.kind === 'brand-domain-impersonation' || m.kind === 'display-name-brand-claim'
            ? 'banking-phishing'
            : 'credential-phishing',
        title: m.title,
        description: `${m.explanation} ${m.contextualNote}`,
        evidence:
          senderAssessment.maskedSenderAddress ??
          senderAssessment.senderDomain ??
          'Submitted sender header',
        severity: m.severity,
        weight: isReplyTo
          ? m.severity === 'high'
            ? SIGNAL_WEIGHTS['reply-to-mismatch']
            : 6
          : m.severity === 'high'
            ? SIGNAL_WEIGHTS['sender-impersonation']
            : 12,
      });
    }
  }

  if (emailAuthentication && emailAuthentication.hasAuthenticationResultsHeader) {
    const failedMechanisms = [
      emailAuthentication.spf,
      emailAuthentication.dkim,
      emailAuthentication.dmarc,
    ].filter((m) => m.status === 'reported-fail' || m.status === 'softfail');

    if (failedMechanisms.length > 0) {
      const names = failedMechanisms.map((m) => `${m.mechanism}=${m.status}`).join(', ');
      // A reported failure alone should remain moderate unless paired with other indicators
      const baseWeight =
        failedMechanisms.length >= 2 || hasUrgencyOrLureInBody
          ? SIGNAL_WEIGHTS['authentication-anomaly']
          : 8;
      findings.push({
        id: 'EMAIL-AUTH-FAIL-001',
        ruleId: 'EMAIL-AUTH-001',
        ruleVersion: '2026.12.0-phase04',
        signalGroup: 'authentication-anomaly',
        category: 'phishing',
        communicationCategory: 'business-email-compromise',
        title: `Reported email authentication failure (${names})`,
        description:
          'Submitted Authentication-Results header reports a failure or softfail. Note: reported failures alone do not establish malicious intent and header provenance is unverified.',
        evidence: names,
        severity: failedMechanisms.length >= 2 ? 'suspicious' : 'caution',
        weight: baseWeight,
      });
    }
  }

  for (const att of attachments) {
    if (att.isExecutableOrScript || att.hasMultipleExtensions || att.hasMimeMismatch) {
      findings.push({
        id: `EMAIL-ATT-${att.id}`,
        ruleId: 'EMAIL-ATT-001',
        ruleVersion: '2026.12.0-phase04',
        signalGroup: 'attachment-risk',
        category: 'malicious-application',
        communicationCategory: 'malicious-app-promotion',
        title: `High-risk attachment metadata: ${att.filename}`,
        description: `${att.warnings.join(' ')} ${att.assessmentNotice}`,
        evidence: `${att.filename} (${att.declaredMimeType})`,
        severity: att.riskLevel,
        weight:
          att.riskLevel === 'critical' || att.riskLevel === 'high'
            ? SIGNAL_WEIGHTS['attachment-risk']
            : 12,
      });
    }
  }

  return findings;
}

function runCorePipeline(params: {
  original: string;
  mode: ScannerMode;
  inputTypePref: InputTypePreference;
  channel: CommunicationChannel;
  channelSource: 'auto' | 'manual';
  channelConfidence: 'high' | 'medium' | 'low';
  senderContext?: CommunicationSenderContext;
  parsedEmail?: ParsedEmailResult;
  senderAssessment?: SenderAssessment;
  emailAuthentication?: EmailAuthenticationAssessment;
  analyzedAt?: string;
}): AnalyzeThreatOutcome {
  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const {
    original,
    mode,
    inputTypePref,
    channel,
    channelSource,
    channelConfidence,
    senderContext,
    parsedEmail,
    senderAssessment,
    emailAuthentication,
    analyzedAt,
  } = params;

  const extractedUrls = extractUrlsWithSpans(original);
  const inputType = classifyInputType(original, extractedUrls, inputTypePref, mode);
  const { normalized, offsetMap } = normalizeTextForDetection(original);
  const hasProtectiveGuidance = detectProtectiveGuidance(normalized);
  const hasEducationalContext = detectEducationalContext(normalized);

  const ctx: DetectorContext = {
    original,
    normalized,
    offsetMap,
    inputType,
    mode,
    channel,
    channelSource,
    extractedUrls,
    hasProtectiveGuidance,
    hasEducationalContext,
    senderContext,
  };

  const urlOutput = runUrlDetector(ctx);
  const credentialOut = runCredentialTheftDetector(ctx);
  const phishingFindings = runPhishingDetector(ctx);
  const smishingFindings = runSmishingDetector(ctx);
  const impersonationFindings = runImpersonationDetector(ctx, urlOutput.urlAnalyses);
  const digitalArrestFindings = runDigitalArrestDetector(ctx);
  const appFindings = runApplicationDetector(ctx);
  const socialFindings = runSocialEngineeringDetector(ctx);

  const bodyInitialFindings = [
    ...phishingFindings,
    ...smishingFindings,
    ...impersonationFindings,
    ...credentialOut.findings,
    ...urlOutput.findings,
    ...digitalArrestFindings,
    ...appFindings,
    ...socialFindings,
  ];

  const hasUrgencyOrCoercionContext = bodyInitialFindings.some(
    (f) =>
      f.signalGroup === 'artificial-urgency' ||
      f.signalGroup === 'arrest-threat' ||
      f.signalGroup === 'coercive-isolation' ||
      f.signalGroup === 'authority-impersonation' ||
      f.signalGroup === 'financial-demand' ||
      f.signalGroup === 'account-threat' ||
      f.signalGroup === 'payment-redirection' ||
      f.signalGroup === 'bec-indicator',
  );

  const coercionEntities = extractCoercionEntities(original);
  const financialOut = runFinancialFraudDetector(ctx, hasUrgencyOrCoercionContext);
  const apkIndicators = extractApkIndicators(original);

  const emailMetaFindings = buildEmailMetadataFindings({
    senderAssessment,
    emailAuthentication,
    attachments: parsedEmail?.attachments ?? [],
    hasUrgencyOrLureInBody:
      hasUrgencyOrCoercionContext || urlOutput.findings.length > 0 || credentialOut.findings.length > 0,
  });

  const rawFindings = [
    ...bodyInitialFindings,
    ...financialOut.findings,
    ...emailMetaFindings,
  ];
  const scoring = calculateExplainableScore(rawFindings);
  const extractedUrlsList = urlOutput.urlDetails.map((u) => u.rawDefanged);

  const uniqueDomains = Array.from(
    new Set(
      urlOutput.urlAnalyses
        .map((a) => a.domainInfo.registrableDomain)
        .filter((d): d is string => Boolean(d)),
    ),
  );

  const extractedIocs: ExtractedIocs = {
    urls: extractedUrlsList,
    domains: uniqueDomains.map((domain) => ({
      domain,
      ageDays: null,
      createdAt: null,
      rdapStatus: 'skipped',
      newlyRegistered: false,
    })),
    upiIds: financialOut.upiIds,
    bankAccounts: financialOut.bankAccounts,
    ifscCodes: financialOut.ifscCodes,
    cryptoAddresses: financialOut.cryptoAddresses,
    phoneNumbers: coercionEntities.phoneNumbers,
    claimedAgencies: coercionEntities.claimedAgencies,
    badgeOrCaseNumbers: coercionEntities.badgeOrCaseNumbers,
    apkPermissions: apkIndicators.permissions,
    c2Webhooks: apkIndicators.c2Webhooks,
    suspiciousIps: apkIndicators.suspiciousIps,
    sha256Hashes: apkIndicators.sha256Hashes,
  };

  const vectorScores = computeThreatVectorScores(
    scoring.scoreContributions,
    scoring.deduplicatedFindings,
  );
  const explanations = buildPlainEnglishExplanations(
    scoring.deduplicatedFindings,
    scoring.contextualModifiers,
    extractedIocs,
  );
  const recommendations = buildSafetyRecommendations({
    categories: scoring.categories,
    riskLevel: scoring.riskLevel,
    findings: scoring.deduplicatedFindings,
    hasUrls: urlOutput.urlDetails.length > 0,
  });

  const manipulationIndicators = buildManipulationIndicators(scoring.deduplicatedFindings);
  const commCategories = deriveCommunicationCategories(scoring.deduplicatedFindings);

  const missingInputs: string[] = [];
  if (channel === 'email') {
    if (!senderAssessment?.senderAddress) {
      missingInputs.push('Sender email address was not provided.');
    }
    if (!emailAuthentication?.hasAuthenticationResultsHeader) {
      missingInputs.push(
        'Email Authentication-Results headers were unavailable (SPF/DKIM/DMARC status unknown).',
      );
    }
    if (!parsedEmail || parsedEmail.headers.length === 0) {
      missingInputs.push('Full RFC 5322 routing headers were not provided (content-only assessment).');
    }
  } else if (channel === 'unknown') {
    missingInputs.push('Communication channel could not be reliably inferred from pasted text alone.');
  }

  const coverage: AssessmentCoverage = {
    channelDetection: channelSource === 'manual' ? 'manual' : channel === 'unknown' ? 'incomplete' : 'completed',
    contentAnalysis: 'completed',
    urlExtraction: urlOutput.urlDetails.length > 0 ? 'completed' : 'skipped',
    senderAnalysis:
      channel === 'email'
        ? senderAssessment?.senderAddress
          ? 'completed'
          : 'not-provided'
        : senderContext?.smsSenderId
          ? 'completed'
          : 'not-applicable',
    headerAuthentication:
      channel === 'email'
        ? emailAuthentication?.hasAuthenticationResultsHeader
          ? 'completed'
          : 'unavailable'
        : 'not-applicable',
    attachmentMetadata:
      channel === 'email'
        ? (parsedEmail?.attachments.length ?? 0) > 0
          ? 'completed'
          : 'none-present'
        : 'not-applicable',
    externalReputation: 'not-run',
    summaryLabel:
      missingInputs.length > 0
        ? `Partial local coverage (${missingInputs.length} optional input missing)`
        : 'Full local communication coverage',
    missingInputs,
  };

  const limitations = [...PHASE04_LIMITATIONS];
  if (parsedEmail?.warnings.length) {
    limitations.push(...parsedEmail.warnings);
  }
  if (senderContext?.whatsappContactType && senderContext.whatsappContactType !== 'unspecified') {
    limitations.push(
      `Messaging sender relationship ("${senderContext.whatsappContactType}") is user-reported context, not independently verified.`,
    );
  }

  const communicationAssessment: CommunicationAssessment = {
    channel,
    channelSource,
    channelConfidence,
    categories: commCategories,
    senderAssessment,
    emailAuthentication,
    parsedEmailSummary: parsedEmail
      ? {
          inputFormat: parsedEmail.inputFormat,
          subject: parsedEmail.subject,
          fromRaw: parsedEmail.fromRaw,
          replyToRaw: parsedEmail.replyToRaw,
          returnPathRaw: parsedEmail.returnPathRaw,
          toRaw: parsedEmail.toRaw,
          dateRaw: parsedEmail.dateRaw,
          messageIdSanitized: parsedEmail.messageIdSanitized,
          contentType: parsedEmail.contentType,
          headers: parsedEmail.headers,
          receivedHops: parsedEmail.receivedHops,
          warnings: parsedEmail.warnings,
          truncated: parsedEmail.truncated,
        }
      : undefined,
    attachmentIndicators: parsedEmail?.attachments ?? [],
    manipulationIndicators,
    sensitiveDataIndicators: credentialOut.sensitiveDataIndicators,
    findings: scoring.deduplicatedFindings,
    coverage,
    limitations: Array.from(new Set(limitations)),
  };

  const finishedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const durationMs = Math.max(1, Math.round((finishedAt - startedAt) * 100) / 100);
  const hasUrls = urlOutput.urlDetails.length > 0;

  const result: ScanResult = {
    scanId: createScanId(),
    engineVersion: SCORING_ENGINE_VERSION,
    rulesVersion: RULES_VERSION,
    inputType,
    riskScore: scoring.riskScore,
    riskLevel: scoring.riskLevel,
    categories: scoring.categories,
    findings: scoring.deduplicatedFindings,
    scoreContributions: scoring.scoreContributions,
    contextualModifiers: scoring.contextualModifiers,
    recommendations,
    extractedUrls: extractedUrlsList,
    urlDetails: urlOutput.urlDetails,
    urlAnalyses: urlOutput.urlAnalyses,
    detectedLanguageHints: coercionEntities.languageHints,
    vectorScores,
    explanations,
    extractedIocs,
    reputation: hasUrls
      ? {
          assessmentStatus: 'local-only',
          coverageLabel:
            'Local structural, domain & Unicode analysis completed (external lookup not run)',
          providers: [],
          distinctThreatCategories: [],
          hasListedThreat: false,
          checkedAt: null,
          coverage: {
            localStructural: 'completed',
            domainAnalysis: 'completed',
            unicodeInspection: 'completed',
            assessmentStatus: 'local-only',
            coverageLabel: 'Local analysis only',
          },
        }
      : undefined,
    analyzedAt: analyzedAt ?? new Date().toISOString(),
    durationMs,
    limitations: communicationAssessment.limitations,
    analyzedContentPreview: truncateSafely(redactSensitiveText(original), 180),
    channel,
    communicationAssessment,
  };

  return { success: true, data: result };
}

/**
 * Pure, deterministic threat detection pipeline (backward-compatible across Phases 02–04).
 * Never touches browser DOM, localStorage, or external network destinations.
 */
export function analyzeThreat(
  rawContent: string,
  options: AnalyzeThreatOptions = {},
): AnalyzeThreatOutcome {
  const mode = options.mode ?? 'unified';
  const inputTypePref = options.inputType ?? 'auto';

  const validated = validateScanInput(rawContent, mode, inputTypePref);
  if (!validated.success) {
    return {
      success: false,
      code: 'INVALID_INPUT',
      error: validated.error,
    };
  }

  const original = validated.data.content;
  const channelInfo = classifyCommunicationChannel(original, {
    manualChannel: options.channel,
    mode,
  });

  // If raw email headers are present inside pasted text, extract sender & auth metadata safely
  let parsedEmail: ParsedEmailResult | undefined;
  let senderAssessment: SenderAssessment | undefined;
  let emailAuthentication: EmailAuthenticationAssessment | undefined;

  if (channelInfo.channel === 'email' && /(?:^|\n)\s*(?:from|reply-to|authentication-results):/i.test(original)) {
    const parsed = parseEmailSubmission({ rawEml: original });
    if (parsed.success) {
      parsedEmail = parsed;
      senderAssessment = analyzeSenderIdentity({
        fromRaw: parsed.fromRaw,
        replyToRaw: parsed.replyToRaw,
        returnPathRaw: parsed.returnPathRaw,
        subject: parsed.subject,
        bodyText: parsed.combinedBodyText || original,
      });
      emailAuthentication = analyzeEmailAuthentication(parsed.authenticationResultsRaw);
    }
  } else if (options.senderContext?.senderAddress || options.senderContext?.replyToAddress) {
    senderAssessment = analyzeSenderIdentity({
      fromRaw: options.senderContext.senderAddress ?? '',
      replyToRaw: options.senderContext.replyToAddress,
      subject: options.senderContext.subject,
      bodyText: original,
    });
    emailAuthentication = analyzeEmailAuthentication([]);
  }

  return runCorePipeline({
    original,
    mode,
    inputTypePref,
    channel: channelInfo.channel,
    channelSource: channelInfo.source,
    channelConfidence: channelInfo.confidence,
    senderContext: options.senderContext,
    parsedEmail,
    senderAssessment,
    emailAuthentication,
    analyzedAt: options.analyzedAt,
  });
}

/**
 * Structured communication analysis entrypoint supporting Email (.eml, headers, manual fields),
 * SMS (with optional sender ID), WhatsApp (with optional sender relationship), and Phishing modes.
 */
export function analyzeCommunication(
  input: AnalyzeCommunicationInput,
): AnalyzeThreatOutcome {
  const mode = input.mode ?? (input.email ? 'email' : 'phishing');
  const inputTypePref = input.inputType ?? 'auto';

  if (input.email) {
    const parsed = parseEmailSubmission(input.email);
    if (!parsed.success) {
      return {
        success: false,
        code: parsed.code,
        error: parsed.error,
      };
    }

    const composedText = [
      parsed.subject ? `Subject: ${parsed.subject}` : '',
      parsed.combinedBodyText,
    ]
      .filter(Boolean)
      .join('\n\n')
      .trim();

    if (composedText.length < PROCESSING_LIMITS.minTextChars) {
      return {
        success: false,
        code: 'INVALID_INPUT',
        error: 'Please enter email body or subject text (at least 4 characters) to analyze.',
      };
    }

    if (composedText.length > PROCESSING_LIMITS.maxTextChars) {
      return {
        success: false,
        code: 'OVERSIZED_EMAIL',
        error: `Extracted email text exceeds the ${PROCESSING_LIMITS.maxTextChars.toLocaleString('en-US')} character inspection limit. Please trim long threads rather than submitting truncated assessments.`,
      };
    }

    const senderAssessment = analyzeSenderIdentity({
      fromRaw: parsed.fromRaw,
      replyToRaw: parsed.replyToRaw,
      returnPathRaw: parsed.returnPathRaw,
      subject: parsed.subject,
      bodyText: parsed.combinedBodyText,
    });
    const emailAuthentication = analyzeEmailAuthentication(parsed.authenticationResultsRaw);

    return runCorePipeline({
      original: composedText,
      mode: 'email',
      inputTypePref,
      channel: 'email',
      channelSource: 'manual',
      channelConfidence: 'high',
      senderContext: {
        ...input.senderContext,
        senderAddress: parsed.fromRaw || input.senderContext?.senderAddress,
        replyToAddress: parsed.replyToRaw || input.senderContext?.replyToAddress,
        subject: parsed.subject || input.senderContext?.subject,
      },
      parsedEmail: parsed,
      senderAssessment,
      emailAuthentication,
      analyzedAt: input.analyzedAt,
    });
  }

  return analyzeThreat(input.content ?? '', {
    mode,
    inputType: inputTypePref,
    channel: input.channel,
    senderContext: input.senderContext,
    analyzedAt: input.analyzedAt,
  });
}
