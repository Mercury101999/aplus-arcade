import { Text, View } from 'react-native';

import { reviewCountsForQuestions } from '@/content/custom-questions';
import { groupPacks, type TopicPack } from '@/content/packs';
import { percent, type ProgressState } from '@/game/progress';
import { useTheme } from '@/theme/theme-context';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';

export function PacksScreen({
  state,
  builtinCount,
  customCount,
  packs,
  loadErrors = [],
  onStartAplus,
  onStartCustom,
  onStartPack,
  onRetryPack,
  onOpenGuide,
  onHome,
}: {
  state: ProgressState;
  builtinCount: number;
  customCount: number;
  packs: readonly TopicPack[];
  loadErrors?: readonly string[];
  onStartAplus: () => void;
  onStartCustom: () => void;
  onStartPack: (slug: string) => void;
  onRetryPack: (slug: string) => void;
  onOpenGuide: (slug: string) => void;
  onHome: () => void;
}) {
  const theme = useTheme();
  const groups = groupPacks(packs);

  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <Text accessibilityRole="header" style={{ color: theme.ink, fontSize: 32, fontWeight: '700' }}>
          Topic packs
        </Text>
        <Button label="Home" variant="ghost" onPress={onHome} />
      </View>
      <Text style={{ color: theme.muted, fontSize: 16, lineHeight: 22 }}>
        Pick a set for this round. All A+ is the built-in bank. My questions are the ones on this device. Each
        pack keeps its own progress, and misses still join the retry queue.
      </Text>

      {loadErrors.length > 0 ? (
        <View
          style={{
            backgroundColor: theme.dangerBg,
            borderColor: theme.danger,
            borderWidth: 1,
            borderRadius: 16,
            padding: 14,
            gap: 6,
          }}
        >
          <Text style={{ color: theme.danger, fontWeight: '700' }}>A topic pack could not be loaded.</Text>
          {loadErrors.map((error) => (
            <Text key={error} style={{ color: theme.ink, lineHeight: 20 }}>
              {error}
            </Text>
          ))}
        </View>
      ) : null}

      <Text accessibilityRole="header" style={{ color: theme.ink, fontSize: 22, fontWeight: '700' }}>
        A+ Arcade
      </Text>
      <SetCard
        title="All A+"
        detail={`${builtinCount} built-in questions across the nine exam domains.`}
        actionLabel="Start All A+"
        onStart={onStartAplus}
      />
      <SetCard
        title="My questions"
        detail={
          customCount === 0
            ? 'No custom questions on this device yet.'
            : `${customCount} ${customCount === 1 ? 'question' : 'questions'} saved on this device.`
        }
        actionLabel="Start My questions"
        onStart={onStartCustom}
        disabled={customCount === 0}
      />

      {groups.length === 0 ? (
        <Text style={{ color: theme.ink, lineHeight: 22 }}>
          No topic packs are installed yet. Add a folder under packs/ and run npm run packs:generate.
        </Text>
      ) : (
        groups.map((group) => (
          <View key={group.category} style={{ gap: 12 }}>
            <Text accessibilityRole="header" style={{ color: theme.ink, fontSize: 22, fontWeight: '700' }}>
              {group.category}
            </Text>
            {group.packs.map((pack) => (
              <PackCard
                key={pack.slug}
                pack={pack}
                state={state}
                onStart={() => onStartPack(pack.slug)}
                onRetry={() => onRetryPack(pack.slug)}
                onGuide={() => onOpenGuide(pack.slug)}
              />
            ))}
          </View>
        ))
      )}
    </Screen>
  );
}

function SetCard({
  title,
  detail,
  actionLabel,
  onStart,
  disabled = false,
}: {
  title: string;
  detail: string;
  actionLabel: string;
  onStart: () => void;
  disabled?: boolean;
}) {
  const theme = useTheme();
  return (
    <View
      style={{
        backgroundColor: theme.surface,
        borderColor: theme.line,
        borderWidth: 1,
        borderRadius: 18,
        padding: 16,
        gap: 10,
      }}
    >
      <Text style={{ color: theme.ink, fontSize: 18, fontWeight: '700' }}>{title}</Text>
      <Text style={{ color: theme.muted, lineHeight: 20 }}>{detail}</Text>
      <Button label={actionLabel} onPress={onStart} disabled={disabled} />
    </View>
  );
}

function PackCard({
  pack,
  state,
  onStart,
  onRetry,
  onGuide,
}: {
  pack: TopicPack;
  state: ProgressState;
  onStart: () => void;
  onRetry: () => void;
  onGuide: () => void;
}) {
  const theme = useTheme();
  const tally = state.byPack[pack.slug];
  const review = reviewCountsForQuestions(state.review, pack.questions);
  const progress =
    !tally || tally.answered === 0
      ? 'Not started'
      : `${tally.correct} of ${tally.answered} correct (${percent(tally.correct, tally.answered)}%)`;
  const who = [pack.company, pack.role].filter(Boolean).join(' · ');

  return (
    <View
      style={{
        backgroundColor: theme.surface,
        borderColor: theme.line,
        borderWidth: 1,
        borderRadius: 18,
        padding: 16,
        gap: 8,
      }}
    >
      <Text style={{ color: theme.ink, fontSize: 18, fontWeight: '700' }}>{pack.title}</Text>
      {pack.example ? (
        <Text
          style={{
            alignSelf: 'flex-start',
            color: theme.gold,
            backgroundColor: theme.goldBg,
            fontWeight: '700',
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 999,
            overflow: 'hidden',
          }}
        >
          Example. Not a real study set.
        </Text>
      ) : null}
      <Text style={{ color: theme.ink, lineHeight: 22 }}>{pack.description}</Text>
      {who ? <Text style={{ color: theme.muted }}>{who}</Text> : null}
      <Text style={{ color: theme.muted }}>
        {pack.questions.length} {pack.questions.length === 1 ? 'question' : 'questions'} · {pack.date}
      </Text>
      <Text style={{ color: theme.ink, fontWeight: '700' }}>{progress}</Text>
      <Button label={`Start ${pack.title}`} onPress={onStart} />
      <Button
        label={review.total === 0 ? `Retry ${pack.title}` : `Retry ${pack.title} (${review.total})`}
        accessibilityLabel={
          review.total === 0 ? `Retry missed for ${pack.title}` : `Retry missed for ${pack.title} (${review.total})`
        }
        variant="secondary"
        disabled={review.total === 0}
        onPress={onRetry}
      />
      {pack.guide ? (
        <Button
          label={`Guide for ${pack.title}`}
          accessibilityLabel={`Read guide for ${pack.title}`}
          variant="secondary"
          onPress={onGuide}
        />
      ) : null}
    </View>
  );
}
