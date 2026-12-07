import { NextResponse } from 'next/server';
import { RULES_VERSION, SCORING_ENGINE_VERSION } from '@/core/scoring/risk-weights';

export async function GET() {
  return NextResponse.json(
    {
      status: 'ok',
      service: 'cyber-sentinel',
      engineVersion: SCORING_ENGINE_VERSION,
      rulesVersion: RULES_VERSION,
      storage: 'none',
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );
}
