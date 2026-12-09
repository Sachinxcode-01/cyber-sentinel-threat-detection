'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import { useSessionScanStore } from '@/stores/session-scan.store';

interface SupabaseAuthContextValue {
  user: User | null;
  isLoading: boolean;
  isConfigured: boolean;
  refreshUser: () => Promise<void>;
  signOut: () => Promise<void>;
}

const SupabaseAuthContext = createContext<SupabaseAuthContextValue>({
  user: null,
  isLoading: false,
  isConfigured: false,
  refreshUser: async () => {},
  signOut: async () => {},
});

export function SupabaseAuthProvider({
  children,
  initialUser = null,
}: {
  children: ReactNode;
  initialUser?: User | null;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [user, setUser] = useState<User | null>(initialUser);
  const [isLoading, setIsLoading] = useState<boolean>(!initialUser && Boolean(supabase));

  const refreshUser = useCallback(async () => {
    if (!supabase) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const {
        data: { user: verifiedUser },
        error,
      } = await supabase.auth.getUser();
      setUser(!error && verifiedUser ? verifiedUser : null);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    if (!supabase) {
      return;
    }

    let cancelled = false;

    async function hydrateUser() {
      if (!supabase) return;
      try {
        const {
          data: { user: verifiedUser },
          error,
        } = await supabase.auth.getUser();
        if (!cancelled) {
          setUser(!error && verifiedUser ? verifiedUser : null);
        }
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void hydrateUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        useSessionScanStore.getState().resetSession();
        setUser(null);
        setIsLoading(false);
        return;
      }

      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        void supabase.auth
          .getUser()
          .then(({ data, error }) => {
            if (!cancelled) {
              setUser(!error && data.user ? data.user : null);
              setIsLoading(false);
            }
          })
          .catch(() => {
            if (!cancelled) {
              setUser(null);
              setIsLoading(false);
            }
          });
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const signOut = useCallback(async () => {
    useSessionScanStore.getState().resetSession();
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
  }, [supabase]);

  const value = useMemo<SupabaseAuthContextValue>(
    () => ({
      user,
      isLoading,
      isConfigured: Boolean(supabase),
      refreshUser,
      signOut,
    }),
    [user, isLoading, supabase, refreshUser, signOut],
  );

  return <SupabaseAuthContext.Provider value={value}>{children}</SupabaseAuthContext.Provider>;
}

export function useSupabaseAuth(): SupabaseAuthContextValue {
  return useContext(SupabaseAuthContext);
}
