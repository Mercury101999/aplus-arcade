import { DOMAIN_CATALOG } from './catalog';
import { DOMAIN_IDS, type DomainId, type ExamId, type Question } from './types';

/** Prefix reserved for questions Jack writes. Built-in ids never use it. */
export const CUSTOM_ID_PREFIX = 'custom-';

export const CUSTOM_CHOICE_COUNT = 4;

const CHOICE_LETTERS = ['A', 'B', 'C', 'D'] as const;

const MAX_PROMPT = 500;
const MAX_CHOICE = 280;
const MAX_EXPLANATION = 1000;
const MAX_TAGS = 8;
const MAX_TAG = 32;

export type QuestionSource = 'all' | 'builtin' | 'custom';

export interface CustomQuestion extends Question {
  exam: ExamId;
  domain: DomainId;
  tags: string[];
}

export interface CustomQuestionInput {
  id?: string;
  domain: string;
  prompt: string;
  choices: readonly string[];
  correct: readonly number[];
  explanation: string;
  tags?: readonly string[];
}

export function isCustomQuestionId(id: string): boolean {
  return /^custom-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id);
}

export function resolveDomain(value: string): DomainId | null {
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return null;
  for (const id of DOMAIN_IDS) {
    if (id === trimmed || DOMAIN_CATALOG[id].name.toLowerCase() === trimmed) return id;
  }
  return null;
}

export function questionKey(question: { domain: string; prompt: string }): string {
  return `${question.domain}\n${question.prompt.trim().replace(/\s+/g, ' ').toLowerCase()}`;
}

export function createCustomId(
  taken: ReadonlySet<string>,
  random: () => number = Math.random,
  now: () => number = Date.now,
): string {
  const stamp = now().toString(36);
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const noise = Math.floor(random() * 36 ** 6)
      .toString(36)
      .padStart(6, '0');
    const id = `${CUSTOM_ID_PREFIX}${stamp}-${noise}`;
    if (!taken.has(id)) return id;
  }
  const fallback = `${CUSTOM_ID_PREFIX}${stamp}-x${(taken.size + 1).toString(36)}`;
  if (!taken.has(fallback)) return fallback;
  return `${fallback}-${Math.floor(random() * 36 ** 4).toString(36)}`;
}

export function normalizeTags(tags: readonly string[]): { tags: string[]; error?: string } {
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const tag of tags) {
    const text = tag.trim().replace(/\s+/g, ' ');
    if (!text) continue;
    if (text.length > MAX_TAG) return { tags: [], error: 'Tags must be 32 characters or fewer.' };
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push(text);
  }
  if (cleaned.length > MAX_TAGS) return { tags: [], error: 'Use at most 8 tags.' };
  return { tags: cleaned };
}

export function splitTags(value: string): string[] {
  return value.split(/[;,]/);
}

