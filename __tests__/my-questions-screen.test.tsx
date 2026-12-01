import { act, fireEvent, screen } from '@testing-library/react-native';

import type { CustomQuestion } from '@/content/custom-questions';
import { MyQuestionsScreen } from '@/screens/my-questions-screen';

import { press, renderApp } from './render';

const existing: CustomQuestion = {
  id: 'custom-keep-1',
  exam: '220-1102',
  domain: 'security',
  prompt: 'Which control stops a passerby from using an unlocked desk?',
  choices: ['Lock the workstation', 'Mail the password', 'Disable the firewall', 'Share the admin token'],
  correct: [0],
  explanation: 'Locking the workstation keeps a passerby out of the signed-in session.',
  tags: ['physical'],
};

async function fill(label: string, value: string) {
  await act(async () => {
    fireEvent.changeText(screen.getByLabelText(label), value);
  });
}

describe('My questions editor', () => {
  it('blocks an empty question, then saves a valid one', async () => {
    const onSave = jest.fn();
    await renderApp(
      <MyQuestionsScreen
        questions={[]}
        onSave={onSave}
        onDelete={jest.fn()}
        onImport={jest.fn()}
        onHome={jest.fn()}
      />,
    );

    await press(screen.getByRole('button', { name: 'New question' }));
    await press(screen.getByRole('button', { name: 'Save question' }));
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByText('Choose a domain.')).toBeTruthy();
    expect(screen.getByText('Enter a prompt.')).toBeTruthy();
    expect(screen.getByText('Choice A is empty.')).toBeTruthy();
    expect(screen.getByText('Mark at least one correct answer.')).toBeTruthy();
    expect(screen.getByText('Enter an explanation.')).toBeTruthy();

    await press(screen.getByRole('radio', { name: 'Security' }));
    await fill('Prompt', 'Which control stops a passerby from using an unlocked desk?');
    await fill('Choice A', 'Lock the workstation');
    await fill('Choice B', 'Mail the password');
    await fill('Choice C', 'Disable the firewall');
    await fill('Choice D', 'Share the admin token');
    await press(screen.getByRole('checkbox', { name: 'Choice A is correct' }));
    await fill('Explanation', 'Locking the workstation keeps a passerby out of the signed-in session.');
    await fill('Tags', 'physical, desk');
    await press(screen.getByRole('button', { name: 'Save question' }));

    expect(onSave).toHaveBeenCalledTimes(1);
    const saved = onSave.mock.calls[0]?.[0] as CustomQuestion;
    expect(saved.domain).toBe('security');
    expect(saved.exam).toBe('220-1102');
    expect(saved.correct).toEqual([0]);
    expect(saved.choices[1]).toBe('Mail the password');
    expect(saved.tags).toEqual(['physical', 'desk']);
    expect(saved.id.startsWith('custom-')).toBe(true);
    expect(screen.getByText('My questions')).toBeTruthy();
  });

  it('edits a question and asks before deleting it', async () => {
    const onSave = jest.fn();
    const onDelete = jest.fn();
    await renderApp(
      <MyQuestionsScreen
        questions={[existing]}
        onSave={onSave}
        onDelete={onDelete}
        onImport={jest.fn()}
        onHome={jest.fn()}
      />,
    );

    await press(screen.getByRole('button', { name: 'Edit custom-keep-1' }));
    await fill('Prompt', 'Which control stops a passerby from using a signed-in desk?');
    await press(screen.getByRole('button', { name: 'Save changes' }));
    expect(onSave).toHaveBeenCalledTimes(1);
    const saved = onSave.mock.calls[0]?.[0] as CustomQuestion;
    expect(saved.id).toBe('custom-keep-1');
    expect(saved.prompt).toMatch(/signed-in desk/);
    expect(saved.correct).toEqual([0]);

    await press(screen.getByRole('button', { name: 'Delete custom-keep-1' }));
    expect(screen.getByText('Delete this question?')).toBeTruthy();
    await press(screen.getByRole('button', { name: 'Keep question' }));
    expect(onDelete).not.toHaveBeenCalled();

    await press(screen.getByRole('button', { name: 'Delete custom-keep-1' }));
    await press(screen.getByRole('button', { name: 'Delete question' }));
    expect(onDelete).toHaveBeenCalledWith('custom-keep-1');
  });

  it('shows import errors and imports only the valid row', async () => {
    const onImport = jest.fn();
    await renderApp(
      <MyQuestionsScreen
        questions={[]}
        onSave={jest.fn()}
        onDelete={jest.fn()}
        onImport={onImport}
        onHome={jest.fn()}
      />,
    );

    const csv = [
      'domain,prompt,choiceA,choiceB,choiceC,choiceD,correct,explanation,tags',
      'security,"Which control stops a passerby from using an unlocked desk?","Lock the workstation","Mail the password","Disable the firewall","Share the admin token",A,"Locking the workstation keeps a passerby out of the signed-in session.",physical',
      'security,"Broken row","","Only one","Still short","Nope",,"",',
    ].join('\n');
    await fill('Paste CSV or JSON', csv);
    await press(screen.getByRole('button', { name: 'Preview import' }));
    expect(screen.getByText(/1 ready, 1 with errors, 0 duplicates skipped/)).toBeTruthy();
    expect(screen.getByText(/Choice A is empty/)).toBeTruthy();

    await press(screen.getByRole('button', { name: 'Import 1' }));
    expect(onImport).toHaveBeenCalledTimes(1);
    const imported = onImport.mock.calls[0]?.[0] as CustomQuestion[];
    expect(imported).toHaveLength(1);
    expect(imported[0]?.domain).toBe('security');
    expect(imported[0]?.id.startsWith('custom-')).toBe(true);
    expect(screen.getByText('Imported 1 question.')).toBeTruthy();
  });
});
