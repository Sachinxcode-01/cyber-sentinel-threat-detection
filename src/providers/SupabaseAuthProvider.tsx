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
  hasRootProvider: boolean;
  syncInitialUser: (nextUser: User | null) => void;
  refreshUser: () => Promise<void>;
  signOut: () => Promise<void>;
}

const SupabaseAuthContext = createContext<SupabaseAuthContextValue>({
  user: null,
  isLoading: false,
  isConfigured: false,
  hasRootProvider: false,
  syncInitialUser: () => {},
  refreshUser: async () => {},
  signOut: async () => {},
});

function isSameUserSnapshot(prev: User | null, next: User): boolean {
  if (!prev || prev.id !== next.id) return false;
  if (prev.email !== next.email || prev.updated_at !== next.updated_at) return false;
  if ((prev.identities?.length ?? 0) !== (next.identities?.length ?? 0)) return false;
  return (
    JSON.stringify(prev.app_metadata ?? {}) === JSON.stringify(next.app_metadata ?? {}) &&
    JSON.stringify(prev.user_metadata ?? {}) === JSON.stringify(next.user_metadata ?? {})
  );
}

function NestedAuthSync({
  initialUser,
  children,
}: {
  initialUser: User | null;
  children: ReactNode;
}) {
  const { syncInitialUser } = useContext(SupabaseAuthContext);

  useEffect(() => {
    if (initialUser) {
      syncInitialUser(initialUser);
    }
  }, [initialUser, syncInitialUser]);

  return <>{children}</>;
}

export function SupabaseAuthProvider({
  children,
  initialUser = null,
}: {
  children: ReactNode;
  initialUser?: User | null;
}) {
  const parentCtx = useContext(SupabaseAuthContext);
  const supabase = useMemo(() => createClient(), []);
  const [user, setUser] = useState<User | null>(initialUser);
  // Server layouts resolve initialUser upfront; avoid hiding GuestActions behind a skeleton box.
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const syncInitialUser = useCallback((nextUser: User | null) => {
    if (!nextUser) return;
    setUser((prev) => (isSameUserSnapshot(prev, nextUser) ? prev : nextUser));
  }, []);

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
    if (parentCtx.hasRootProvider || !supabase) {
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
  }, [parentCtx.hasRootProvider, supabase]);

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
      hasRootProvider: true,
      syncInitialUser,
      refreshUser,
      signOut,
    }),
    [user, isLoading, supabase, syncInitialUser, refreshUser, signOut],
  );

  if (parentCtx.hasRootProvider) {
    return <NestedAuthSync initialUser={initialUser}>{children}</NestedAuthSync>;
  }

  return <SupabaseAuthContext.Provider value={value}>{children}</SupabaseAuthContext.Provider>;
}

export function useSupabaseAuth(): SupabaseAuthContextValue {
  return useContext(SupabaseAuthContext);
}
