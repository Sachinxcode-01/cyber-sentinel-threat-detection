'use client';

import { useEffect, useRef } from 'react';
import { buildPersistScanPayload } from '@/lib/supabase/history-schema';
import { useSupabaseAuth } from '@/providers/SupabaseAuthProvider';
import { useSessionScanStore } from '@/stores/session-scan.store';

/**
 * Automatically syncs sanitized scan summaries to Supabase when a user is signed in.
 * Performs zero network activity in Public Guest Mode.
 */
export function CloudHistorySync() {
  const { user, isLoading } = useSupabaseAuth();
  const scans = useSessionScanStore((s) => s.scans);
  const syncedFingerprintsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (isLoading || !user || scans.length === 0) return;

    for (const entry of scans) {
      const r = entry.result;
      const fingerprint = `${user.id}:${r.scanId}:${r.riskScore}:${r.findings.length}`;
      if (syncedFingerprintsRef.current.has(fingerprint)) continue;
      syncedFingerprintsRef.current.add(fingerprint);

      const payload = buildPersistScanPayload(r);
      void fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(() => {
        syncedFingerprintsRef.current.delete(fingerprint);
      });
    }
  }, [user, isLoading, scans]);

  return null;
}
