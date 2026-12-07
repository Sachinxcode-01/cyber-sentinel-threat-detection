import { NextResponse } from 'next/server';
import { RULES_VERSION, SCORING_ENGINE_VERSION } from '@/core/scoring/risk-weights';
import { getIntelligenceProviderStatuses } from '@/services/intelligence/intelligence.service';

export async function GET() {
  const providers = getIntelligenceProviderStatuses();

  return NextResponse.json(
    {
      status: 'ok',
      service: 'cyber-sentinel',
      engineVersion: SCORING_ENGINE_VERSION,
      rulesVersion: RULES_VERSION,
      storage: 'none',
      providers,
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );
}
