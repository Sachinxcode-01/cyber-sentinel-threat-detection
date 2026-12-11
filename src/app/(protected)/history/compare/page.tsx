import type { Metadata } from 'next';
import { Suspense } from 'react';
import { requireAuth } from '@/core/auth/require-auth';
import { ComparisonWorkspace } from '@/features/report-management/components/ComparisonWorkspace';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Compare Assessments',
  description: 'Compare two or three saved cybersecurity assessments side by side.',
};

export default async function ComparePage() {
  await requireAuth('/history/compare');
  return (
    <Suspense fallback={<div className="p-8 text-center text-[12px] text-[#5A6468]">Loading comparison…</div>}>
      <ComparisonWorkspace />
    </Suspense>
  );
}
