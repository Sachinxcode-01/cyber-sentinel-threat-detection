import Link from 'next/link';
import { CyberSentinelLogo } from '@/components/branding/CyberSentinelLogo';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[#020607] p-6 text-center text-[#FBFBFB]">
      <CyberSentinelLogo size={36} className="mb-4" />
      <p className="cs-mono-meta mb-1 text-[11px] uppercase tracking-widest text-[#19C0BA]">
        404 — Route Not Found
      </p>
      <h1 className="mb-2 text-[22px] font-medium">Workspace route unavailable</h1>
      <p className="mb-6 max-w-sm text-[12.5px] text-[#9A9E9F]">
        The requested CyberSentinel route does not exist in Phase 01.
      </p>
      <Link
        href="/dashboard"
        className="rounded-[8px] border border-[#1E3B3E] bg-[#132728] px-4 py-2 text-[12.5px] font-medium text-[#2FE3DA] transition-colors hover:bg-[#193537]"
      >
        Open Operations Center
      </Link>
    </div>
  );
}
