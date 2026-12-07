import Link from 'next/link';
import { ArrowLeft, Clock } from 'lucide-react';
import type { ReactNode } from 'react';

interface WorkspacePlaceholderProps {
  title: string;
  description: string;
  phaseTarget: string;
  children?: ReactNode;
}

export function WorkspacePlaceholder({
  title,
  description,
  phaseTarget,
  children,
}: WorkspacePlaceholderProps) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 md:px-6">
      <Link
        href="/dashboard"
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] text-[#9A9E9F] transition-colors hover:text-[#19C0BA]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Operations Center</span>
      </Link>

      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="cs-title-page">{title}</h1>
          <p className="cs-subtitle-page mt-1">{description}</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-[#1E3B3E] bg-[#0B191B] px-2.5 py-1 text-[11px] font-medium text-[#19C0BA]">
          <Clock className="h-3.5 w-3.5" />
          <span>{phaseTarget}</span>
        </span>
      </div>

      {children}
    </div>
  );
}
