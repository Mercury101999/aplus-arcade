import { Text, View } from 'react-native';

import { useTheme } from '@/theme/theme-context';

import { Button } from '@/components/button';
import { MarkdownView } from '@/components/markdown-view';
import { Screen } from '@/components/screen';

export function PackGuideScreen({
  title,
  markdown,
  example = false,
  onBack,
}: {
  title: string;
  markdown: string | null;
  example?: boolean;
  onBack: () => void;
}) {
  const theme = useTheme();

  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <Text accessibilityRole="header" style={{ color: theme.ink, fontSize: 32, lineHeight: 40, fontWeight: '700', flex: 1 }}>
          {title}
        </Text>
        <Button label="Back" variant="ghost" onPress={onBack} />
      </View>
      {example ? (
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
      {markdown ? (
        <MarkdownView source={markdown} />
      ) : (
        <Text style={{ color: theme.muted, fontSize: 17, lineHeight: 26 }}>This pack has no guide.</Text>
      )}
    </Screen>
  );
}
