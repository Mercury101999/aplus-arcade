import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  isCustomQuestionId,
  normalizeTags,
  validateCustomQuestion,
  type CustomQuestion,
  type QuestionSource,
} from '@/content/custom-questions';
import { SAVE_VERSION, STORAGE_KEY, STORAGE_KEY_V2 } from '@/game/constants';
import { emptyProgress, sanitizeProgress, type ProgressState } from '@/game/progress';

export interface AppSave {
  version: typeof SAVE_VERSION;
  progress: ProgressState;
  customQuestions: CustomQuestion[];
  questionSource: QuestionSource;
}

export function emptySave(): AppSave {
  return {
    version: SAVE_VERSION,
    progress: emptyProgress(),
    customQuestions: [],
    questionSource: 'all',
  };
}

/**
 * Fold a version 1 progress blob and a version 2 save into one save.
 * A readable version 2 save wins. If that save has no progress object, the
 * version 1 progress is kept and any valid custom questions still come along.
 * A missing or unreadable version 2 save is rebuilt from version 1.
 */
export function migrateSave(v1: unknown, v2: unknown): AppSave {
  const legacy = v1 == null ? null : sanitizeProgress(v1);
  const next = readSaveV2(v2);
  if (next) {
    if (!next.hadProgress && legacy) return { ...next.save, progress: legacy };
    return next.save;
  }
  if (legacy) {
    return {
      version: SAVE_VERSION,
      progress: legacy,
      customQuestions: [],
      questionSource: 'all',
    };
  }
  return emptySave();
}

export async function loadSave(): Promise<AppSave> {
  let v2raw: string | null = null;
  let v1raw: string | null = null;
  try {
    [v2raw, v1raw] = await Promise.all([
      AsyncStorage.getItem(STORAGE_KEY_V2),
      AsyncStorage.getItem(STORAGE_KEY),
    ]);
  } catch {
    return emptySave();
  }

  const save = migrateSave(parseJson(v1raw), parseJson(v2raw));
  if (parseJson(v2raw) == null && parseJson(v1raw) != null) {
    try {
      await AsyncStorage.setItem(STORAGE_KEY_V2, JSON.stringify(save));
    } catch {
      // Version 1 still holds the progress.
    }
  }
  return save;
}

export async function saveSave(save: AppSave): Promise<void> {
  const stored: AppSave = {
    version: SAVE_VERSION,
    progress: { ...save.progress, version: 1 },
    customQuestions: save.customQuestions,
    questionSource: save.questionSource === 'builtin' || save.questionSource === 'custom' ? save.questionSource : 'all',
  };
  await AsyncStorage.setItem(STORAGE_KEY_V2, JSON.stringify(stored));
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(stored.progress));
}

function parseJson(raw: string | null): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function readSaveV2(value: unknown): { save: AppSave; hadProgress: boolean } | null {
  const record = asRecord(value);
  if (!record || record.version !== SAVE_VERSION) return null;
  const hadProgress = asRecord(record.progress) != null;
  const progress = hadProgress ? readProgress(record.progress) : emptyProgress();
  return {
    hadProgress,
    save: {
      version: SAVE_VERSION,
      progress,
      customQuestions: readCustomQuestions(record.customQuestions),
      questionSource: readSource(record.questionSource),
    },
  };
}

function readProgress(value: unknown): ProgressState {
  const record = asRecord(value);
  if (record && record.version !== 1) return sanitizeProgress({ ...record, version: 1 });
  return sanitizeProgress(value);
}

function readSource(value: unknown): QuestionSource {
  if (value === 'builtin' || value === 'custom' || value === 'all') return value;
  return 'all';
}

function readCustomQuestions(value: unknown): CustomQuestion[] {
  if (!Array.isArray(value)) return [];
  const accepted: CustomQuestion[] = [];
  const taken = new Set<string>();
  for (const item of value) {
    const question = readStoredQuestion(item);
    if (!question || taken.has(question.id)) continue;
    taken.add(question.id);
    accepted.push(question);
  }
  return accepted;
}

function readStoredQuestion(value: unknown): CustomQuestion | null {
  const record = asRecord(value);
  if (!record) return null;
  const id = typeof record.id === 'string' ? record.id.trim().toLowerCase() : '';
  if (!isCustomQuestionId(id)) return null;
  const choices = Array.isArray(record.choices)
    ? record.choices.filter((choice): choice is string => typeof choice === 'string')
    : [];
  const correct = Array.isArray(record.correct)
    ? record.correct.filter((index): index is number => typeof index === 'number')
    : [];
  const tags = Array.isArray(record.tags)
    ? record.tags.filter((tag): tag is string => typeof tag === 'string')
    : [];
  const validated = validateCustomQuestion({
    id,
    domain: typeof record.domain === 'string' ? record.domain : '',
    prompt: typeof record.prompt === 'string' ? record.prompt : '',
    choices,
    correct,
    explanation: typeof record.explanation === 'string' ? record.explanation : '',
    tags: normalizeTags(tags).tags,
  });
  if (!validated.question) return null;
  return { ...validated.question, id };
}
