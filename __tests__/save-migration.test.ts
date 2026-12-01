import AsyncStorage from '@react-native-async-storage/async-storage';

import type { CustomQuestion } from '@/content/custom-questions';
import { STORAGE_KEY, STORAGE_KEY_V2 } from '@/game/constants';
import { emptyProgress, sanitizeProgress } from '@/game/progress';
import { loadSave, migrateSave, saveSave } from '@/storage/save';

const legacy = {
  version: 1,
  xp: 80,
  streak: 4,
  lastActiveDate: '2026-11-30',
  totals: { answered: 20, correct: 15 },
  byExam: {
    '220-1101': { answered: 12, correct: 9 },
    '220-1102': { answered: 8, correct: 6 },
  },
  byDomain: {
    networking: { answered: 5, correct: 4 },
  },
  review: {
    'net-04': { reason: 'missed', updatedAt: '2026-11-30' },
  },
  achievements: ['first-round'],
  confidentMisses: ['net-04'],
};

const custom: CustomQuestion = {
  id: 'custom-saved-1',
  exam: '220-1101',
  domain: 'hardware',
  prompt: 'Which module fits a laptop?',
  choices: ['DIMM', 'SODIMM', 'SIMM', 'CMOS battery'],
  correct: [1],
  explanation: 'Laptops take SODIMM modules.',
  tags: ['memory'],
};

describe('save migration', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('copies version 1 progress forward and leaves that progress version at 1', () => {
    const save = migrateSave(legacy, null);
    expect(save.version).toBe(2);
    expect(save.progress.version).toBe(1);
    expect(save.progress.xp).toBe(80);
    expect(save.progress.streak).toBe(4);
    expect(save.progress.lastActiveDate).toBe('2026-11-30');
    expect(save.progress.totals).toEqual({ answered: 20, correct: 15 });
    expect(save.progress.byExam['220-1101']).toEqual({ answered: 12, correct: 9 });
    expect(save.progress.byDomain.networking).toEqual({ answered: 5, correct: 4 });
    expect(save.progress.byDomain.hardware).toEqual({ answered: 0, correct: 0 });
    expect(save.progress.review['net-04']?.reason).toBe('missed');
    expect(save.progress.achievements).toEqual(['first-round']);
    expect(save.progress.confidentMisses).toEqual(['net-04']);
    expect(save.customQuestions).toEqual([]);
    expect(save.questionSource).toBe('all');
    expect(save.progress.byPack).toEqual({});
    expect(sanitizeProgress(legacy).version).toBe(1);
    expect(sanitizeProgress(legacy).byPack).toEqual({});
  });

  it('prefers a version 2 save over an older version 1 blob', () => {
    const progress = emptyProgress();
    progress.xp = 120;
    progress.streak = 2;
    const save = migrateSave(legacy, {
      version: 2,
      progress,
      customQuestions: [custom],
      questionSource: 'custom',
    });
    expect(save.progress.xp).toBe(120);
    expect(save.progress.streak).toBe(2);
    expect(save.customQuestions).toEqual([custom]);
    expect(save.questionSource).toBe('custom');
    expect(save.progress.version).toBe(1);
  });

  it('keeps version 1 progress when version 2 has questions but no progress object', () => {
    const broken = {
      ...custom,
      choices: ['only one'],
      id: 'net-01',
    };
    const save = migrateSave(legacy, {
      version: 2,
      customQuestions: [custom, broken],
      questionSource: 'builtin',
    });
    expect(save.progress.xp).toBe(80);
    expect(save.progress.review['net-04']?.reason).toBe('missed');
    expect(save.customQuestions).toEqual([custom]);
    expect(save.questionSource).toBe('builtin');
  });

  it('does not restore stale version 1 progress over an intentional reset', () => {
    const save = migrateSave(legacy, {
      version: 2,
      progress: emptyProgress(),
      customQuestions: [custom],
      questionSource: 'all',
    });
    expect(save.progress.xp).toBe(0);
    expect(save.progress.review).toEqual({});
    expect(save.customQuestions).toEqual([custom]);
  });

  it('loads version 1 from storage without deleting it', async () => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(legacy));
    const loaded = await loadSave();
    expect(loaded.progress.xp).toBe(80);
    expect(loaded.progress.review['net-04']?.reason).toBe('missed');
    expect(loaded.customQuestions).toEqual([]);
    expect(JSON.parse((await AsyncStorage.getItem(STORAGE_KEY)) ?? '{}')).toMatchObject({ xp: 80 });
    expect(JSON.parse((await AsyncStorage.getItem(STORAGE_KEY_V2)) ?? '{}').version).toBe(2);

    await AsyncStorage.setItem(STORAGE_KEY_V2, '{not json');
    const healed = await loadSave();
    expect(healed.progress.xp).toBe(80);
    expect(healed.progress.streak).toBe(4);
  });

  it('mirrors progress back to the version 1 key when the version 2 save is written', async () => {
    const progress = emptyProgress();
    progress.xp = 45;
    progress.review = { 'custom-saved-1': { reason: 'missed', updatedAt: '2026-12-01' } };
    await saveSave({
      version: 2,
      progress,
      customQuestions: [custom],
      questionSource: 'all',
    });
    const storedV1 = JSON.parse((await AsyncStorage.getItem(STORAGE_KEY)) ?? '{}') as { version: number; xp: number };
    expect(storedV1.version).toBe(1);
    expect(storedV1.xp).toBe(45);
    const loaded = await loadSave();
    expect(loaded.progress.xp).toBe(45);
    expect(loaded.progress.review['custom-saved-1']?.reason).toBe('missed');
    expect(loaded.customQuestions[0]?.id).toBe('custom-saved-1');
  });
});
