import { useRouter } from 'expo-router';

import { topicPacks } from '@/content/packs';
import { ProgressDashboard } from '@/screens/progress-dashboard';
import { useProgress } from '@/state/progress-context';

export default function ProgressRoute() {
  const router = useRouter();
  const { state, ready, reset, customQuestions } = useProgress();
  if (!ready) return null;

  return (
    <ProgressDashboard
      state={state}
      customQuestions={customQuestions}
      packs={topicPacks}
      onReset={() => void reset()}
      onHome={() => router.replace('/')}
    />
  );
}
