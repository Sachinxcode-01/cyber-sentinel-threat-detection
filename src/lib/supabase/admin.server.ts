import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getSupabasePublicConfig, getSupabaseSecretKey } from '@/lib/supabase/env';
import type { Database } from '@/types/database.types';

/**
 * Creates a privileged server-only Supabase admin client using SUPABASE_SECRET_KEY.
 * Must NEVER be imported by client components or exposed to browser bundles.
 */
export function createAdminClient(): SupabaseClient<Database> | null {
  if (typeof window !== 'undefined') {
    throw new Error('createAdminClient() cannot be executed in a browser context.');
  }

  const publicConfig = getSupabasePublicConfig();
  const secretKey = getSupabaseSecretKey();
  if (!publicConfig || !secretKey) {
    return null;
  }

  return createClient<Database>(publicConfig.url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
