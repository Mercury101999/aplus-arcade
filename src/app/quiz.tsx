import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { questionBank } from '@/content/bank';
import { questionsForSource, type QuestionSource } from '@/content/custom-questions';
import { questionsForStudySet, topicPacks } from '@/content/packs';
import { parseRoundRequest } from '@/game/quiz';
import { QuizScreen } from '@/screens/quiz-screen';
import { useProgress } from '@/state/progress-context';

export default function QuizRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    mode?: string | string[];
    exam?: string | string[];
    domain?: string | string[];
    pack?: string | string[];
    source?: string | string[];
  }>();
  const request = parseRoundRequest({
    mode: first(params.mode),
    exam: first(params.exam),
    domain: first(params.domain),
  });
  const packSlug = first(params.pack);
  const sourceParam = readSource(first(params.source));
  const { ready, state, customQuestions, questionSource, recordAnswer, completeRound } = useProgress();
  const [generation, setGeneration] = useState(0);
  const source = sourceParam ?? questionSource;
  const bank = packSlug
    ? questionsForStudySet(questionBank, customQuestions, topicPacks, { kind: 'pack', slug: packSlug })
    : questionsForSource(questionBank, customQuestions, source);

  if (!ready) return null;

  return (
    <QuizScreen
      key={`${request.mode}:${request.exam}:${request.domain}:${packSlug ?? source}:${customQuestions.length}:${generation}`}
      bank={bank}
      request={request}
      reviewIds={Object.keys(state.review)}
      onGrade={recordAnswer}
      onComplete={completeRound}
      onAgain={() => setGeneration((value) => value + 1)}
      onRetry={() => {
        setGeneration((value) => value + 1);
        router.replace({
          pathname: '/quiz',
          params: packSlug
            ? { mode: 'retry', pack: packSlug }
            : { mode: 'retry', exam: 'all', domain: 'all', ...(sourceParam ? { source } : {}) },
        });
      }}
      onProgress={() => router.push('/progress')}
      onExit={() => router.replace('/')}
    />
  );
}

function readSource(value: string | undefined): QuestionSource | undefined {
  if (value === 'builtin' || value === 'custom' || value === 'all') return value;
  return undefined;
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
