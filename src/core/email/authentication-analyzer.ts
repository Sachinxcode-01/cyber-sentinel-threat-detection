import type {
  AuthMechanismResult,
  AuthMechanismStatus,
  EmailAuthenticationAssessment,
} from '@/core/email/types';

function mapTokenToStatus(rawToken: string | undefined): AuthMechanismStatus {
  if (!rawToken) return 'unavailable';
  const tok = rawToken.trim().toLowerCase();
  if (tok === 'pass') return 'reported-pass';
  if (tok === 'fail' || tok === 'hardfail') return 'reported-fail';
  if (tok === 'softfail') return 'softfail';
  if (tok === 'neutral') return 'neutral';
  if (tok === 'none') return 'none';
  if (tok === 'temperror') return 'temperror';
  if (tok === 'permerror') return 'permerror';
  if (tok === 'bestguesspass') return 'unknown';
  return 'unknown';
}

function buildMechanismExplanation(
  mechanism: 'SPF' | 'DKIM' | 'DMARC',
  status: AuthMechanismStatus,
): string {
  switch (status) {
    case 'reported-pass':
      return `Submitted header reports ${mechanism} pass. Note: headers can be forged and a reported pass does not guarantee the email is safe.`;
    case 'reported-fail':
      return `Submitted header reports ${mechanism} fail. While this indicates a reported alignment or signature failure, it does not independently prove malicious intent.`;
    case 'softfail':
      return `Submitted header reports ${mechanism} softfail (sending host is not explicitly authorized by SPF policy).`;
    case 'neutral':
      return `Submitted header reports ${mechanism} neutral (policy makes no assertion).`;
    case 'none':
      return `Submitted header reports no ${mechanism} record or signature present.`;
    case 'temperror':
      return `Submitted header reports a temporary ${mechanism} evaluation error.`;
    case 'permerror':
      return `Submitted header reports a permanent ${mechanism} configuration or syntax error.`;
    case 'unavailable':
      return `No ${mechanism} result was present in the submitted headers.`;
    default:
      return `Submitted ${mechanism} status could not be mapped to a standard outcome.`;
  }
}

function extractMechanismToken(
  combinedHeader: string,
  mechanism: 'spf' | 'dkim' | 'dmarc',
): { token?: string; domain?: string } {
  const re = new RegExp(`\\b${mechanism}\\s*=\\s*([a-zA-Z0-9_-]{1,24})`, 'i');
  const match = re.exec(combinedHeader);
  if (!match?.[1]) return {};

  const afterMatch = combinedHeader.slice(match.index, match.index + 160);
  const domainMatch =
    mechanism === 'dkim'
      ? /\bheader\.d\s*=\s*([A-Za-z0-9.-]+)/i.exec(afterMatch)
      : mechanism === 'spf'
        ? /\bsmtp\.(?:mailfrom|helo)\s*=\s*([^\s;]+)/i.exec(afterMatch)
        : /\bheader\.from\s*=\s*([A-Za-z0-9.-]+)/i.exec(afterMatch);

  return {
    token: match[1],
    domain: domainMatch?.[1]?.replace(/^[^@]+@/, ''),
  };
}

/**
 * Parses Authentication-Results headers strictly as reported header metadata.
 * Never claims independent cryptographic or DNS verification.
 */
export function analyzeEmailAuthentication(
  rawAuthHeaders: string[],
): EmailAuthenticationAssessment {
  const cleaned = rawAuthHeaders.map((h) => h.trim()).filter(Boolean);
  const hasAuthenticationResultsHeader = cleaned.length > 0;
  const combined = cleaned.join(' ; ');

  const spfRaw = hasAuthenticationResultsHeader ? extractMechanismToken(combined, 'spf') : {};
  const dkimRaw = hasAuthenticationResultsHeader ? extractMechanismToken(combined, 'dkim') : {};
  const dmarcRaw = hasAuthenticationResultsHeader ? extractMechanismToken(combined, 'dmarc') : {};

  const spfStatus = hasAuthenticationResultsHeader ? mapTokenToStatus(spfRaw.token) : 'unavailable';
  const dkimStatus = hasAuthenticationResultsHeader ? mapTokenToStatus(dkimRaw.token) : 'unavailable';
  const dmarcStatus = hasAuthenticationResultsHeader ? mapTokenToStatus(dmarcRaw.token) : 'unavailable';

  const spf: AuthMechanismResult = {
    mechanism: 'SPF',
    status: spfStatus,
    rawToken: spfRaw.token,
    domain: spfRaw.domain,
    explanation: buildMechanismExplanation('SPF', spfStatus),
  };

  const dkim: AuthMechanismResult = {
    mechanism: 'DKIM',
    status: dkimStatus,
    rawToken: dkimRaw.token,
    domain: dkimRaw.domain,
    explanation: buildMechanismExplanation('DKIM', dkimStatus),
  };

  const dmarc: AuthMechanismResult = {
    mechanism: 'DMARC',
    status: dmarcStatus,
    rawToken: dmarcRaw.token,
    domain: dmarcRaw.domain,
    explanation: buildMechanismExplanation('DMARC', dmarcStatus),
  };

  const anomalies: string[] = [];
  if (spfStatus === 'reported-fail' || spfStatus === 'softfail') {
    anomalies.push(`Reported SPF status is ${spfStatus}.`);
  }
  if (dkimStatus === 'reported-fail') {
    anomalies.push('Reported DKIM signature status is fail.');
  }
  if (dmarcStatus === 'reported-fail') {
    anomalies.push('Reported DMARC policy evaluation is fail.');
  }
  if (cleaned.length > 1) {
    anomalies.push(
      `Multiple Authentication-Results headers (${cleaned.length}) found; verify which mail server added each header.`,
    );
  }

  return {
    provenanceLabel: 'Reported email authentication results',
    disclaimer:
      'Reported email authentication results are parsed from submitted headers without live DNS or cryptographic verification. Pasted headers can be forged; a reported pass does not prove legitimacy, and a reported failure alone does not prove malicious intent.',
    hasAuthenticationResultsHeader,
    spf,
    dkim,
    dmarc,
    rawAuthenticationResults: cleaned.slice(0, 6),
    anomalies,
  };
}
