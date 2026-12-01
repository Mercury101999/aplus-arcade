import { useLocalSearchParams, useRouter } from 'expo-router';

import { packBySlug } from '@/content/packs';
import { PackGuideScreen } from '@/screens/pack-guide-screen';

export default function PackGuideRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ slug?: string | string[] }>();
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const pack = slug ? packBySlug(slug) : undefined;

  return (
    <PackGuideScreen
      title={pack?.title ?? 'Topic pack'}
      markdown={pack?.guide ?? null}
      example={pack?.example ?? false}
      onBack={() => router.replace('/packs')}
    />
  );
}