export function tidy(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export interface QuestionContent {
  prompt: string;
  choices: string[];
  correct: number[];
  explanation: string;
  tags: string[];
}

/** Shared prompt, choice, answer, and explanation checks used by My questions and topic packs. */
export function validateQuestionContent(input: {
  prompt: string;
  choices: readonly string[];
  correct: readonly number[];
  explanation: string;
  tags?: readonly string[];
}): { errors: string[]; content: QuestionContent | null } {
  const errors: string[] = [];
  const prompt = tidy(input.prompt);
  if (!prompt) errors.push('Enter a prompt.');
  else if (prompt.length > MAX_PROMPT) errors.push('Prompt is too long.');

  const choices = input.choices.map((choice) => tidy(choice));
  if (choices.length !== CUSTOM_CHOICE_COUNT) {
    errors.push('Use exactly four choices.');
  } else {
    choices.forEach((choice, index) => {
      if (!choice) errors.push(`Choice ${CHOICE_LETTERS[index]} is empty.`);
      else if (choice.length > MAX_CHOICE) errors.push(`Choice ${CHOICE_LETTERS[index]} is too long.`);
    });
    if (choices.every((choice) => choice.length > 0) && new Set(choices.map((choice) => choice.toLowerCase())).size !== choices.length) {
      errors.push('Choices must be different.');
    }
  }

  const correct = [...new Set(input.correct)].sort((left, right) => left - right);
  if (correct.length === 0) {
    errors.push('Mark at least one correct answer.');
  } else if (
    correct.some((index) => !Number.isInteger(index) || index < 0 || index >= choices.length)
  ) {
    errors.push('Correct must use letters A through D, such as B or A;C.');
  } else if (choices.length > 0 && correct.length >= choices.length) {
    errors.push('Leave at least one choice unmarked.');
  }

  const explanation = tidy(input.explanation);
  if (!explanation) errors.push('Enter an explanation.');
  else if (explanation.length > MAX_EXPLANATION) errors.push('Explanation is too long.');

  const parsedTags = normalizeTags(input.tags ?? []);
  if (parsedTags.error) errors.push(parsedTags.error);

  if (errors.length > 0) return { errors, content: null };
  return {
    errors: [],
    content: { prompt, choices, correct, explanation, tags: parsedTags.tags },
  };
}

export function validateCustomQuestion(input: CustomQuestionInput): {
  errors: string[];
  question: CustomQuestion | null;
} {
  const errors: string[] = [];
  const domain = resolveDomain(input.domain);
  if (!domain) {
    errors.push(input.domain.trim() ? `Unknown domain "${tidy(input.domain)}".` : 'Choose a domain.');
  }

  const content = validateQuestionContent(input);
  errors.push(...content.errors);
  if (errors.length > 0 || !domain || !content.content) return { errors, question: null };

  return {
    errors: [],
    question: {
      id: input.id?.trim().toLowerCase() ?? '',
      exam: DOMAIN_CATALOG[domain].exam,
      domain,
      prompt: content.content.prompt,
      choices: content.content.choices,
      correct: content.content.correct,
      explanation: content.content.explanation,
      tags: content.content.tags,
    },
  };
}

export function assignCustomId(
  question: CustomQuestion,
  taken: ReadonlySet<string>,
  options?: { keepId?: string; random?: () => number; now?: () => number },
): CustomQuestion {
  const requested = question.id.trim().toLowerCase();
  const keep = options?.keepId?.trim().toLowerCase();
  if (keep && requested === keep && isCustomQuestionId(requested)) {
    return { ...question, id: requested };
  }
  if (isCustomQuestionId(requested) && !taken.has(requested)) {
    return { ...question, id: requested };
  }
  return {
    ...question,
    id: createCustomId(taken, options?.random, options?.now),
  };
}

export function mergeCustomQuestions(
  existing: readonly CustomQuestion[],
  incoming: readonly CustomQuestion[],
  reservedIds: ReadonlySet<string>,
  options?: { random?: () => number; now?: () => number },
): CustomQuestion[] {
  const keys = new Set(existing.map(questionKey));
  const taken = new Set<string>([...reservedIds, ...existing.map((question) => question.id)]);
  const added: CustomQuestion[] = [];
  for (const question of incoming) {
    const key = questionKey(question);
    if (keys.has(key)) continue;
    const assigned = assignCustomId(question, taken, options);
    taken.add(assigned.id);
    keys.add(key);
    added.push(assigned);
  }
  return added;
}

export function questionsForSource(
  builtin: readonly Question[],
  custom: readonly CustomQuestion[],
  source: QuestionSource,
): Question[] {
  if (source === 'builtin') return [...builtin];
  if (source === 'custom') return [...custom];
  return [...builtin, ...custom];
}

export function reviewCountsForQuestions(
  review: Record<string, { reason: 'missed' | 'low-confidence' }>,
  questions: readonly { id: string }[],
): { total: number; missed: number; lowConfidence: number; hidden: number } {
  const ids = new Set(questions.map((question) => question.id));
  let missed = 0;
  let lowConfidence = 0;
  for (const [id, item] of Object.entries(review)) {
    if (!ids.has(id)) continue;
    if (item.reason === 'missed') missed += 1;
    else lowConfidence += 1;
  }
  const total = missed + lowConfidence;
  return {
    total,
    missed,
    lowConfidence,
    hidden: Object.keys(review).length - total,
  };
}
