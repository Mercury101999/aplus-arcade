import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import { questionBank } from '@/content/bank';
import { mergeCustomQuestions, type CustomQuestion, type QuestionSource } from '@/content/custom-questions';
import type { Question } from '@/content/types';
import {
  applyAnswer,
  completeRound as finishRound,
  emptyProgress,
  forgetQuestion,
  type Achievement,
  type AnswerInput,
  type AnswerResult,
  type ProgressState,
  type RoundSummary,
} from '@/game/progress';
import { emptySave, loadSave, saveSave, type AppSave } from '@/storage/save';

interface ProgressContextValue {
  ready: boolean;
  state: ProgressState;
  customQuestions: CustomQuestion[];
  questionSource: QuestionSource;
  saveError: string | null;
  recordAnswer: (question: Question, input: AnswerInput) => AnswerResult;
  completeRound: (summary: RoundSummary) => { unlocked: Achievement[] };
  reset: () => Promise<void>;
  setQuestionSource: (source: QuestionSource) => void;
  saveCustomQuestion: (question: CustomQuestion) => void;
  deleteCustomQuestion: (id: string) => void;
  importCustomQuestions: (questions: readonly CustomQuestion[]) => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [save, setSave] = useState<AppSave>(emptySave);
  const [ready, setReady] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const saveRef = useRef(save);
  const saveChain = useRef(Promise.resolve());
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadSave()
      .then((loaded) => {
        if (cancelled) return;
        saveRef.current = loaded;
        setSave(loaded);
        setReady(true);
      })
      .catch(() => {
        if (cancelled) return;
        setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function persist(next: AppSave) {
    saveRef.current = next;
    setSave(next);
    saveChain.current = saveChain.current
      .catch(() => undefined)
      .then(() => saveSave(next))
      .then(() => {
        if (mounted.current) setSaveError(null);
      })
      .catch(() => {
        if (mounted.current) setSaveError('Progress could not be saved on this device.');
      });
  }

  const value: ProgressContextValue = {
    ready,
    state: save.progress,
    customQuestions: save.customQuestions,
    questionSource: save.questionSource,
    saveError,
    recordAnswer(question, input) {
      const applied = applyAnswer(saveRef.current.progress, question, input, new Date());
      persist({ ...saveRef.current, progress: applied.state });
      return applied;
    },
    completeRound(summary) {
      const applied = finishRound(saveRef.current.progress, summary);
      persist({ ...saveRef.current, progress: applied.state });
      return { unlocked: applied.unlocked };
    },
    async reset() {
      persist({ ...saveRef.current, progress: emptyProgress() });
    },
    setQuestionSource(source) {
      if (saveRef.current.questionSource === source) return;
      persist({ ...saveRef.current, questionSource: source });
    },
    saveCustomQuestion(question) {
      const current = saveRef.current;
      const customQuestions = [...current.customQuestions];
      const index = customQuestions.findIndex((item) => item.id === question.id);
      if (index === -1) customQuestions.push(question);
      else customQuestions[index] = question;
      persist({ ...current, customQuestions });
    },
    deleteCustomQuestion(id) {
      const current = saveRef.current;
      persist({
        ...current,
        customQuestions: current.customQuestions.filter((question) => question.id !== id),
        progress: forgetQuestion(current.progress, id),
      });
    },
    importCustomQuestions(questions) {
      const current = saveRef.current;
      const reserved = new Set(questionBank.map((question) => question.id));
      const added = mergeCustomQuestions(current.customQuestions, questions, reserved);
      if (added.length === 0) return;
      persist({ ...current, customQuestions: [...current.customQuestions, ...added] });
    },
  };

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const value = useContext(ProgressContext);
  if (!value) {
    throw new Error('useProgress must be used within ProgressProvider');
  }
  return value;
}
