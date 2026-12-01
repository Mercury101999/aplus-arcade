import { useState } from 'react';
import { Modal, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/button';
import { ImportFileButton } from '@/components/import-file';
import { QuestionForm } from '@/components/question-form';
import { Screen } from '@/components/screen';
import { domainName } from '@/content/catalog';
import { questionBank } from '@/content/bank';
import type { CustomQuestion } from '@/content/custom-questions';
import { indexesToLetters, previewImport, customQuestionsToCsv, customQuestionsToJson, type ImportPreview } from '@/content/question-exchange';
import { CSV_TEMPLATE, JSON_TEMPLATE } from '@/content/question-template';
import { downloadTextFile } from '@/storage/download';
import { useTheme } from '@/theme/theme-context';

export function MyQuestionsScreen({
  questions,
  onSave,
  onDelete,
  onImport,
  onHome,
}: {
  questions: readonly CustomQuestion[];
  onSave: (question: CustomQuestion) => void;
  onDelete: (id: string) => void;
  onImport: (questions: readonly CustomQuestion[]) => void;
  onHome: () => void;
}) {
  const theme = useTheme();
  const [editing, setEditing] = useState<CustomQuestion | null | undefined>(undefined);
  const [paste, setPaste] = useState('');
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [pendingDelete, setPendingDelete] = useState<CustomQuestion | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const reservedIds = new Set<string>([
    ...questionBank.map((question) => question.id),
    ...questions.map((question) => question.id),
  ]);

  function runPreview(text: string) {
    setPaste(text);
    setPreview(previewImport(text, { existing: questions, reservedIds }));
    setNotice(null);
  }

  function download(filename: string, contents: string, mime: string) {
    const saved = downloadTextFile(filename, contents, mime);
    setNotice(
      saved
        ? `Downloaded ${filename}.`
        : 'Export downloads a file in the web app. The same templates are in the docs folder.',
    );
  }

  if (editing !== undefined) {
    return (
      <Screen>
        <QuestionForm
          key={editing?.id ?? 'new'}
          initial={editing}
          takenIds={[...reservedIds]}
          onSubmit={(question) => {
            onSave(question);
            setEditing(undefined);
            setNotice(editing ? 'Saved your changes.' : 'Saved this question on this device.');
          }}
          onCancel={() => setEditing(undefined)}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <Text accessibilityRole="header" style={{ color: theme.ink, fontSize: 32, fontWeight: '700' }}>
          My questions
        </Text>
        <Button label="Home" variant="ghost" onPress={onHome} />
      </View>
      <Text style={{ color: theme.muted, lineHeight: 22 }}>
        Write your own questions, or bring them in from a spreadsheet. They stay on this device and can join a
        round, the retry queue, and the domain scores.
      </Text>
      {notice ? <Text style={{ color: theme.ink }}>{notice}</Text> : null}
      <Button label="New question" onPress={() => setEditing(null)} />

      {questions.length === 0 ? (
        <Text style={{ color: theme.ink }}>
          No custom questions yet. The template has two examples you can import.
        </Text>
      ) : (
        questions.map((question) => (
          <View
            key={question.id}
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.line,
              borderWidth: 1,
              borderRadius: 18,
              padding: 16,
              gap: 8,
            }}
          >
            <Text style={{ color: theme.muted, fontWeight: '700' }}>
              {domainName(question.domain)} · {question.correct.length > 1 ? 'Select all' : 'One answer'} ·{' '}
              {indexesToLetters(question.correct)}
            </Text>
            <Text style={{ color: theme.ink, fontSize: 18, lineHeight: 26 }}>{question.prompt}</Text>
            {question.tags.length > 0 ? (
              <Text style={{ color: theme.muted }}>Tags: {question.tags.join(', ')}</Text>
            ) : null}
            <Text style={{ color: theme.muted, fontSize: 13 }}>{question.id}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Button
                label="Edit"
                variant="secondary"
                accessibilityLabel={`Edit ${question.id}`}
                onPress={() => setEditing(question)}
                style={{ flexGrow: 1 }}
              />
              <Button
                label="Delete"
                variant="danger"
                accessibilityLabel={`Delete ${question.id}`}
                onPress={() => setPendingDelete(question)}
                style={{ flexGrow: 1 }}
              />
            </View>
          </View>
        ))
      )}

      <View
        style={{
          backgroundColor: theme.surface,
          borderColor: theme.line,
          borderWidth: 1,
          borderRadius: 18,
          padding: 16,
          gap: 12,
        }}
      >
        <Text accessibilityRole="header" style={{ color: theme.ink, fontSize: 22, fontWeight: '700' }}>
          Import and export
        </Text>
        <Text style={{ color: theme.muted, lineHeight: 20 }}>
          CSV columns: domain, prompt, choiceA, choiceB, choiceC, choiceD, correct, explanation, tags. correct is
          a letter, or several letters separated by semicolons, such as B or A;C. Tags are optional.
        </Text>
        <TextInput
          accessibilityLabel="Paste CSV or JSON"
          value={paste}
          onChangeText={setPaste}
          multiline
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="Paste a CSV or JSON file here."
          placeholderTextColor={theme.muted}
          style={{
            color: theme.ink,
            backgroundColor: theme.bg,
            borderColor: theme.line,
            borderWidth: 2,
            borderRadius: 12,
            minHeight: 120,
            padding: 12,
            fontSize: 15,
            textAlignVertical: 'top',
          }}
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Button label="Preview import" variant="secondary" onPress={() => runPreview(paste)} style={{ flexGrow: 1 }} />
          <ImportFileButton onText={(_filename, text) => runPreview(text)} />
        </View>
        {preview ? <ImportSummary preview={preview} /> : null}
        <Button
          label={preview && preview.accepted.length > 0 ? `Import ${preview.accepted.length}` : 'Import'}
          disabled={!preview || preview.accepted.length === 0}
          onPress={() => {
            if (!preview || preview.accepted.length === 0) return;
            onImport(preview.accepted);
            setNotice(
              preview.accepted.length === 1
                ? 'Imported 1 question.'
                : `Imported ${preview.accepted.length} questions.`,
            );
            setPreview(null);
            setPaste('');
          }}
        />
        <Button
          label="Export CSV"
          variant="secondary"
          disabled={questions.length === 0}
          onPress={() =>
            download('aplus-arcade-my-questions.csv', customQuestionsToCsv(questions), 'text/csv')
          }
        />
        <Button
          label="Export JSON"
          variant="secondary"
          disabled={questions.length === 0}
          onPress={() =>
            download(
              'aplus-arcade-my-questions.json',
              customQuestionsToJson(questions),
              'application/json',
            )
          }
        />
        <Button
          label="Download CSV template"
          variant="ghost"
          onPress={() => download('aplus-arcade-question-template.csv', CSV_TEMPLATE, 'text/csv')}
        />
        <Button
          label="Download JSON example"
          variant="ghost"
          onPress={() => download('aplus-arcade-question-template.json', JSON_TEMPLATE, 'application/json')}
        />
      </View>

      <Modal visible={pendingDelete != null} transparent animationType="none" onRequestClose={() => setPendingDelete(null)}>
        <View
          accessibilityViewIsModal
          style={{
            flex: 1,
            backgroundColor: 'rgba(16, 20, 24, 0.72)',
            justifyContent: 'center',
            padding: 24,
          }}
        >
          <View
            accessibilityRole="alert"
            style={{
              backgroundColor: theme.surface,
              borderRadius: 18,
              padding: 20,
              gap: 12,
              borderWidth: 1,
              borderColor: theme.line,
            }}
          >
            <Text accessibilityRole="header" style={{ color: theme.ink, fontSize: 22, fontWeight: '700' }}>
              Delete this question?
            </Text>
            <Text style={{ color: theme.ink, lineHeight: 22 }}>
              {pendingDelete
                ? `"${pendingDelete.prompt}" leaves your rounds and the review queue. Domain scores you already earned stay.`
                : ''}
            </Text>
            <Button label="Keep question" onPress={() => setPendingDelete(null)} />
            <Button
              label="Delete question"
              variant="danger"
              onPress={() => {
                if (!pendingDelete) return;
                onDelete(pendingDelete.id);
                setPendingDelete(null);
                setNotice('Deleted that question. Scores you already earned stay.');
              }}
            />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function ImportSummary({ preview }: { preview: ImportPreview }) {
  const theme = useTheme();
  return (
    <View accessibilityLiveRegion="polite" style={{ gap: 6 }}>
      <Text style={{ color: theme.ink, fontWeight: '700' }}>
        {preview.accepted.length} ready, {preview.invalidCount} with errors, {preview.duplicateCount} duplicates
        skipped.
      </Text>
      {preview.issues.map((issue) => (
        <Text key={`${issue.kind}-${issue.label}-${issue.messages.join('|')}`} style={{ color: issue.kind === 'error' ? theme.danger : theme.muted }}>
          {issue.label}: {issue.messages.join(' ')}
        </Text>
      ))}
    </View>
  );
}
