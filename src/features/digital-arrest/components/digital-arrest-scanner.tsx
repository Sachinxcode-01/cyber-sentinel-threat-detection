'use client';

import Link from 'next/link';
import {
  ArrowLeft,
  ClipboardPaste,
  Loader2,
  PhoneCall,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ScannerError } from '@/components/scanner/scanner-error';
import { SCANNER_MAX_LENGTH } from '@/core/security/input-validation';
import { AssessmentModeSelector } from '@/features/digital-arrest/components/assessment-mode-selector';
import { ConversationInput } from '@/features/digital-arrest/components/conversation-input';
import { DigitalArrestReport } from '@/features/digital-arrest/components/digital-arrest-report';
import { RiskQuestionnaire } from '@/features/digital-arrest/components/risk-questionnaire';
import { useDigitalArrestAssessment } from '@/features/digital-arrest/hooks/use-digital-arrest-assessment';
import type { DigitalArrestExamplePreset } from '@/features/digital-arrest/types';

const DIGITAL_ARREST_EXAMPLES: readonly DigitalArrestExamplePreset[] = [
  {
    id: 'active-cbi-scam',
    label: 'CBI / TRAI Video-Call Extortion',
    mode: 'message',
    messageText:
      'URGENT TRAI & CBI Notice Case #CBI-2026-8472: Your Aadhaar is linked to an illegal FedEx parcel containing narcotics. Stay on Skype video call and do not inform anyone or police will arrest you immediately. Transfer Rs. 50,000 to RBI safe custody UPI cbi.escrow@ybl within 1 hour.',
  },
  {
    id: 'transcript-escalation',
    label: 'Multi-Turn Call Transcript',
    mode: 'transcript',
    transcriptText:
      'Caller: Calling from Mumbai Cyber Crime Branch. Your SIM card and Aadhaar are linked to money laundering.\nCaller: Stay on WhatsApp video call, keep camera on, and do not tell your family.\nRecipient: Can I visit my nearest police station to verify?\nCaller: Mandatory national security secrecy applies. Break your FD and transfer to verification account 123456789012 IFSC SBIN0001234.',
  },
  {
    id: 'benign-news-advisory',
    label: 'Legitimate News / Govt Advisory',
    mode: 'message',
    messageText:
      'Official RBI & Cyber Cell advisory: According to police, scammers often pretend to be CBI or TRAI officers and threaten digital arrest. Never share OTPs or transfer money; report fraud at 1930.',
  },
];

