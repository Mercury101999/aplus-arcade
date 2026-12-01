import {
  assignCustomId,
  isCustomQuestionId,
  questionKey,
  splitTags,
  validateCustomQuestion,
  type CustomQuestion,
} from './custom-questions';

export const CSV_COLUMNS = [
  'domain',
  'prompt',
  'choiceA',
  'choiceB',
  'choiceC',
  'choiceD',
  'correct',
  'explanation',
  'tags',
] as const;

const CORRECT_HELP = 'Correct must use letters A through D, such as B or A;C.';

export interface ImportIssue {
  label: string;
  messages: string[];
  kind: 'error' | 'duplicate';
}

export interface ImportPreview {
  format: 'csv' | 'json' | 'unknown';
  accepted: CustomQuestion[];
  issues: ImportIssue[];
  invalidCount: number;
  duplicateCount: number;
}

export interface ImportOptions {
  existing?: readonly CustomQuestion[];
  reservedIds?: ReadonlySet<string>;
  random?: () => number;
  now?: () => number;
}

export function previewImport(text: string, options: ImportOptions = {}): ImportPreview {
  const trimmed = text.replace(/^\uFEFF/, '').trim();
  if (!trimmed) {
    return emptyPreview('unknown', [
      { label: 'File', messages: ['Paste CSV or JSON first.'], kind: 'error' },
    ]);
  }
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) return previewJson(trimmed, options);
  return previewCsv(trimmed, options);
}

export function customQuestionsToCsv(questions: readonly CustomQuestion[], includeId = true): string {
  const header = includeId ? [...CSV_COLUMNS, 'id'] : [...CSV_COLUMNS];
  const lines = [header.join(',')];
  for (const question of questions) {
    const cells = [
      question.domain,
      question.prompt,
      question.choices[0] ?? '',
      question.choices[1] ?? '',
      question.choices[2] ?? '',
      question.choices[3] ?? '',
      indexesToLetters(question.correct),
      question.explanation,
      question.tags.join(';'),
    ];
    if (includeId) cells.push(question.id);
    lines.push(cells.map(csvField).join(','));
  }
  return `${lines.join('\n')}\n`;
}

export function customQuestionsToJson(questions: readonly CustomQuestion[]): string {
  return `${JSON.stringify(
    {
      version: 1,
      questions: questions.map((question) => ({
        id: question.id,
        domain: question.domain,
        prompt: question.prompt,
        choices: question.choices,
        correct: indexesToLetters(question.correct),
        explanation: question.explanation,
        tags: question.tags,
      })),
    },
    null,
    2,
  )}\n`;
}

export function indexesToLetters(indexes: readonly number[]): string {
  return [...indexes]
    .sort((left, right) => left - right)
    .map((index) => String.fromCharCode(65 + index))
    .join(';');
}

export function parseCsvTable(text: string): { rows: string[][]; error?: string } {
  const input = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    if (inQuotes) {
      if (char === '"') {
        if (input[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char ?? '';
      }
      continue;
    }
    if (char === '"') {
      inQuotes = true;
      continue;
    }
    if (char === ',') {
      row.push(field);
      field = '';
      continue;
    }
    if (char === '\n' || char === '\r') {
      if (char === '\r' && input[index + 1] === '\n') index += 1;
      row.push(field);
      field = '';
      if (row.some((cell) => cell.trim() !== '')) rows.push(row);
      row = [];
      continue;
    }
    field += char ?? '';
  }

  if (inQuotes) return { rows: [], error: 'A quoted field is missing its closing quote.' };
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((cell) => cell.trim() !== '')) rows.push(row);
  }
  return { rows };
}

export interface QuestionTableRow {
  label: string;
  domain: string;
  prompt: string;
  choices: string[];
  correct: number[];
  correctError?: string;
  explanation: string;
  tags: string[];
  id?: string;
}

const HEADER_HELP =
  'The first row should be the header: domain, prompt, choiceA, choiceB, choiceC, choiceD, correct, explanation, tags.';

/** Parse a custom-question CSV into rows. Pack loading uses this same reader. */
export function readQuestionTable(text: string): { rows: QuestionTableRow[]; error?: string } {
  const table = parseCsvTable(text);
  if (table.error) return { rows: [], error: table.error };
  const [header, ...data] = table.rows;
  if (!header) return { rows: [], error: HEADER_HELP };
  const mapped = mapHeader(header);
  if ('error' in mapped) return { rows: [], error: mapped.error };
  if (data.length === 0) return { rows: [], error: 'No data rows.' };
  const rows = data.map((cells, index) => rowFromCells(cells, mapped.columns, `Row ${index + 2}`));
  return { rows };
}

