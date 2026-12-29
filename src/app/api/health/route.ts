import { NextResponse } from 'next/server';
import { getPublicAssistantProviderStatus } from '@/config/assistant.config';
import { RULES_VERSION, SCORING_ENGINE_VERSION } from '@/core/scoring/risk-weights';
import { getSupabasePublicConfig } from '@/lib/supabase/env';
import { loadSmtpConfig } from '@/services/email/smtp.config';
import {
  getAuxiliaryIntelligenceProviderStatuses,
  getIntelligenceProviderStatuses,
} from '@/services/intelligence/intelligence.service';

export async function GET() {
  const providers = getIntelligenceProviderStatuses();
  const auxiliaryProviders = getAuxiliaryIntelligenceProviderStatuses();
  const assistantProviders = getPublicAssistantProviderStatus();
  const supabaseConfigured = getSupabasePublicConfig() !== null;
  const smtpConfigured = loadSmtpConfig() !== null;

  return NextResponse.json(
    {
      status: 'ok',
      service: 'cyber-sentinel',
      engineVersion: SCORING_ENGINE_VERSION,
      rulesVersion: RULES_VERSION,
      storage: 'none',
      providers,
      auxiliaryProviders,
      assistantProviders,
      integrations: {
        supabaseConfigured,
        smtpConfigured,
      },
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );
}