export function DigitalArrestScanner() {
  const {
    mode,
    setMode,
    messageText,
    setMessageText,
    transcriptText,
    setTranscriptText,
    questionnaire,
    setQuestionnaire,
    setAnswer,
    validationError,
    setValidationError,
    pasteNotice,
    isAnalyzing,
    activeAssessment,
    activeOriginalText,
    submitAssessment,
    handlePaste,
    handleClear,
  } = useDigitalArrestAssessment();

  const showMessage = mode === 'message' || mode === 'combined';
  const showTranscript = mode === 'transcript' || mode === 'combined';
  const showQuestionnaire = mode === 'questionnaire' || mode === 'combined';

  const currentCharCount =
    (showMessage ? messageText.length : 0) + (showTranscript ? transcriptText.length : 0);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 md:px-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-[12px] text-[#9A9E9F] transition-colors hover:text-[#19C0BA] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Operations Center</span>
        </Link>

        <Link
          href="/emergency?situation=ongoing-communication"
          className="inline-flex items-center gap-1.5 rounded-md border border-[#4A1C20] bg-[#2B1215] px-2.5 py-1 text-[11px] font-medium text-[#FCA5A5] transition-colors hover:bg-[#3B191D]"
        >
          <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
          <span>In Immediate Danger? Dial 1930 / Emergency Help</span>
        </Link>
      </div>

      {/* Header */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="cs-title-page">Digital Arrest Scam Analyzer</h1>
          <p className="cs-subtitle-page mt-1">
            Inspect coercive authority impersonation, video-call isolation scripts, conversation
            transcripts, and guided situational risk without sending data to third-party services.
          </p>
        </div>

        <span className="cs-mono-meta inline-flex items-center gap-1.5 rounded-[7px] border border-[#193335] bg-[#0B1618] px-2.5 py-1 text-[10.5px] text-[#37E5DB]">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Deterministic Local Rules · Zero External Calls</span>
        </span>
      </div>

      {/* Mode Selector */}
      <div className="mb-3">
        <AssessmentModeSelector
          mode={mode}
          onChange={(nextMode) => {
            setMode(nextMode);
            setValidationError(null);
          }}
        />
      </div>

      {/* Synthetic Examples */}
      <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] text-[#7D8587]">Synthetic Examples:</span>
        {DIGITAL_ARREST_EXAMPLES.map((ex) => (
          <button
            key={ex.id}
            type="button"
            onClick={() => {
              setMode(ex.mode);
              setMessageText(ex.messageText ?? '');
              setTranscriptText(ex.transcriptText ?? '');
              setQuestionnaire(ex.questionnaire ?? {});
              setValidationError(null);
            }}
            className="rounded-[5px] border border-[#1B2D30] bg-[#0B1517] px-2 py-0.5 text-[10.5px] text-[#B8C1C2] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
          >
            {ex.label}
          </button>
        ))}
      </div>

      {/* Assessment Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitAssessment();
        }}
        aria-label="Digital Arrest Scam Assessment Input"
        className="cs-scanner-form mb-4 overflow-hidden rounded-xl border bg-linear-to-b from-[#0E1E22]/95 to-[#081012]/95 shadow-[0_12px_36px_rgba(0,0,0,0.72)]"
      >
        <ConversationInput
          showMessage={showMessage}
          showTranscript={showTranscript}
          messageText={messageText}
          onMessageChange={(val) => {
            setMessageText(val);
            if (validationError) setValidationError(null);
          }}
          transcriptText={transcriptText}
          onTranscriptChange={(val) => {
            setTranscriptText(val);
            if (validationError) setValidationError(null);
          }}
          hasError={Boolean(validationError)}
        />

        {showQuestionnaire && (
          <RiskQuestionnaire responses={questionnaire} onAnswer={setAnswer} />
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#142629] bg-[#070F11]/90 px-3.5 py-2 text-[11px]">
          <span className="cs-mono-meta text-[10.5px] text-[#8A9496]">
            {showMessage || showTranscript
              ? `${currentCharCount.toLocaleString('en-US')} / ${SCANNER_MAX_LENGTH.toLocaleString('en-US')} chars`
              : `${Object.keys(questionnaire).length} / 8 questions answered`}
          </span>

          <div className="flex items-center gap-2">
            {(messageText.length > 0 ||
              transcriptText.length > 0 ||
              Object.keys(questionnaire).length > 0) && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1 rounded-md border border-[#1B2C2F] bg-[#0B1416] px-2.5 py-1 text-[11px] text-[#9A9E9F] hover:text-[#FBFBFB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
              >
                <X className="h-3 w-3" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
            {(showMessage || showTranscript) && (
              <button
                type="button"
                onClick={() => void handlePaste()}
                className="inline-flex items-center gap-1 rounded-md border border-[#1B2C2F] bg-[#0B1416] px-2.5 py-1 text-[11px] text-[#C5CDCE] hover:border-[#19C0BA] hover:text-[#37E5DB] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]"
              >
                <ClipboardPaste className="h-3 w-3" aria-hidden="true" />
                <span>Paste</span>
              </button>
            )}
            <button
              type="submit"
              disabled={isAnalyzing}
              className="inline-flex items-center gap-1.5 rounded-[7px] bg-[#E8EFEF] px-3 py-1 text-[11.5px] font-medium text-[#040B0C] transition-colors hover:bg-[#37E5DB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19C0BA] disabled:opacity-50"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Analyzing…</span>
                </>
              ) : (
                <>
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Analyze Digital Arrest Risk</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {pasteNotice && (
        <p className="mb-3 rounded-lg border border-[#1B2C2F] bg-[#091417] px-3 py-2 text-[11.5px] text-[#9A9E9F]">
          {pasteNotice}
        </p>
      )}
      {validationError && (
        <div className="mb-3">
          <ScannerError message={validationError} onDismiss={() => setValidationError(null)} />
        </div>
      )}

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {activeAssessment
          ? `Digital arrest assessment complete. Risk score ${activeAssessment.scanResult.riskScore} out of 100, classified as ${activeAssessment.scanResult.riskLevel}.`
          : ''}
      </div>

      {activeAssessment ? (
        <DigitalArrestReport
          assessment={activeAssessment}
          originalText={activeOriginalText}
          onReset={handleClear}
        />
      ) : (
        <section className="cs-card p-5">
          <h2 className="cs-card-title mb-2">
            How CyberSentinel Evaluates Digital Arrest Scams
          </h2>
          <ul className="space-y-2 text-[12px] text-[#9A9E9F]">
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
              <span>
                Detects coercive arrest threats, Skype/WhatsApp/Zoom video-call isolation, secrecy
                demands, and RBI/escrow payment coercion across English, Hindi, and Hinglish.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
              <span>
                Distinguishes legitimate government advisories and news articles from active scams —
                and never claims to verify real government officer identities.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#19C0BA]" />
              <span>
                Triggers immediate protective instructions and India helpline 1930 guidance
                independently whenever an active call, payment demand, or remote-access risk is
                reported.
              </span>
            </li>
          </ul>
        </section>
      )}
    </div>
  );
}
