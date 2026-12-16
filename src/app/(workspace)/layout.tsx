import type { ReactNode } from 'react';
import { WorkspaceShell } from '@/components/layout/WorkspaceShell';
import { getCurrentUser } from '@/core/auth/get-current-user';

export const dynamic = 'force-dynamic';

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const initialUser = await getCurrentUser();
  return <WorkspaceShell initialUser={initialUser}>{children}</WorkspaceShell>;
}
