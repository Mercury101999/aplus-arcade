import { screen } from '@testing-library/react-native';

import { emptyProgress, type ProgressState } from '@/game/progress';
import { HomeScreen } from '@/screens/home-screen';

import { press, renderApp } from './render';

function withReview(): ProgressState {
  return {
    ...emptyProgress(),
    review: {
      'net-01': { reason: 'missed', updatedAt: '2026-11-18' },
      'md-01': { reason: 'low-confidence', updatedAt: '2026-11-18' },
    },
  };
}

describe('HomeScreen', () => {
  it('starts a filtered round and keeps retry disabled when the queue is empty', async () => {
    const onStart = jest.fn();
    const onRetry = jest.fn();
    const onChangeSource = jest.fn();
    const onOpenQuestions = jest.fn();
    const onOpenPacks = jest.fn();
    await renderApp(
      <HomeScreen
        state={emptyProgress()}
        customQuestions={[]}
        source="all"
        onChangeSource={onChangeSource}
        onStart={onStart}
        onRetry={onRetry}
        onOpenProgress={jest.fn()}
        onOpenQuestions={onOpenQuestions}
        onOpenPacks={onOpenPacks}
      />,
    );
    await press(screen.getByRole('radio', { name: 'Core 1 · 220-1101' }));
    await press(screen.getByRole('radio', { name: 'Networking' }));
    await press(screen.getByRole('button', { name: 'Start round' }));
    expect(onStart).toHaveBeenCalledWith('220-1101', 'networking');
    await press(screen.getByRole('radio', { name: 'My questions only' }));
    expect(onChangeSource).toHaveBeenCalledWith('custom');
    await press(screen.getByRole('button', { name: 'My questions' }));
    expect(onOpenQuestions).toHaveBeenCalledTimes(1);
    await press(screen.getByRole('button', { name: 'Topic packs' }));
    expect(onOpenPacks).toHaveBeenCalledTimes(1);

    const retry = screen.getByRole('button', { name: 'Retry missed' });
    expect(retry.props.accessibilityState.disabled).toBe(true);
    await press(retry);
    expect(onRetry).not.toHaveBeenCalled();
  });

  it('offers the review queue when it has questions', async () => {
    const onRetry = jest.fn();
    await renderApp(
      <HomeScreen
        state={withReview()}
        customQuestions={[]}
        source="all"
        onChangeSource={jest.fn()}
        onStart={jest.fn()}
        onRetry={onRetry}
        onOpenProgress={jest.fn()}
        onOpenQuestions={jest.fn()}
        onOpenPacks={jest.fn()}
      />,
    );
    await press(screen.getByRole('button', { name: 'Retry missed (2)' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/1 missed and 1 low-confidence/)).toBeTruthy();
  });
});
