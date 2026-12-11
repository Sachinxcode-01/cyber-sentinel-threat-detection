import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, FolderOpen } from 'lucide-react';
import { requireAuth } from '@/core/auth/require-auth';
import { createClient } from '@/lib/supabase/server';
import { RiskBadge } from '@/components/risk/risk-badge';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ collectionId: string }>;
}): Promise<Metadata> {
  return { title: 'Collection Details' };
}

export default async function CollectionDetailPage({
  params,
}: {
  params: Promise<{ collectionId: string }>;
}) {
  const user = await requireAuth('/collections');
  const { collectionId } = await params;

  const supabase = await createClient();
  if (!supabase) notFound();

  const { data: collection, error: colErr } = await supabase
    .from('threat_collections')
    .select('id, name, description, created_at')
    .eq('user_id', user.id)
    .eq('id', collectionId)
    .single();

  if (colErr || !collection) notFound();

  // Fetch collection items with scan details
  const { data: items } = await supabase
    .from('collection_items')
    .select('scan_id, added_at')
    .eq('collection_id', collectionId)
    .eq('user_id', user.id)
    .order('added_at', { ascending: false })
    .limit(100);

  // Fetch scan details for each item
  const scanIds = (items ?? []).map((i) => i.scan_id as string);
  let scans: Array<{
    id: string;
    title: string | null;
    scanner_type: string | null;
    input_type: string;
    risk_score: number | null;
    risk_level: string;
    analyzed_at: string;
  }> = [];

  if (scanIds.length > 0) {
    const { data } = await supabase
      .from('scan_history')
      .select('id, title, scanner_type, input_type, risk_score, risk_level, analyzed_at')
      .in('id', scanIds)
      .eq('user_id', user.id);
    scans = data ?? [];
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 md:px-6">
      <Link
        href="/collections"
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] text-[#9A9E9F] hover:text-[#19C0BA]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        All Collections
      </Link>

      <div className="mb-5 flex flex-wrap items-start gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#1C292B] bg-[#0B1113]">
          <FolderOpen className="h-5 w-5 text-[#19C0BA]" aria-hidden="true" />
        </div>
        <div>
          <h1 className="cs-title-page">{collection.name as string}</h1>
          {collection.description && (
            <p className="cs-subtitle-page mt-0.5">{collection.description as string}</p>
          )}
          <p className="mt-1 text-[11px] text-[#5A6468]">
            {scans.length} assessment{scans.length !== 1 ? 's' : ''} ·
            Created {new Date(collection.created_at as string).toLocaleDateString()}
          </p>
        </div>
      </div>

      {scans.length === 0 ? (
        <div className="cs-card flex flex-col items-center gap-3 py-16 text-center">
          <FolderOpen className="h-10 w-10 text-[#5A6468]" aria-hidden="true" />
          <div>
            <p className="text-[13.5px] font-medium text-[#E6EBEB]">Empty collection</p>
            <p className="mt-1 text-[12px] text-[#5A6468]">
              Add assessments from your history by using the collection menu.
            </p>
          </div>
          <Link
            href="/history"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#132728] px-3.5 py-2 text-[12px] font-medium text-[#37E5DB] hover:bg-[#193537]"
          >
            Browse History
          </Link>
        </div>
      ) : (
        <div className="space-y-2.5">
          {scans.map((scan) => (
            <article
              key={scan.id}
              className="cs-card flex flex-wrap items-center justify-between gap-3 p-4"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <RiskBadge level={scan.risk_level as Parameters<typeof RiskBadge>[0]['level']} />
                  {scan.risk_score !== null && (
                    <span className="cs-mono-meta text-[12px] font-medium text-[#FBFBFB]">
                      {scan.risk_score}/100
                    </span>
                  )}
                  <span className="rounded border border-[#1C292B] bg-[#0B1113] px-1.5 py-0.5 text-[10.5px] text-[#9A9E9F]">
                    {scan.scanner_type ?? scan.input_type}
                  </span>
                </div>
                <p className="truncate text-[12px] text-[#B8C0C1]">
                  {scan.title ?? `Assessment ${scan.id.slice(0, 12)}…`}
                </p>
                <p className="text-[11px] text-[#5A6468]">
                  {new Date(scan.analyzed_at).toLocaleDateString()}
                </p>
              </div>
              <Link
                href={`/history/${scan.id}`}
                className="inline-flex items-center gap-1 rounded-[7px] border border-[#1E3B3E] bg-[#0D1E20] px-3 py-1.5 text-[11.5px] font-medium text-[#37E5DB] hover:bg-[#132728]"
              >
                View Details →
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
