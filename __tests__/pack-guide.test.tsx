import { screen } from '@testing-library/react-native';

import { PackGuideScreen } from '@/screens/pack-guide-screen';

import { press, renderApp } from './render';

const guide = `# Example pack

This guide is sample text for the topic-pack pipeline.

## What a guide can include

- A short heading
- **Bold** for the one thing to remember
`;

describe('PackGuideScreen', () => {
  it('renders a pack guide in the app theme', async () => {
    const onBack = jest.fn();
    await renderApp(<PackGuideScreen title="Example pack" markdown={guide} example onBack={onBack} />);
    expect(screen.getAllByText('Example pack').length).toBeGreaterThan(0);
    expect(screen.getByText('Example. Not a real study set.')).toBeTruthy();
    expect(screen.getByText('What a guide can include')).toBeTruthy();
    expect(screen.getByText(/A short heading/)).toBeTruthy();
    expect(screen.getByText('Bold')).toBeTruthy();
    await press(screen.getByRole('button', { name: 'Back' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
