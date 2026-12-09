import type { Metadata } from 'next';
import { EmergencyWorkspace } from '@/features/emergency/components/emergency-workspace';
import { parseEmergencySituationParam } from '@/features/emergency/schemas/emergency.schema';

export const metadata: Metadata = {
  title: 'Emergency Help',
  description:
    'Immediate containment steps and official reporting helplines (India 1930 and cybercrime.gov.in) for active cyber fraud and digital arrest incidents.',
};

export default async function EmergencyPage({
  searchParams,
}: {
  searchParams?: Promise<{ situation?: string | string[] }>;
}) {
  const resolved = searchParams ? await searchParams : undefined;
  const rawSituation = Array.isArray(resolved?.situation)
    ? resolved.situation[0]
    : resolved?.situation;
  const initialSituations = parseEmergencySituationParam(rawSituation);

  return <EmergencyWorkspace initialSituations={initialSituations} />;
}
