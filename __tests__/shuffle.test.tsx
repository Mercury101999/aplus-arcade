import { screen } from '@testing-library/react-native';

import { QuizSession } from '@/components/quiz-session';
import type { Question } from '@/content/types';
import { applyAnswer, emptyProgress } from '@/game/progress';
import { isSelectionCorrect, shuffleChoices } from '@/game/quiz';

import { press, renderApp } from './render';

function question(correct: number[]): Question {
  return {
    id: 'pack-example-01',
    packId: 'example',
    packTitle: 'Example pack',
    topic: 'Sample',
    prompt: 'Which sample choice is marked correct in the file?',
    choices: ['Alpha', 'Beta', 'Gamma', 'Delta'],
    correct,
    explanation: 'Beta is the sample answer stored at letter B in the file.',
  };
}

describe('answer shuffling', () => {
  it('moves a file stored as B so the correct letter is not a pattern', () => {
    const original = question([1]);
    const before = original.choices.join('|');
    const shuffled = shuffleChoices(original, () => 0);
    expect(original.choices.join('|')).toBe(before);
    expect(original.correct).toEqual([1]);
    expect(shuffled.correct).toEqual([0]);
    expect(shuffled.choices[shuffled.correct[0] ?? -1]).toBe('Beta');
    expect(shuffled.choices).toEqual(['Beta', 'Gamma', 'Delta', 'Alpha']);
  });

  it('keeps select-all grading pointed at the same choice text', () => {
    const original = question([0, 3]);
    const shuffled = shuffleChoices(original, () => 0);
    const originalText = original.correct.map((index) => original.choices[index]).sort();
    const shuffledText = shuffled.correct.map((index) => shuffled.choices[index]).sort();
    expect(shuffledText).toEqual(originalText);
    expect(isSelectionCorrect(shuffled.correct, shuffled.correct)).toBe(true);
    expect(isSelectionCorrect([0], shuffled.correct)).toBe(false);

    const graded = applyAnswer(
      emptyProgress(),
      shuffled,
      { selected: [...shuffled.correct], confidence: 'sure' },
      new Date('2026-12-01T12:00:00'),
    );
    expect(graded.correct).toBe(true);
    expect(graded.state.xp).toBe(20);
    expect(graded.state.review[original.id]).toBeUndefined();
    expect(graded.state.byDomain.networking.answered).toBe(0);
    expect(graded.state.byPack.example).toEqual({ answered: 1, correct: 1 });
  });

  it('grades the shuffled choice in the quiz session', async () => {
    const onGrade = jest.fn((item: Question, input: { selected: number[]; confidence: 'guessing' | 'somewhat' | 'sure' }) => {
      const correct = isSelectionCorrect(input.selected, item.correct);
      return {
        correct,
        xpGained: correct ? 20 : 5,
        confidentlyWrong: false,
        reviewChange: 'none' as const,
        unlocked: [],
      };
    });
    await renderApp(
      <QuizSession
        questions={[question([1])]}
        random={() => 0}
        reduceMotion
        onGrade={onGrade}
        onComplete={jest.fn(() => ({ unlocked: [] }))}
        onAgain={jest.fn()}
        onRetry={jest.fn()}
        onProgress={jest.fn()}
        onExit={jest.fn()}
      />,
    );

    expect(screen.getByText(/Sample · Example pack · pack-example-01/)).toBeTruthy();
    await press(screen.getByRole('radio', { name: 'Beta' }));
    await press(screen.getByRole('radio', { name: 'Sure' }));
    await press(screen.getByRole('button', { name: 'Check answer' }));
    expect(screen.getByText('Correct')).toBeTruthy();
    expect(onGrade).toHaveBeenCalledWith(
      expect.objectContaining({
        choices: ['Beta', 'Gamma', 'Delta', 'Alpha'],
        correct: [0],
      }),
      { selected: [0], confidence: 'sure' },
    );
  });
});
