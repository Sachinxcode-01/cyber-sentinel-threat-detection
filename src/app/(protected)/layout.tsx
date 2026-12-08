import type { ReactNode } from 'react';
import { WorkspaceShell } from '@/components/layout/WorkspaceShell';
import { requireAuth } from '@/core/auth/require-auth';

export const dynamic = 'force-dynamic';

export default async function ProtectedLayout({ children }: { children: ReactNode }) {
  await requireAuth('/dashboard');
  return <WorkspaceShell>{children}</WorkspaceShell>;
}
