import { screen } from '@testing-library/react-native';

import type { TopicPack } from '@/content/packs';
import type { Question } from '@/content/types';
import { emptyProgress } from '@/game/progress';

import { press, renderApp } from './render';
import { PacksScreen } from '@/screens/packs-screen';

function question(id: string, topic: string): Question {
  return {
    id,
    packId: 'fiber',
    packTitle: 'Fiber basics',
    topic,
    prompt: `${id} placeholder prompt for the picker.`,
    choices: ['Alpha', 'Beta', 'Gamma', 'Delta'],
    correct: [0],
    explanation: 'Alpha is the placeholder answer.',
  };
}

const fiber: TopicPack = {
  slug: 'fiber',
  title: 'Fiber basics',
  category: 'Technology',
  description: 'A placeholder pack about light through glass.',
  company: 'Northwind',
  role: 'Field tech',
  date: '2026-12-01',
  topics: ['Fiber'],
  example: false,
  guide: '# Fiber\n\nRead this before the round.\n',
  questions: [question('pack-fiber-01', 'Fiber'), question('pack-fiber-02', 'Fiber')],
};

const desk: TopicPack = {
  slug: 'desk',
  title: 'Help desk screen',
  category: 'Jobs',
  description: 'A placeholder quiz for one application.',
  date: '2026-11-02',
  topics: [],
  example: false,
  guide: null,
  questions: [question('pack-desk-01', 'Tickets')],
};

describe('PacksScreen', () => {
  it('groups All A+, My questions, and packs, and shows pack progress', async () => {
    const state = emptyProgress();
    state.byPack.fiber = { answered: 2, correct: 1 };
    state.review['pack-fiber-01'] = { reason: 'missed', updatedAt: '2026-12-01' };
    const onStartAplus = jest.fn();
    const onStartCustom = jest.fn();
    const onStartPack = jest.fn();
    const onRetryPack = jest.fn();
    const onOpenGuide = jest.fn();

    await renderApp(
      <PacksScreen
        state={state}
        builtinCount={157}
        customCount={3}
        packs={[fiber, desk]}
        onStartAplus={onStartAplus}
        onStartCustom={onStartCustom}
        onStartPack={onStartPack}
        onRetryPack={onRetryPack}
        onOpenGuide={onOpenGuide}
        onHome={jest.fn()}
      />,
    );

    expect(screen.getByText('A+ Arcade')).toBeTruthy();
    expect(screen.getByText('Jobs')).toBeTruthy();
    expect(screen.getByText('Technology')).toBeTruthy();
    expect(screen.getByText('1 of 2 correct (50%)')).toBeTruthy();
    expect(screen.getByText('Northwind · Field tech')).toBeTruthy();
    expect(screen.getByText('Not started')).toBeTruthy();

    await press(screen.getByRole('button', { name: 'Start All A+' }));
    await press(screen.getByRole('button', { name: 'Start My questions' }));
    await press(screen.getByRole('button', { name: 'Start Fiber basics' }));
    await press(screen.getByRole('button', { name: 'Retry missed for Fiber basics (1)' }));
    await press(screen.getByRole('button', { name: 'Read guide for Fiber basics' }));

    expect(onStartAplus).toHaveBeenCalledTimes(1);
    expect(onStartCustom).toHaveBeenCalledTimes(1);
    expect(onStartPack).toHaveBeenCalledWith('fiber');
    expect(onRetryPack).toHaveBeenCalledWith('fiber');
    expect(onOpenGuide).toHaveBeenCalledWith('fiber');
    expect(screen.queryByRole('button', { name: 'Read guide for Help desk screen' })).toBeNull();
  });
});
