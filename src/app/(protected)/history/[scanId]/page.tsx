import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Bookmark, BookmarkCheck, GitCompareArrows, Trash2 } from 'lucide-react';
import { requireAuth } from '@/core/auth/require-auth';
import { createClient } from '@/lib/supabase/server';
import { RiskBadge } from '@/components/risk/risk-badge';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ scanId: string }>;
}): Promise<Metadata> {
  const { scanId } = await params;
  return {
    title: `Assessment ${scanId.slice(0, 8)}…`,
    description: 'View saved assessment details.',
  };
}

export default async function ScanDetailPage({
  params,
}: {
  params: Promise<{ scanId: string }>;
}) {
  const user = await requireAuth('/history');
  const { scanId } = await params;

  const supabase = await createClient();
  if (!supabase) notFound();

  const { data: record, error } = await supabase
    .from('scan_history')
    .select('*')
    .eq('user_id', user.id)
    .eq('id', scanId)
    .single();

  if (error || !record) notFound();

  const explanations: string[] = (record.summary_payload as { explanations?: string[] })?.explanations ?? [];
  const extractedUrls: string[] = (record.summary_payload as { extractedUrls?: string[] })?.extractedUrls ?? [];
  const engineVersion: string = (record.summary_payload as { engineVersion?: string })?.engineVersion ?? 'unknown';
  const rulesVersion: string = (record.summary_payload as { rulesVersion?: string })?.rulesVersion ?? 'unknown';

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 md:px-6">
      <Link
        href="/history"
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] text-[#9A9E9F] hover:text-[#19C0BA]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to History
      </Link>

      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="cs-title-page">
            {record.title ?? record.analyzed_content_preview.slice(0, 80)}
          </h1>
          <p className="mt-1 text-[12px] text-[#5A6468]">
            Saved assessment snapshot · {new Date(record.analyzed_at as string).toLocaleString()}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={`/history/compare?ids=${record.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1C292B] bg-[#070E10] px-2.5 py-1.5 text-[11.5px] text-[#9A9E9F] hover:text-[#FBFBFB]"
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
            Compare
          </Link>
        </div>
      </div>

      {/* Overview card */}
      <section className="cs-card mb-4 p-5" aria-labelledby="scan-overview">
        <h2 id="scan-overview" className="cs-card-title mb-3">Assessment Overview</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <div className="text-[11px] text-[#5A6468] mb-1">Risk Classification</div>
            <RiskBadge level={record.risk_level as Parameters<typeof RiskBadge>[0]['level']} />
          </div>
          <div>
            <div className="text-[11px] text-[#5A6468] mb-1">Heuristic Score</div>
            <span className={`text-[18px] font-bold ${
              record.risk_score === null ? 'text-[#5A6468]'
              : record.risk_score >= 70 ? 'text-[#FCA5A5]'
              : record.risk_score >= 40 ? 'text-[#FDE68A]'
              : 'text-[#6EE7B7]'
            }`}>
              {record.risk_score !== null ? `${record.risk_score as number}/100` : 'N/A'}
            </span>
          </div>
          <div>
            <div className="text-[11px] text-[#5A6468] mb-1">Scanner Type</div>
            <span className="rounded border border-[#1C292B] bg-[#0B1113] px-1.5 py-0.5 text-[11.5px] text-[#9A9E9F]">
              {(record.scanner_type as string | null) ?? (record.input_type as string)}
            </span>
          </div>
          <div>
            <div className="text-[11px] text-[#5A6468] mb-1">Findings</div>
            <span className="text-[13px] font-medium text-[#FBFBFB]">
              {record.findings_count as number}
            </span>
          </div>
          <div>
            <div className="text-[11px] text-[#5A6468] mb-1">Assessment Status</div>
            <span className={`text-[12px] font-medium ${
              record.assessment_status === 'complete' ? 'text-[#6EE7B7]'
              : record.assessment_status === 'partial' ? 'text-[#FDE68A]'
              : 'text-[#9A9E9F]'
            }`}>
              {(record.assessment_status as string | null) ?? 'complete'}
            </span>
          </div>
          <div>
            <div className="text-[11px] text-[#5A6468] mb-1">Analyzed At</div>
            <span className="text-[12px] text-[#9A9E9F]">
              {new Date(record.analyzed_at as string).toLocaleString()}
            </span>
          </div>
        </div>
      </section>

      {/* Categories */}
      {((record.categories as string[]) ?? []).length > 0 && (
        <section className="cs-card mb-4 p-5" aria-labelledby="scan-categories">
          <h2 id="scan-categories" className="cs-card-title mb-2">Detected Threat Categories</h2>
          <div className="flex flex-wrap gap-1.5">
            {(record.categories as string[]).map((cat) => (
              <span
                key={cat}
                className="rounded-full border border-[#1E3B3E] bg-[#0B1518] px-2.5 py-1 text-[11.5px] text-[#19C0BA]"
              >
                {cat}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Summary preview */}
      <section className="cs-card mb-4 p-5" aria-labelledby="scan-preview">
        <h2 id="scan-preview" className="cs-card-title mb-2">Sanitized Content Preview</h2>
        <p className="text-[12px] leading-relaxed text-[#9A9E9F]">
          {record.analyzed_content_preview as string}
        </p>
        <p className="mt-2 text-[11px] text-[#4A5558]">
          Original submitted content is not retained by default. This is a redacted preview generated at assessment time.
        </p>
      </section>

      {/* Explanations */}
      {explanations.length > 0 && (
        <section className="cs-card mb-4 p-5" aria-labelledby="scan-explanations">
          <h2 id="scan-explanations" className="cs-card-title mb-2">Assessment Findings</h2>
          <ul className="space-y-1.5">
            {explanations.map((exp, i) => (
              <li key={i} className="flex items-start gap-2 text-[12px] text-[#9A9E9F]">
                <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" aria-hidden="true" />
                {exp}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Extracted URLs (defanged) */}
      {extractedUrls.length > 0 && (
        <section className="cs-card mb-4 p-5" aria-labelledby="scan-urls">
          <h2 id="scan-urls" className="cs-card-title mb-2">Extracted URL Indicators (Defanged)</h2>
          <div className="space-y-1">
            {extractedUrls.slice(0, 10).map((url, i) => (
              <code key={i} className="block rounded bg-[#070E10] px-2 py-1 text-[11px] text-[#FDE68A] break-all">
                {url}
              </code>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-[#4A5558]">
            URLs are stored in defanged, non-executable form. Do not convert and visit these addresses.
          </p>
        </section>
      )}

      {/* Engine metadata */}
      <section className="cs-card mb-4 p-5" aria-labelledby="scan-meta">
        <h2 id="scan-meta" className="cs-card-title mb-2">Detection Metadata</h2>
        <dl className="grid gap-2 sm:grid-cols-2 text-[12px]">
          <div>
            <dt className="text-[#5A6468]">Engine Version</dt>
            <dd className="cs-mono-meta text-[#9A9E9F]">{engineVersion}</dd>
          </div>
          <div>
            <dt className="text-[#5A6468]">Rules Version</dt>
            <dd className="cs-mono-meta text-[#9A9E9F]">{rulesVersion}</dd>
          </div>
          <div>
            <dt className="text-[#5A6468]">Record ID</dt>
            <dd className="cs-mono-meta text-[#9A9E9F]">{record.id as string}</dd>
          </div>
        </dl>
      </section>

      {/* Disclaimer */}
      <p className="text-[11px] text-[#4A5558]">
        CyberSentinel provides cybersecurity awareness assessments. This record is not an official forensic report, legal determination or guarantee of safety.
      </p>
    </div>
  );
}
