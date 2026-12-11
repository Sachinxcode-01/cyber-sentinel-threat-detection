import type { Metadata } from 'next';
import { requireAuth } from '@/core/auth/require-auth';
import { CollectionsWorkspace } from '@/features/collections/components/CollectionsWorkspace';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Threat Collections',
  description: 'Organize your cybersecurity assessments into named collections.',
};

export default async function CollectionsPage() {
  await requireAuth('/collections');
  return <CollectionsWorkspace />;
}
