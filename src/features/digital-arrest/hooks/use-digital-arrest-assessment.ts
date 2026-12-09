'use client';

import { useCallback, useRef, useState } from 'react';
import { assessDigitalArrest } from '@/core/digital-arrest/assessment-engine';
import type {
  DigitalArrestAssessmentMode,
  DigitalArrestAssessmentResult,
  QuestionnaireAnswerValue,
  QuestionnaireResponses,
} from '@/core/digital-arrest/types';
import { digitalArrestInputSchema } from '@/features/digital-arrest/schemas/digital-arrest.schema';
import { useSessionScanStore } from '@/stores/session-scan.store';

export function useDigitalArrestAssessment() {
  const [mode, setMode] = useState<DigitalArrestAssessmentMode>('message');
  const [messageText, setMessageText] = useState('');
  const [transcriptText, setTranscriptText] = useState('');
  const [questionnaire, setQuestionnaire] = useState<QuestionnaireResponses>({});
  const [validationError, setValidationError] = useState<string | null>(null);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activeAssessment, setActiveAssessment] = useState<DigitalArrestAssessmentResult | null>(
    null,
  );
  const [activeOriginalText, setActiveOriginalText] = useState('');

  const addScanResult = useSessionScanStore((s) => s.addScanResult);
  const clearActiveReport = useSessionScanStore((s) => s.clearActiveReport);
  const abortRef = useRef<AbortController | null>(null);

  const setAnswer = useCallback((questionId: string, value: QuestionnaireAnswerValue) => {
    setQuestionnaire((prev) => ({ ...prev, [questionId]: value }));
    setValidationError(null);
  }, []);

  const submitAssessment = useCallback(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setValidationError(null);
    setPasteNotice(null);

    const parsedSchema = digitalArrestInputSchema.safeParse({
      mode,
      messageText: mode === 'message' || mode === 'combined' ? messageText : undefined,
      transcriptText: mode === 'transcript' || mode === 'combined' ? transcriptText : undefined,
      questionnaire: mode === 'questionnaire' || mode === 'combined' ? questionnaire : undefined,
    });

    if (!parsedSchema.success) {
      setValidationError(
        parsedSchema.error.issues[0]?.message ?? 'Please review your input and try again.',
      );
      return;
    }

    setIsAnalyzing(true);
    const outcome = assessDigitalArrest(parsedSchema.data);
    setIsAnalyzing(false);

    if (controller.signal.aborted) return;

    if (!outcome.success) {
      setValidationError(outcome.error);
      return;
    }

    const displayOriginal = [
      parsedSchema.data.messageText?.trim(),
      parsedSchema.data.transcriptText?.trim(),
    ]
      .filter(Boolean)
      .join('\n\n');

    setActiveOriginalText(displayOriginal);
    setActiveAssessment(outcome.data);
    addScanResult(outcome.data.scanResult, displayOriginal);
  }, [addScanResult, messageText, mode, questionnaire, transcriptText]);

  const handlePaste = useCallback(async () => {
    setPasteNotice(null);
    if (typeof navigator === 'undefined' || !navigator.clipboard?.readText) {
      setPasteNotice('Clipboard access unavailable. Paste manually with Ctrl+V / Cmd+V.');
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setPasteNotice('Clipboard is empty.');
        return;
      }
      if (mode === 'transcript') {
        setTranscriptText(text.slice(0, 10000));
      } else {
        setMessageText(text.slice(0, 10000));
        if (mode === 'questionnaire') {
          setMode('combined');
        }
      }
      setValidationError(null);
    } catch {
      setPasteNotice('Clipboard permission declined. Paste manually with Ctrl+V / Cmd+V.');
    }
  }, [mode]);

  const handleClear = useCallback(() => {
    abortRef.current?.abort();
    setMessageText('');
    setTranscriptText('');
    setQuestionnaire({});
    setValidationError(null);
    setPasteNotice(null);
    setActiveAssessment(null);
    setActiveOriginalText('');
    clearActiveReport();
  }, [clearActiveReport]);

  return {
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
  };
}
