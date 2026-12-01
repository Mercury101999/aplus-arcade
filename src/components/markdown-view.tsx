import { Text, View } from 'react-native';

import { parseMarkdown } from '@/content/markdown';
import { useTheme } from '@/theme/theme-context';

export function MarkdownView({ source }: { source: string }) {
  const theme = useTheme();
  const blocks = parseMarkdown(source);

  return (
    <View style={{ gap: 14 }}>
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          const size = block.level === 1 ? 32 : block.level === 2 ? 24 : 20;
          return (
            <Text
              key={index}
              accessibilityRole="header"
              style={{ color: theme.ink, fontSize: size, lineHeight: size + 8, fontWeight: '700' }}
            >
              {block.text}
            </Text>
          );
        }
        if (block.type === 'list') {
          return (
            <View key={index} style={{ gap: 8 }}>
              {block.items.map((item, itemIndex) => (
                <Text key={itemIndex} style={{ color: theme.ink, fontSize: 17, lineHeight: 26 }}>
                  {block.ordered ? `${itemIndex + 1}. ` : '• '}
                  <Inline text={item} />
                </Text>
              ))}
            </View>
          );
        }
        if (block.type === 'code') {
          return (
            <Text
              key={index}
              style={{
                color: theme.ink,
                backgroundColor: theme.surfaceAlt,
                borderRadius: 12,
                padding: 12,
                fontSize: 15,
                lineHeight: 22,
              }}
            >
              {block.text}
            </Text>
          );
        }
        return (
          <Text key={index} style={{ color: theme.ink, fontSize: 17, lineHeight: 26 }}>
            <Inline text={block.text} />
          </Text>
        );
      })}
    </View>
  );
}

function Inline({ text }: { text: string }) {
  const theme = useTheme();
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <Text key={index} style={{ fontWeight: '700', color: theme.ink }}>
              {part.slice(2, -2)}
            </Text>
          );
        }
        return part;
      })}
    </>
  );
}
