import { useState } from 'react';
import { Text } from 'react-native';

import type { Question } from '@/content/types';
import type { Achievement, AnswerInput } from '@/game/progress';
import { pickQuestions, type RoundRequest } from '@/game/quiz';
import { useTheme } from '@/theme/theme-context';

import { Button } from '@/components/button';
import { QuizSession, type GradedAnswer } from '@/components/quiz-session';
import { Screen } from '@/components/screen';

export function QuizScreen({
  bank,
  request,
  reviewIds,
  onGrade,
  onComplete,
  onAgain,
  onRetry,
  onProgress,
  onExit,
}: {
  bank: readonly Question[];
  request: RoundRequest;
  reviewIds: readonly string[];
  onGrade: (question: Question, input: AnswerInput) => GradedAnswer;
  onComplete: (summary: { total: number; correctCount: number }) => { unlocked: Achievement[] };
  onAgain: () => void;
  onRetry: () => void;
  onProgress: () => void;
  onExit: () => void;
}) {
  const theme = useTheme();
  const [questions] = useState(() => pickQuestions(bank, request, reviewIds));

  if (questions.length === 0) {
    return (
      <Screen>
        <Text accessibilityRole="header" style={{ color: theme.ink, fontSize: 28, fontWeight: '700' }}>
          No questions in this round
        </Text>
        <Text style={{ color: theme.muted, lineHeight: 22 }}>
          {request.mode === 'retry'
            ? 'Nothing in this filter is waiting for review. A miss, or a correct guess, stays queued until you answer it correctly and you were not guessing.'
            : 'Nothing matched this filter. Include the built-in bank, or add a question under My questions.'}
        </Text>
        <Button label="Back home" onPress={onExit} />
      </Screen>
    );
  }

  return (
    <QuizSession
      questions={questions}
      onGrade={onGrade}
      onComplete={onComplete}
      onAgain={onAgain}
      onRetry={onRetry}
      onProgress={onProgress}
      onExit={onExit}
    />
  );
}
