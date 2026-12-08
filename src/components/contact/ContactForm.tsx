'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2, SendHorizontal } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { trackEvent } from '@/lib/analytics';
import {
  CONTACT_CATEGORIES,
  contactFormSchema,
  type ContactFormValues,
} from '@/lib/contact-schema';
import { cn } from '@/lib/utils';

export function ContactForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting, submitCount },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
      defaultValues: {
        name: '',
        email: '',
        category: 'scam-report',
        subject: '',
        message: '',
        consent: false,
        website: '',
      },
  });

  const messageValue = useWatch({ control, name: 'message' });
  const messageLength = messageValue?.length ?? 0;
  const errorKeys = Object.keys(errors) as Array<keyof ContactFormValues>;

  const onSubmit = async (values: ContactFormValues) => {
    setServerError(null);
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });

      const payload = (await response.json()) as {
        success?: boolean;
        error?: string;
        data?: { referenceId: string; category: string };
      };

      if (!response.ok || !payload.success || !payload.data) {
        setServerError(payload.error ?? 'Submission failed. Please review your entries and retry.');
        return;
      }

      trackEvent('contact_submitted', { category: values.category });
      router.push(
        `/thank-you?ref=${encodeURIComponent(payload.data.referenceId)}&category=${encodeURIComponent(payload.data.category)}`,
      );
    } catch {
      setServerError('Network error while submitting form. Please check your connection and retry.');
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      aria-busy={isSubmitting}
      aria-label="CyberSentinel Contact and Incident Report Form"
      className="cs-card space-y-4 p-5"
    >
      <div>
        <h2 className="cs-card-title text-[14px]">Send an Inquiry or Scam Report</h2>
        <p className="mt-1 text-[12px] text-[#9A9E9F]">
          Do not paste OTPs, bank PINs, or passwords. For active financial fraud in India, dial{' '}
          <a href="tel:1930" className="font-medium text-[#37E5DB] hover:underline">
            1930
          </a>{' '}
          immediately.
        </p>
      </div>

      <div className="sr-only" aria-hidden="true">
        <label htmlFor="contact-website">Leave this field empty</label>
        <input
          id="contact-website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          {...register('website')}
        />
      </div>

      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-[#4A1C20] bg-[#1D0D0F] px-3 py-2.5 text-[12px] text-[#FCA5A5]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      {submitCount > 0 && errorKeys.length > 0 && !serverError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-[#4A1C20] bg-[#1D0D0F] px-3 py-2.5 text-[12px] text-[#FCA5A5]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" aria-hidden="true" />
          <span>
            Please fix {errorKeys.length} highlighted field{errorKeys.length === 1 ? '' : 's'} below
            before submitting.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="mb-1.5 block text-[11.5px] font-medium text-[#E6EBEB]">
            Full Name <span className="text-[#EF4444]">*</span>
          </label>
          <input
            id="contact-name"
            type="text"
            autoComplete="name"
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'contact-name-error' : undefined}
            placeholder="Aarav Sharma"
            {...register('name')}
            className={cn(
              'w-full rounded-[8px] border bg-[#060D0F] px-3 py-2 text-[12.5px] text-[#FBFBFB] placeholder:text-[#8A9496] focus:outline-none',
              errors.name
                ? 'border-[#EF4444] focus:border-[#EF4444]'
                : 'border-[#1C292B] focus:border-[#19C0BA]',
            )}
          />
          {errors.name && (
            <p id="contact-name-error" role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
              {errors.name.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="contact-email" className="mb-1.5 block text-[11.5px] font-medium text-[#E6EBEB]">
            Email Address <span className="text-[#EF4444]">*</span>
          </label>
          <input
            id="contact-email"
            type="email"
            autoComplete="email"
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'contact-email-error' : undefined}
            placeholder="name@example.com"
            {...register('email')}
            className={cn(
              'w-full rounded-[8px] border bg-[#060D0F] px-3 py-2 text-[12.5px] text-[#FBFBFB] placeholder:text-[#8A9496] focus:outline-none',
              errors.email
                ? 'border-[#EF4444] focus:border-[#EF4444]'
                : 'border-[#1C292B] focus:border-[#19C0BA]',
            )}
          />
          {errors.email && (
            <p id="contact-email-error" role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
              {errors.email.message}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="contact-category"
            className="mb-1.5 block text-[11.5px] font-medium text-[#E6EBEB]"
          >
            Inquiry Category <span className="text-[#EF4444]">*</span>
          </label>
          <select
            id="contact-category"
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.category)}
            aria-describedby={errors.category ? 'contact-category-error' : undefined}
            {...register('category')}
            className={cn(
              'w-full rounded-[8px] border bg-[#060D0F] px-3 py-2 text-[12.5px] text-[#FBFBFB] focus:outline-none',
              errors.category
                ? 'border-[#EF4444] focus:border-[#EF4444]'
                : 'border-[#1C292B] focus:border-[#19C0BA]',
            )}
          >
            {CONTACT_CATEGORIES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {errors.category && (
            <p id="contact-category-error" role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
              {errors.category.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="contact-subject"
            className="mb-1.5 block text-[11.5px] font-medium text-[#E6EBEB]"
          >
            Subject <span className="text-[#EF4444]">*</span>
          </label>
          <input
            id="contact-subject"
            type="text"
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.subject)}
            aria-describedby={errors.subject ? 'contact-subject-error' : undefined}
            placeholder="Brief summary of the issue or scam pattern"
            {...register('subject')}
            className={cn(
              'w-full rounded-[8px] border bg-[#060D0F] px-3 py-2 text-[12.5px] text-[#FBFBFB] placeholder:text-[#8A9496] focus:outline-none',
              errors.subject
                ? 'border-[#EF4444] focus:border-[#EF4444]'
                : 'border-[#1C292B] focus:border-[#19C0BA]',
            )}
          />
          {errors.subject && (
            <p id="contact-subject-error" role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
              {errors.subject.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="contact-message" className="text-[11.5px] font-medium text-[#E6EBEB]">
            Details <span className="text-[#EF4444]">*</span>
          </label>
          <span className="cs-mono-meta text-[10.5px] text-[#8A9496]">
            {messageLength} / 2,000
          </span>
        </div>
        <textarea
          id="contact-message"
          rows={5}
          disabled={isSubmitting}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? 'contact-message-error' : undefined}
          placeholder="Describe what happened, the domain/sender pattern, or how we can help..."
          {...register('message')}
          className={cn(
            'w-full resize-y rounded-[8px] border bg-[#060D0F] px-3 py-2 text-[12.5px] leading-relaxed text-[#FBFBFB] placeholder:text-[#8A9496] focus:outline-none',
            errors.message
              ? 'border-[#EF4444] focus:border-[#EF4444]'
              : 'border-[#1C292B] focus:border-[#19C0BA]',
          )}
        />
        {errors.message && (
          <p id="contact-message-error" role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
            {errors.message.message}
          </p>
        )}
      </div>

      <div>
        <label className="flex cursor-pointer items-start gap-2.5 text-[11.5px] text-[#B8C0C1]">
          <input
            type="checkbox"
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.consent)}
            aria-describedby={errors.consent ? 'contact-consent-error' : undefined}
            {...register('consent')}
            className="mt-0.5 h-4 w-4 shrink-0 accent-[#19C0BA]"
          />
          <span>
            I have read and accept the{' '}
            <Link href="/privacy" className="text-[#37E5DB] hover:underline">
              Privacy Policy
            </Link>{' '}
            and{' '}
            <Link href="/terms" className="text-[#37E5DB] hover:underline">
              Terms &amp; Conditions
            </Link>
            .
          </span>
        </label>
        {errors.consent && (
          <p id="contact-consent-error" role="alert" className="mt-1 text-[11px] text-[#FCA5A5]">
            {errors.consent.message}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#162325] pt-3">
        <span className="text-[11px] text-[#7D8587]">
          Typical response window: within 1 business day.
        </span>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center gap-2 rounded-[8px] bg-[#19C0BA] px-4 py-2 text-[12px] font-medium text-[#020607] transition-colors hover:bg-[#37E5DB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#37E5DB] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>Submitting…</span>
            </>
          ) : (
            <>
              <span>Submit Message</span>
              <SendHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
