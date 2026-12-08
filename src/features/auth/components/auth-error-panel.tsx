import Link from 'next/link';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { getSafeAuthErrorMessage } from '@/core/auth/auth-errors';

interface AuthErrorPanelProps {
  code?: string | null;
}

export function AuthErrorPanel({ code }: AuthErrorPanelProps) {
  const safeMessage = getSafeAuthErrorMessage(code);
  const showRecoveryLink = code === 'expired_link' || code === 'invalid_recovery_session';

  return (
    <section className="cs-card p-6 md:p-7" aria-labelledby="auth-error-heading">
      <div className="mb-3 flex items-center gap-2.5 text-[#FCA5A5]">
        <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
        <h1 id="auth-error-heading" className="text-[18px] font-semibold text-[#FBFBFB]">
          Authentication could not be completed
        </h1>
      </div>

      <p className="text-[12.5px] leading-relaxed text-[#9A9E9F]">{safeMessage}</p>

      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#19C0BA]/65 bg-[#132E30] px-4 py-2 text-[12px] font-medium text-[#37E5DB] hover:bg-[#183B3E]"
        >
          <span>Try Sign In Again</span>
        </Link>
        {showRecoveryLink && (
          <Link
            href="/forgot-password"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1C292B] bg-[#0B1113] px-4 py-2 text-[12px] text-[#DDE4E4] hover:border-[#19C0BA]"
          >
            <span>Request New Link</span>
          </Link>
        )}
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#1C292B] bg-[#0B1113] px-4 py-2 text-[12px] text-[#B8C0C1] hover:text-[#FBFBFB]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Continue as Guest</span>
        </Link>
      </div>
    </section>
  );
}
