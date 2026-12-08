import Link from 'next/link';
import type { Metadata } from 'next';
import { AlertTriangle, ArrowLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Authentication Error',
  description: 'Supabase authentication callback error details.',
};

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const { reason } = await searchParams;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10">
      <section className="cs-card p-6">
        <div className="mb-3 flex items-center gap-2.5 text-[#FCA5A5]">
          <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
          <h1 className="text-[16px] font-semibold text-[#FBFBFB]">
            Authentication Could Not Complete
          </h1>
        </div>
        <p className="text-[12.5px] leading-relaxed text-[#9A9E9F]">
          {reason
            ? `Supabase returned: ${reason}`
            : 'The sign-in callback could not be verified. Please try signing in again.'}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <Link
            href="/auth/login"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3B3E] bg-[#132728] px-3.5 py-2 text-[12px] font-medium text-[#37E5DB] hover:bg-[#193537]"
          >
            <span>Try Sign In Again</span>
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1C292B] bg-[#0B1113] px-3.5 py-2 text-[12px] text-[#B8C0C1] hover:text-[#FBFBFB]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Continue as Guest</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
