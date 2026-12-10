import combinationRulesJson from '@/data/application-security/permission-combinations.json';
import {
  classifyPermission,
  extractShortPermissionName,
} from '@/core/application/permission-classifier';
import type {
  ClassifiedPermission,
  PermissionAnalysisResult,
  PermissionCombinationMatch,
  PermissionCombinationRule,
} from '@/core/application/types';

export const PERMISSION_COMBINATION_RULES =
  combinationRulesJson as readonly PermissionCombinationRule[];

/**
 * Context-aware analyzer of declared/requested Android permissions and capability combinations.
 * Deduplicates correlated permissions and treats combinations as explanatory indicators
 * rather than standalone malware verdicts.
 */
export function analyzeAndroidPermissions(
  permissions: string[],
  options: {
    hasUntrustedSourceContext?: boolean;
    claimedPurpose?: string;
  } = {},
): PermissionAnalysisResult {
  const uniqueRaw = Array.from(
    new Set(permissions.map((p) => p.trim()).filter((p) => p.length > 0)),
  );

  const classified: ClassifiedPermission[] = uniqueRaw.map(classifyPermission);
  const shortSet = new Set(classified.map((c) => c.shortName));

  const unknownPermissions = classified
    .filter((c) => c.definition === null)
    .map((c) => c.rawName);

  const categoryCounts: Record<string, number> = {};
  let runtimeSensitiveCount = 0;
  let specialCapabilityCount = 0;
  let normalCount = 0;

  for (const item of classified) {
    categoryCounts[item.category] = (categoryCounts[item.category] ?? 0) + 1;
    if (
      item.approvalType === 'special-access' ||
      item.approvalType === 'manifest-service' ||
      item.sensitivity === 'special'
    ) {
      specialCapabilityCount += 1;
    } else if (item.approvalType === 'runtime-dangerous') {
      runtimeSensitiveCount += 1;
    } else {
      normalCount += 1;
    }
  }

  const combinations: PermissionCombinationMatch[] = [];
  const seenComboIds = new Set<string>();

  for (const rule of PERMISSION_COMBINATION_RULES) {
    if (rule.requiresSuspiciousContext && !options.hasUntrustedSourceContext) {
      continue;
    }

    const matchedGroups: string[] = [];
    let allGroupsSatisfied = true;

    for (const group of rule.requiredGroups) {
      const hit = group.find((permShort) => shortSet.has(extractShortPermissionName(permShort)));
      if (!hit) {
        allGroupsSatisfied = false;
        break;
      }
      matchedGroups.push(extractShortPermissionName(hit));
    }

    if (allGroupsSatisfied && !seenComboIds.has(rule.id)) {
      seenComboIds.add(rule.id);
      combinations.push({
        id: rule.id,
        title: rule.title,
        severity: rule.severity,
        weight: rule.weight,
        matchedPermissions: Array.from(new Set(matchedGroups)),
        explanation: rule.explanation,
        legitimatePossibilities: rule.legitimatePossibilities,
      });
    }
  }

  return {
    requestedPermissions: classified,
    unknownPermissions,
    combinations,
    categoryCounts,
    runtimeSensitiveCount,
    specialCapabilityCount,
    normalCount,
    limitations: [
      'Requested permissions reflect static manifest declarations or user selections only; they do not establish whether the user granted them or how the app behaves at runtime.',
      'Legitimate applications (such as banking, messaging, accessibility, or device-management tools) can legitimately require sensitive permissions.',
    ],
  };
}
