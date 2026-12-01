import { questionBank } from '@/content/bank';
import {
  createCustomId,
  questionsForSource,
  reviewCountsForQuestions,
  validateCustomQuestion,
  type CustomQuestion,
} from '@/content/custom-questions';
import { applyAnswer, emptyProgress, forgetQuestion } from '@/game/progress';
import { pickQuestions } from '@/game/quiz';

const custom: CustomQuestion = {
  id: 'custom-pool-1',
  exam: '220-1101',
  domain: 'networking',
  prompt: 'Custom prompt for the pool filter.',
  choices: ['One', 'Two', 'Three', 'Four'],
  correct: [1],
  explanation: 'Two is the custom answer.',
  tags: ['lab'],
};

describe('custom questions', () => {
  it('keeps custom ids off the built-in bank and out of taken ids', () => {
    expect(questionBank.every((question) => !question.id.startsWith('custom-'))).toBe(true);
    const taken = new Set(['custom-fixed-1']);
    const first = createCustomId(taken, () => 0.25, () => 1_700_000_000_000);
    const second = createCustomId(new Set([...taken, first]), () => 0.25, () => 1_700_000_000_000);
    expect(first.startsWith('custom-')).toBe(true);
    expect(second.startsWith('custom-')).toBe(true);
    expect(second).not.toBe(first);
    expect(taken.has(first)).toBe(false);
  });

  it('rejects an empty choice and a question with no correct answer', () => {
    const result = validateCustomQuestion({
      domain: 'security',
      prompt: 'Which control is useful at a shared desk?',
      choices: ['Lock the workstation', '', 'Mail the password', 'Disable the firewall'],
      correct: [],
      explanation: '',
      tags: ['physical'],
    });
    expect(result.question).toBeNull();
    expect(result.errors).toEqual(
      expect.arrayContaining([
        'Choice B is empty.',
        'Mark at least one correct answer.',
        'Enter an explanation.',
      ]),
    );
  });

  it('mixes custom questions into rounds, retry, and domain stats', () => {
    expect(questionsForSource(questionBank, [custom], 'builtin').some((question) => question.id === custom.id)).toBe(
      false,
    );
    expect(questionsForSource(questionBank, [custom], 'custom').map((question) => question.id)).toEqual([custom.id]);
    expect(questionsForSource(questionBank, [custom], 'all').some((question) => question.id === custom.id)).toBe(true);

    const missed = applyAnswer(
      emptyProgress(),
      custom,
      { selected: [0], confidence: 'sure' },
      new Date('2026-12-01T12:00:00'),
    );
    expect(missed.correct).toBe(false);
    expect(missed.state.review[custom.id]?.reason).toBe('missed');
    expect(missed.state.byDomain.networking).toEqual({ answered: 1, correct: 0 });
    expect(missed.state.byExam['220-1101']).toEqual({ answered: 1, correct: 0 });
    expect(missed.state.xp).toBe(5);

    const customRetry = pickQuestions(
      questionsForSource(questionBank, [custom], 'custom'),
      { mode: 'retry', exam: 'all', domain: 'all', count: 10 },
      [custom.id, 'net-01'],
    );
    expect(customRetry.map((question) => question.id)).toEqual([custom.id]);

    const builtinRetry = pickQuestions(
      questionsForSource(questionBank, [custom], 'builtin'),
      { mode: 'retry', exam: 'all', domain: 'all', count: 10 },
      [custom.id, 'net-01'],
    );
    expect(builtinRetry.map((question) => question.id)).toEqual(['net-01']);

    const cleared = applyAnswer(
      missed.state,
      custom,
      { selected: [1], confidence: 'somewhat' },
      new Date('2026-12-01T12:00:00'),
    );
    expect(cleared.reviewChange).toBe('cleared');
    expect(cleared.state.review[custom.id]).toBeUndefined();
    expect(cleared.state.byDomain.networking).toEqual({ answered: 2, correct: 1 });

    const hidden = reviewCountsForQuestions(missed.state.review, questionsForSource([], [custom], 'builtin'));
    expect(hidden).toEqual({ total: 0, missed: 0, lowConfidence: 0, hidden: 1 });

    const forgotten = forgetQuestion(missed.state, custom.id);
    expect(forgotten.review[custom.id]).toBeUndefined();
    expect(forgotten.byDomain.networking).toEqual(missed.state.byDomain.networking);
    expect(forgotten.xp).toBe(missed.state.xp);
  });
});
