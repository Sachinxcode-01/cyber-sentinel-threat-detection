import registryJson from '@/data/application-security/application-source-registry.json';
import type {
  InstallationSourceId,
  PackageIdentityAssessment,
  PackageIdentitySignal,
  TrustedAppReference,
} from '@/core/application/types';

export interface InstallationSourceMeta {
  id: InstallationSourceId;
  label: string;
  contextRiskWeight: number;
  isUntrustedSideload: boolean;
  summary: string;
}

const REGISTRY = registryJson as {
  sources: InstallationSourceMeta[];
  trustedApps: TrustedAppReference[];
};

export const INSTALLATION_SOURCES: readonly InstallationSourceMeta[] = REGISTRY.sources;
export const TRUSTED_APP_REFERENCES: readonly TrustedAppReference[] = REGISTRY.trustedApps;

export function getInstallationSourceMeta(sourceId: InstallationSourceId): InstallationSourceMeta {
  return (
    INSTALLATION_SOURCES.find((s) => s.id === sourceId) ??
    INSTALLATION_SOURCES[INSTALLATION_SOURCES.length - 1]!
  );
}

/**
 * Evaluates package identifier, app display name, claimed organization, and installation source
 * against verified reference entries without inventing package IDs or assuming package-name
 * matches prove authenticity.
 */
export function assessPackageIdentity(params: {
  packageName?: string | null;
  appLabel?: string | null;
  reportedPublisher?: string | null;
  claimedOrganization?: string | null;
  installationSource: InstallationSourceId;
}): PackageIdentityAssessment {
  const pkg = params.packageName?.trim() || null;
  const label = params.appLabel?.trim() || null;
  const pub = params.reportedPublisher?.trim() || null;
  const claimed = params.claimedOrganization?.trim() || null;
  const sourceMeta = getInstallationSourceMeta(params.installationSource);

  const signals: PackageIdentitySignal[] = [];

  if (!pkg && !label && !claimed) {
    return {
      packageName: null,
      appLabel: null,
      reportedPublisher: pub,
      claimedOrganization: null,
      matchedReference: null,
      status: 'unavailable',
      impersonationSignals: [],
      limitations: [
        'Package identifier and application display name were unavailable for identity comparison.',
      ],
    };
  }

  const pkgLower = pkg?.toLowerCase() ?? '';
  const combinedClaims = `${label ?? ''} ${pub ?? ''} ${claimed ?? ''}`.toLowerCase();

  // 1. Check if packageName matches a reference entry directly
  const exactPkgMatch = pkg
    ? TRUSTED_APP_REFERENCES.find((ref) =>
        ref.verifiedPackageIds.some((id) => id.toLowerCase() === pkgLower),
      ) ?? null
    : null;

  // 2. Check if appLabel or claimedOrganization mentions a reference brand
  const aliasMatches = TRUSTED_APP_REFERENCES.filter((ref) => {
    const orgLower = ref.organization.toLowerCase();
    const appLower = ref.appName.toLowerCase();
    return (
      combinedClaims.includes(appLower) ||
      combinedClaims.includes(orgLower) ||
      ref.aliases.some((alias) => {
        const re = new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        return re.test(combinedClaims);
      })
    );
  });

  if (exactPkgMatch && sourceMeta.isUntrustedSideload) {
    signals.push({
      id: 'ID-PKG-SIDELOAD-001',
      title: 'Known package identifier distributed outside official marketplace',
      severity: 'high',
      weight: 18,
      evidence: `${pkg} via ${sourceMeta.label}`,
      explanation: `Package identifier "${pkg}" matches ${exactPkgMatch.appName}, but an exact package-name match never proves authenticity—especially when distributed via ${sourceMeta.label} without verified signing-key comparison.`,
    });
  }

  for (const ref of aliasMatches) {
    if (pkg && !ref.verifiedPackageIds.some((id) => id.toLowerCase() === pkgLower)) {
      signals.push({
        id: `ID-IMPERSONATION-${ref.id}`,
        title: `Display name or organization claim resembles ${ref.appName}, but package ID differs`,
        severity: sourceMeta.isUntrustedSideload ? 'critical' : 'high',
        weight: sourceMeta.isUntrustedSideload ? 25 : 18,
        evidence: `Claimed: "${label ?? claimed ?? pub}" vs Package: "${pkg}" (official: ${ref.verifiedPackageIds[0]})`,
        explanation: `The application references ${ref.appName} (${ref.organization}), yet declares package identifier "${pkg}" instead of the documented official package identifier (${ref.verifiedPackageIds.join(', ')}).`,
      });
    }
  }

  // Generic suspicious package-name patterns (e.g., lookalike kyc/update suffixes)
  if (
    pkg &&
    /(?:kyc|verify|update|support|echallan|challan|reward|apk-?fix|security-?patch)/i.test(pkg) &&
    sourceMeta.isUntrustedSideload
  ) {
    signals.push({
      id: 'ID-PKG-LURE-PATTERN',
      title: 'Package identifier uses verification/update lure keywords from sideload source',
      severity: 'suspicious',
      weight: 12,
      evidence: pkg,
      explanation:
        'Package identifier contains terms frequently observed in phishing/KYC lure APKs distributed outside official app stores.',
    });
  }

  const matchedReference = exactPkgMatch ?? aliasMatches[0] ?? null;

  let status: PackageIdentityAssessment['status'] = 'unrecognized-package';
  if (signals.some((s) => s.id.startsWith('ID-IMPERSONATION-'))) {
    status = 'potential-impersonation';
  } else if (exactPkgMatch) {
    status = 'reference-package-match';
  }

  return {
    packageName: pkg,
    appLabel: label,
    reportedPublisher: pub,
    claimedOrganization: claimed,
    matchedReference,
    status,
    impersonationSignals: signals,
    limitations: [
      'An exact package-name match alone never proves publisher authenticity because any developer can declare an arbitrary package identifier.',
      'Verified signing-certificate key comparison requires trusted reference fingerprints and full APK signature verification.',
    ],
  };
}
