import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { DOMAIN_CATALOG } from '@/content/catalog';
import {
  assignCustomId,
  splitTags,
  validateCustomQuestion,
  type CustomQuestion,
} from '@/content/custom-questions';
import { DOMAIN_IDS, type DomainId } from '@/content/types';
import { useTheme } from '@/theme/theme-context';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export function QuestionForm({
  initial,
  takenIds,
  onSubmit,
  onCancel,
}: {
  initial: CustomQuestion | null;
  takenIds: readonly string[];
  onSubmit: (question: CustomQuestion) => void;
  onCancel: () => void;
}) {
  const theme = useTheme();
  const [domain, setDomain] = useState<DomainId | ''>(initial?.domain ?? '');
  const [prompt, setPrompt] = useState(initial?.prompt ?? '');
  const [choices, setChoices] = useState<[string, string, string, string]>([
    initial?.choices[0] ?? '',
    initial?.choices[1] ?? '',
    initial?.choices[2] ?? '',
    initial?.choices[3] ?? '',
  ]);
  const [correct, setCorrect] = useState<number[]>(initial ? [...initial.correct] : []);
  const [explanation, setExplanation] = useState(initial?.explanation ?? '');
  const [tags, setTags] = useState(initial?.tags.join(', ') ?? '');
  const [errors, setErrors] = useState<string[]>([]);

  function updateChoice(index: number, value: string) {
    setChoices((current) => {
      const next: [string, string, string, string] = [...current];
      next[index] = value;
      return next;
    });
  }

  function toggleCorrect(index: number) {
    setCorrect((current) =>
      current.includes(index)
        ? current.filter((item) => item !== index)
        : [...current, index].sort((left, right) => left - right),
    );
  }

  function save() {
    const validated = validateCustomQuestion({
      id: initial?.id,
      domain,
      prompt,
      choices,
      correct,
      explanation,
      tags: splitTags(tags),
    });
    if (!validated.question) {
      setErrors(validated.errors);
      return;
    }
    onSubmit(assignCustomId(validated.question, new Set(takenIds), { keepId: initial?.id }));
  }

  const field = {
    color: theme.ink,
    backgroundColor: theme.bg,
    borderColor: theme.line,
    borderWidth: 2,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  } as const;

  return (
    <View style={{ gap: 14 }}>
      <Text accessibilityRole="header" style={{ color: theme.ink, fontSize: 28, fontWeight: '700' }}>
        {initial ? 'Edit question' : 'New question'}
      </Text>
      <Text style={{ color: theme.muted, lineHeight: 20 }}>
        Four choices. Mark every correct one. One mark is a single answer, and more than one is select-all.
        {domain ? ` This lands in ${DOMAIN_CATALOG[domain].exam === '220-1101' ? 'Core 1' : 'Core 2'}.` : ''}
      </Text>

      <Text style={{ color: theme.ink, fontWeight: '700' }}>Domain</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Domain" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {DOMAIN_IDS.map((id) => (
          <Chip key={id} label={DOMAIN_CATALOG[id].name} selected={domain === id} onPress={() => setDomain(id)} />
        ))}
      </View>

      <Text style={{ color: theme.ink, fontWeight: '700' }}>Prompt</Text>
      <TextInput
        accessibilityLabel="Prompt"
        value={prompt}
        onChangeText={setPrompt}
        multiline
        placeholder="Ask the question the way a ticket would."
        placeholderTextColor={theme.muted}
        style={{ ...field, minHeight: 96, textAlignVertical: 'top' }}
      />

      {LETTERS.map((letter, index) => (
        <View key={letter} style={{ gap: 8 }}>
          <Text style={{ color: theme.ink, fontWeight: '700' }}>Choice {letter}</Text>
          <TextInput
            accessibilityLabel={`Choice ${letter}`}
            value={choices[index]}
            onChangeText={(value) => updateChoice(index, value)}
            placeholder={`Answer ${letter}`}
            placeholderTextColor={theme.muted}
            style={field}
          />
          <Pressable
            accessibilityRole="checkbox"
            accessibilityLabel={`Choice ${letter} is correct`}
            accessibilityState={{ checked: correct.includes(index) }}
            onPress={() => toggleCorrect(index)}
            style={{
              minHeight: 44,
              borderRadius: 12,
              borderWidth: 2,
              borderColor: correct.includes(index) ? theme.accent : theme.line,
              backgroundColor: correct.includes(index) ? theme.accent : theme.surface,
              paddingHorizontal: 14,
              paddingVertical: 10,
              alignSelf: 'flex-start',
            }}
          >
            <Text style={{ color: correct.includes(index) ? theme.accentText : theme.ink, fontWeight: '700' }}>
              {correct.includes(index) ? '☑' : '☐'} Choice {letter} is correct
            </Text>
          </Pressable>
        </View>
      ))}

      <Text style={{ color: theme.ink, fontWeight: '700' }}>Explanation</Text>
      <TextInput
        accessibilityLabel="Explanation"
        value={explanation}
        onChangeText={setExplanation}
        multiline
        placeholder="Say why the right answers are right."
        placeholderTextColor={theme.muted}
        style={{ ...field, minHeight: 96, textAlignVertical: 'top' }}
      />

      <Text style={{ color: theme.ink, fontWeight: '700' }}>Tags</Text>
      <TextInput
        accessibilityLabel="Tags"
        value={tags}
        onChangeText={setTags}
        placeholder="Optional. Separate tags with commas."
        placeholderTextColor={theme.muted}
        autoCapitalize="none"
        style={field}
      />

      <View accessibilityLiveRegion="polite" style={{ gap: 4 }}>
        {errors.map((error) => (
          <Text key={error} style={{ color: theme.danger }}>
            {error}
          </Text>
        ))}
      </View>

      <Button label={initial ? 'Save changes' : 'Save question'} onPress={save} />
      <Button label="Cancel" variant="secondary" onPress={onCancel} />
    </View>
  );
}
