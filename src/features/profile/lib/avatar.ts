import {
  styles as inkfolkStyles,
  type Gender,
  type StyleId,
  type TraitsFor,
} from 'inkfolk';

export const INKFOLK_STYLE_IDS = ['folk', 'ink', 'studio', 'clay', 'doodle', 'pop'] as const;
export const AVATAR_GENDER_OPTIONS = ['auto', 'feminine', 'masculine'] as const;

export type AvatarGenderPreference = (typeof AVATAR_GENDER_OPTIONS)[number];

export interface InkfolkCategoryOption {
  id: StyleId;
  name: string;
  category: string;
  description: string;
}

export const INKFOLK_CATEGORY_OPTIONS: readonly InkfolkCategoryOption[] = inkfolkStyles.map(
  (entry) => ({
    id: entry.id,
    name: entry.name,
    category: entry.category,
    description: entry.description,
  }),
);

export function isInkfolkStyleId(value: unknown): value is StyleId {
  return typeof value === 'string' && (INKFOLK_STYLE_IDS as readonly string[]).includes(value);
}

export function isAvatarGenderPreference(value: unknown): value is AvatarGenderPreference {
  return (
    typeof value === 'string' && (AVATAR_GENDER_OPTIONS as readonly string[]).includes(value)
  );
}

/**
 * Selects a default Inkfolk style category based on the user's authentication provider
 * when no explicit style preference has been saved yet.
 */
export function resolveDefaultAvatarStyle(providers: readonly string[]): StyleId {
  const normalized = providers.map((p) => p.trim().toLowerCase());
  if (normalized.includes('github')) return 'ink';
  if (normalized.includes('google')) return 'folk';
  return 'studio';
}

export function parseAvatarPreferencesFromMetadata(
  metadata: Record<string, unknown> | undefined,
  providers: readonly string[],
): {
  avatarStyle: StyleId;
  avatarGender: AvatarGenderPreference;
} {
  const rawStyle = metadata?.avatar_style;
  const rawGender = metadata?.avatar_gender;

  return {
    avatarStyle: isInkfolkStyleId(rawStyle) ? rawStyle : resolveDefaultAvatarStyle(providers),
    avatarGender: isAvatarGenderPreference(rawGender) ? rawGender : 'auto',
  };
}

export function buildInkfolkTraits<S extends StyleId>(
  gender: AvatarGenderPreference,
): TraitsFor<S> | undefined {
  if (gender === 'auto') return undefined;
  return { gender: gender as Gender } as TraitsFor<S>;
}

/**
 * Inkfolk requires a non-empty seed string between 1 and 128 characters.
 */
export function resolveUserAvatarSeed(primarySeed: string | null | undefined, fallback?: string): string {
  const candidate = (primarySeed ?? '').trim() || (fallback ?? '').trim();
  if (!candidate) return 'cybersentinel-member';
  return candidate.slice(0, 128);
}

