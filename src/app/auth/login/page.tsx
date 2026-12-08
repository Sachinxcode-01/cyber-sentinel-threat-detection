import { Suspense } from 'react';
import type { Metadata } from 'next';
import { AuthForm } from '@/components/auth/AuthForm';

export const metadata: Metadata = {
  title: 'Sign In',
  description:
    'Sign in with Google or email via Supabase Auth to sync sanitized CyberSentinel threat scan summaries.',
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#020607] text-[12px] text-[#8A9496]">
          Loading sign-in options...
        </div>
      }
    >
      <AuthForm />
    </Suspense>
  );
}
