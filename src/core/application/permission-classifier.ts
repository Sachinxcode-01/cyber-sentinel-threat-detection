import permissionsCatalogJson from '@/data/application-security/android-permissions.json';
import permissionCategoriesJson from '@/data/application-security/permission-categories.json';
import type {
  AndroidPermissionDefinition,
  ClassifiedPermission,
  PermissionCategory,
  PermissionCategoryMeta,
} from '@/core/application/types';

export const ANDROID_PERMISSION_CATEGORIES =
  permissionCategoriesJson as readonly PermissionCategoryMeta[];

export const ANDROID_PERMISSION_REGISTRY =
  permissionsCatalogJson as readonly AndroidPermissionDefinition[];

const PERMISSION_BY_SHORT_NAME = new Map<string, AndroidPermissionDefinition>();
const PERMISSION_BY_FULL_NAME = new Map<string, AndroidPermissionDefinition>();

for (const def of ANDROID_PERMISSION_REGISTRY) {
  const fullUpper = def.name.trim().toUpperCase();
  const shortUpper = fullUpper.split('.').pop() ?? fullUpper;
  PERMISSION_BY_FULL_NAME.set(fullUpper, def);
  PERMISSION_BY_SHORT_NAME.set(shortUpper, def);
}

export function extractShortPermissionName(permissionName: string): string {
  const trimmed = permissionName.trim();
  const lastDot = trimmed.lastIndexOf('.');
  return (lastDot >= 0 ? trimmed.slice(lastDot + 1) : trimmed).toUpperCase();
}

export function lookupPermissionDefinition(
  permissionName: string,
): AndroidPermissionDefinition | null {
  const upper = permissionName.trim().toUpperCase();
  if (!upper) return null;
  const fullMatch = PERMISSION_BY_FULL_NAME.get(upper);
  if (fullMatch) return fullMatch;
  const short = extractShortPermissionName(upper);
  return PERMISSION_BY_SHORT_NAME.get(short) ?? null;
}

export function classifyPermission(rawPermission: string): ClassifiedPermission {
  const rawName = rawPermission.trim();
  const shortName = extractShortPermissionName(rawName);
  const definition = lookupPermissionDefinition(rawName);

  if (definition) {
    return {
      rawName,
      shortName,
      definition,
      category: definition.category,
      approvalType: definition.approvalType,
      sensitivity: definition.sensitivity,
      plainTitle: definition.displayName,
      securityNote: definition.securityConsiderations[0] ?? definition.description,
    };
  }

  // Fallback heuristics for standard or custom permissions outside the curated registry
  let inferredCategory: PermissionCategory = 'other';
  if (shortName.includes('SMS') || shortName.includes('MMS')) inferredCategory = 'sms';
  else if (shortName.includes('LOCATION')) inferredCategory = 'location';
  else if (shortName.includes('CAMERA')) inferredCategory = 'camera';
  else if (shortName.includes('AUDIO') || shortName.includes('MICROPHONE')) inferredCategory = 'microphone';
  else if (shortName.includes('CONTACT')) inferredCategory = 'contacts';
  else if (shortName.includes('BLUETOOTH')) inferredCategory = 'bluetooth';
  else if (shortName.includes('STORAGE') || shortName.includes('MEDIA')) inferredCategory = 'storage-media';
  else if (shortName.includes('NETWORK') || shortName.includes('WIFI') || shortName.includes('INTERNET')) {
    inferredCategory = 'network';
  } else if (shortName.includes('INSTALL') || shortName.includes('PACKAGE')) {
    inferredCategory = 'app-install';
  }

  return {
    rawName,
    shortName,
    definition: null,
    category: inferredCategory,
    approvalType: 'normal',
    sensitivity: 'low',
    plainTitle: shortName.replace(/_/g, ' '),
    securityNote:
      'Custom or unlisted permission; review official developer documentation before granting sensitive approvals.',
  };
}
