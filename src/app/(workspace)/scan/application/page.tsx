import type { Metadata } from 'next';
import type { ApplicationAnalysisMode } from '@/core/application/types';
import { ApplicationScanner } from '@/features/application-security/components/application-scanner';

export const metadata: Metadata = {
  title: 'Application Security Inspector',
  description:
    'Assess suspicious installation links, Android APK static metadata, permission combinations, and optional SHA-256 hash reputation indicators locally.',
};

const VALID_MODES = new Set<ApplicationAnalysisMode>([
  'apk-file',
  'install-url',
  'permissions',
  'file-hash',
  'install-message',
]);

export default async function ApplicationScanPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolved = searchParams ? await searchParams : {};
  const rawMode = typeof resolved.mode === 'string' ? resolved.mode : 'apk-file';
  const initialMode: ApplicationAnalysisMode = VALID_MODES.has(rawMode as ApplicationAnalysisMode)
    ? (rawMode as ApplicationAnalysisMode)
    : 'apk-file';

  const rawPerms = typeof resolved.perms === 'string' ? resolved.perms : '';
  const initialPermissions = rawPerms
    .split(',')
    .map((p) => p.trim())
    .filter((p) => p.length > 0 && p.length <= 120)
    .slice(0, 60);

  return (
    <ApplicationScanner
      initialMode={initialMode}
      initialPermissions={initialPermissions}
    />
  );
}