function previewCsv(text: string, options: ImportOptions): ImportPreview {
  const table = readQuestionTable(text);
  if (table.error) return emptyPreview('csv', [{ label: 'File', messages: [table.error], kind: 'error' }]);
  return finishPreview('csv', table.rows, options);
}

function rowFromCells(cells: string[], columns: Record<string, number>, label: string): QuestionTableRow {
  const cell = (name: string) => {
    const column = columns[name];
    return column === undefined ? '' : (cells[column] ?? '');
  };
  const correct = readCorrect(cell('correct'), 4);
  return {
    label,
    domain: cell('domain'),
    prompt: cell('prompt'),
    choices: [cell('choiceA'), cell('choiceB'), cell('choiceC'), cell('choiceD')],
    correct: 'indexes' in correct ? correct.indexes : [],
    correctError: 'error' in correct ? correct.error : undefined,
    explanation: cell('explanation'),
    tags: splitTags(cell('tags')),
    id: cell('id') || undefined,
  };
}

function previewJson(text: string, options: ImportOptions): ImportPreview {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch {
    return emptyPreview('json', [
      {
        label: 'File',
        messages: ['This JSON could not be read. Use an array of questions, or an object with a questions array.'],
        kind: 'error',
      },
    ]);
  }
  const items = jsonItems(parsed);
  if (!items) {
    return emptyPreview('json', [
      {
        label: 'File',
        messages: ['Use an array of questions, or an object with a questions array.'],
        kind: 'error',
      },
    ]);
  }
  if (items.length === 0) {
    return emptyPreview('json', [{ label: 'File', messages: ['No questions in this file.'], kind: 'error' }]);
  }
  const rows = items.map((item, index) => jsonRow(item, index));
  return finishPreview('json', rows, options);
}

function jsonItems(value: unknown): unknown[] | null {
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  if (Array.isArray(record.questions)) return record.questions;
  if (typeof record.prompt === 'string') return [value];
  return null;
}

function jsonRow(value: unknown, index: number): QuestionTableRow {
  const label = `Item ${index + 1}`;
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {
      label,
      domain: '',
      prompt: '',
      choices: [],
      correct: [],
      correctError: 'Each item needs to be an object.',
      explanation: '',
      tags: [],
    };
  }
  const record = value as Record<string, unknown>;
  const choices = readChoices(record);
  const correct = readCorrect(record.correct, choices.length || 4);
  const tags = Array.isArray(record.tags)
    ? record.tags.filter((tag): tag is string => typeof tag === 'string')
    : splitTags(typeof record.tags === 'string' ? record.tags : '');
  return {
    label,
    domain: typeof record.domain === 'string' ? record.domain : '',
    prompt: typeof record.prompt === 'string' ? record.prompt : '',
    choices,
    correct: 'indexes' in correct ? correct.indexes : [],
    correctError: 'error' in correct ? correct.error : undefined,
    explanation: typeof record.explanation === 'string' ? record.explanation : '',
    tags,
    id: typeof record.id === 'string' ? record.id : undefined,
  };
}

function readChoices(record: Record<string, unknown>): string[] {
  if (Array.isArray(record.choices)) {
    return record.choices.filter((choice): choice is string => typeof choice === 'string');
  }
  const letters = ['choiceA', 'choiceB', 'choiceC', 'choiceD'] as const;
  if (letters.some((key) => typeof record[key] === 'string')) {
    return letters.map((key) => (typeof record[key] === 'string' ? record[key] : ''));
  }
  return [];
}

function finishPreview(format: 'csv' | 'json', rows: QuestionTableRow[], options: ImportOptions): ImportPreview {
  const existing = options.existing ?? [];
  const keys = new Set(existing.map(questionKey));
  const taken = new Set<string>([
    ...(options.reservedIds ?? []),
    ...existing.map((question) => question.id),
  ]);
  const accepted: CustomQuestion[] = [];
  const issues: ImportIssue[] = [];
  let invalidCount = 0;
  let duplicateCount = 0;

  for (const row of rows) {
    if (row.correctError) {
      invalidCount += 1;
      const validated = validateCustomQuestion(row);
      const messages = [...validated.errors.filter((error) => error !== 'Mark at least one correct answer.'), row.correctError];
      issues.push({ label: row.label, messages: messages.length > 0 ? messages : [row.correctError], kind: 'error' });
      continue;
    }
    const validated = validateCustomQuestion(row);
    if (!validated.question) {
      invalidCount += 1;
      issues.push({ label: row.label, messages: validated.errors, kind: 'error' });
      continue;
    }
    const key = questionKey(validated.question);
    if (keys.has(key)) {
      duplicateCount += 1;
      const inLibrary = existing.some((question) => questionKey(question) === key);
      issues.push({
        label: row.label,
        messages: [
          inLibrary
            ? 'Already in My questions, so this row was skipped.'
            : 'Duplicate of an earlier row, so this row was skipped.',
        ],
        kind: 'duplicate',
      });
      continue;
    }
    const question = assignCustomId(
      { ...validated.question, id: row.id?.trim().toLowerCase() ?? '' },
      taken,
      { random: options.random, now: options.now },
    );
    if (!isCustomQuestionId(question.id)) {
      invalidCount += 1;
      issues.push({ label: row.label, messages: ['Could not assign a custom id.'], kind: 'error' });
      continue;
    }
    taken.add(question.id);
    keys.add(key);
    accepted.push(question);
  }

  return { format, accepted, issues, invalidCount, duplicateCount };
}

