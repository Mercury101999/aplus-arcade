import { useRouter } from 'expo-router';

import { questionBank } from '@/content/bank';
import { packLoadErrors, topicPacks } from '@/content/packs';
import { PacksScreen } from '@/screens/packs-screen';
import { useProgress } from '@/state/progress-context';

export default function PacksRoute() {
  const router = useRouter();
  const { state, ready, customQuestions } = useProgress();
  if (!ready) return null;

  return (
    <PacksScreen
      state={state}
      builtinCount={questionBank.length}
      customCount={customQuestions.length}
      packs={topicPacks}
      loadErrors={packLoadErrors}
      onStartAplus={() =>
        router.push({
          pathname: '/quiz',
          params: { mode: 'standard', exam: 'all', domain: 'all', source: 'builtin' },
        })
      }
      onStartCustom={() =>
        router.push({
          pathname: '/quiz',
          params: { mode: 'standard', exam: 'all', domain: 'all', source: 'custom' },
        })
      }
      onStartPack={(slug) =>
        router.push({
          pathname: '/quiz',
          params: { mode: 'standard', exam: 'all', domain: 'all', pack: slug },
        })
      }
      onRetryPack={(slug) =>
        router.push({
          pathname: '/quiz',
          params: { mode: 'retry', pack: slug },
        })
      }
      onOpenGuide={(slug) => router.push({ pathname: '/pack-guide', params: { slug } })}
      onHome={() => router.replace('/')}
    />
  );
}
