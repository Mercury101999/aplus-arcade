import { useRouter } from 'expo-router';

import { MyQuestionsScreen } from '@/screens/my-questions-screen';
import { useProgress } from '@/state/progress-context';

export default function QuestionsRoute() {
  const router = useRouter();
  const { ready, customQuestions, saveCustomQuestion, deleteCustomQuestion, importCustomQuestions } = useProgress();
  if (!ready) return null;

  return (
    <MyQuestionsScreen
      questions={customQuestions}
      onSave={saveCustomQuestion}
      onDelete={deleteCustomQuestion}
      onImport={importCustomQuestions}
      onHome={() => router.replace('/')}
    />
  );
}