function mapHeader(header: string[]): { columns: Record<string, number> } | { error: string } {
  const aliases: Record<string, string> = {
    domain: 'domain',
    topic: 'domain',
    prompt: 'prompt',
    question: 'prompt',
    choicea: 'choiceA',
    choiceb: 'choiceB',
    choicec: 'choiceC',
    choiced: 'choiceD',
    correct: 'correct',
    answer: 'correct',
    answers: 'correct',
    explanation: 'explanation',
    explain: 'explanation',
    rationale: 'explanation',
    tags: 'tags',
    tag: 'tags',
    id: 'id',
  };
  const columns: Record<string, number> = {};
  for (let index = 0; index < header.length; index += 1) {
    const key = header[index]?.trim().toLowerCase().replace(/[\s_-]+/g, '') ?? '';
    if (!key) continue;
    const name = aliases[key];
    if (!name) continue;
    if (columns[name] !== undefined) return { error: `The header lists ${name} twice.` };
    columns[name] = index;
  }
  const missing = CSV_COLUMNS.filter((column) => column !== 'tags' && columns[column] === undefined);
  if (missing.length > 0) {
    return {
      error: `Missing column ${missing[0]}. The header row needs domain, prompt, choiceA, choiceB, choiceC, choiceD, correct, explanation, and optional tags.`,
    };
  }
  if (!header.some((cell) => cell.trim().toLowerCase().includes('prompt'))) {
    return { error: HEADER_HELP };
  }
  return { columns };
}

export function readCorrect(
  value: unknown,
  choiceCount: number,
): { indexes: number[] } | { error: string } {
  if (typeof value === 'number') return readIndexes([value], choiceCount);
  if (typeof value === 'string') return parseCorrectLetters(value, choiceCount);
  if (Array.isArray(value)) {
    if (value.length === 0) return { error: 'Mark at least one correct answer.' };
    if (value.every((item) => typeof item === 'number')) return readIndexes(value, choiceCount);
    if (value.every((item) => typeof item === 'string')) {
      return parseCorrectLetters(value.join(';'), choiceCount);
    }
  }
  if (value == null || value === '') return { error: 'Mark at least one correct answer.' };
  return { error: CORRECT_HELP };
}

function readIndexes(values: readonly number[], choiceCount: number): { indexes: number[] } | { error: string } {
  const indexes: number[] = [];
  for (const value of values) {
    if (!Number.isInteger(value) || value < 0 || value >= choiceCount) return { error: CORRECT_HELP };
    if (!indexes.includes(value)) indexes.push(value);
  }
  if (indexes.length === 0) return { error: 'Mark at least one correct answer.' };
  return { indexes };
}

export function parseCorrectLetters(
  value: string,
  choiceCount: number,
): { indexes: number[] } | { error: string } {
  const trimmed = value.trim();
  if (!trimmed) return { error: 'Mark at least one correct answer.' };
  const pieces = trimmed.split(/[;,|/]+|\s+/).filter(Boolean);
  const indexes: number[] = [];
  for (const piece of pieces) {
    const token = piece.trim().toUpperCase();
    const letters = /^[A-D]$/.test(token) ? [token] : /^[A-D]{2,4}$/.test(token) ? [...token] : null;
    if (!letters) return { error: CORRECT_HELP };
    for (const letter of letters) {
      const index = letter.charCodeAt(0) - 65;
      if (index >= choiceCount) return { error: CORRECT_HELP };
      if (!indexes.includes(index)) indexes.push(index);
    }
  }
  return { indexes };
}

function csvField(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replaceAll('"', '""')}"`;
  return value;
}

function emptyPreview(format: ImportPreview['format'], issues: ImportIssue[]): ImportPreview {
  return { format, accepted: [], issues, invalidCount: issues.length, duplicateCount: 0 };
}

