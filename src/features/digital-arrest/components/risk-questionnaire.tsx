'use client';

import { DIGITAL_ARREST_QUESTIONS } from '@/core/digital-arrest/questionnaire-engine';
import type {
  QuestionnaireAnswerValue,
  QuestionnaireResponses,
} from '@/core/digital-arrest/types';
import { cn } from '@/lib/utils';

const ANSWER_OPTIONS: Array<{ value: QuestionnaireAnswerValue; label: string }> = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
  { value: 'unknown', label: 'Not sure / Unknown' },
];

interface RiskQuestionnaireProps {
  responses: QuestionnaireResponses;
  onAnswer: (questionId: string, value: QuestionnaireAnswerValue) => void;
}

export function RiskQuestionnaire({ responses, onAnswer }: RiskQuestionnaireProps) {
  const answeredCount = Object.keys(responses).length;

  return (
    <div className="border-t border-[#142629] px-3.5 py-3">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[12.5px] font-medium text-[#FBFBFB]">
            Guided Digital Arrest Risk Questionnaire
          </h2>
          <p className="text-[11px] text-[#8A9496]">
            Select &ldquo;Not sure / Unknown&rdquo; whenever uncertain — CyberSentinel highlights
            verification steps rather than guessing safety.
          </p>
        </div>
        <span className="cs-mono-meta rounded border border-[#193335] bg-[#0B1618] px-2 py-0.5 text-[10px] text-[#37E5DB]">
          {answeredCount} / {DIGITAL_ARREST_QUESTIONS.length} answered
        </span>
      </div>

      <div className="space-y-2.5">
        {DIGITAL_ARREST_QUESTIONS.map((q, index) => {
          const current = responses[q.id];
          return (
            <fieldset
              key={q.id}
              className="rounded-lg border border-[#182628] bg-[#070E10] p-3"
            >
              <legend className="px-1 text-[11.5px] font-medium leading-snug text-[#E6EBEB]">
                {index + 1}. {q.prompt}
              </legend>
              <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label={q.prompt}>
                {ANSWER_OPTIONS.map((opt) => {
                  const selected = current === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onAnswer(q.id, opt.value)}
                      className={cn(
                        'rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#19C0BA]',
                        selected
                          ? opt.value === 'yes'
                            ? 'border-[#EF4444] bg-[#2B1215] text-[#FCA5A5]'
                            : opt.value === 'no'
                              ? 'border-[#19C0BA] bg-[#132728] text-[#37E5DB]'
                              : 'border-[#EAB308] bg-[#261E09] text-[#FDE047]'
                          : 'border-[#1B2D30] bg-[#0A1315] text-[#9A9E9F] hover:text-[#E6EBEB]',
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          );
        })}
      </div>
    </div>
  );
}
