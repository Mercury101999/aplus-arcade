import { DOMAIN_CATALOG } from '../catalog';
import { resolveDomain, tidy, validateQuestionContent } from '../custom-questions';
import { readQuestionTable } from '../question-exchange';
import type { Question } from '../types';

import type { TopicPack } from './types';

export const PACK_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MAX_TITLE = 80;
const MAX_CATEGORY = 40;
const MAX_DESCRIPTION = 500;
const MAX_PARTY = 80;
const MAX_TOPIC = 40;

const MANIFEST_FIELDS = new Set([
  'title',
  'category',
  'description',
  'company',
  'role',
  'date',
  'topics',
  'example',
]);

interface Manifest {
  title: string;
  category: string;
  description: string;
  company?: string;
  role?: string;
  date: string;
  topics: string[];
  topicsDeclared: boolean;
  example: boolean;
}

export interface PackSourceInput {
  slug: string;
  manifest: unknown;
  csv: string;
  guide: string | null;
}

export function packQuestionId(slug: string, rowNumber: number): string {
  return `pack-${slug}-${String(rowNumber).padStart(2, '0')}`;
}

export function parsePack(source: PackSourceInput): { errors: string[]; pack: TopicPack | null } {
  const errors: string[] = [];
  const slug = source.slug.trim().toLowerCase();
  if (!PACK_SLUG.test(slug)) {
    errors.push(
      `Folder name "${source.slug}" is not a slug. Use lowercase letters, numbers, and hyphens.`,
    );
  }

  const manifest = readManifest(source.manifest, errors);
  const guide = readGuide(source.guide, errors);
  const questions =
    manifest && PACK_SLUG.test(slug) ? readQuestions(slug, manifest, source.csv, errors) : [];
  if (!manifest && !source.csv.trim()) errors.push('questions.csv is empty.');

  if (errors.length > 0 || !manifest || !PACK_SLUG.test(slug)) return { errors, pack: null };

  return {
    errors: [],
    pack: {
      slug,
      title: manifest.title,
      category: manifest.category,
      description: manifest.description,
      company: manifest.company,
      role: manifest.role,
      date: manifest.date,
      topics: manifest.topics,
      example: manifest.example,
      guide,
      questions,
    },
  };
}

function readManifest(value: unknown, errors: string[]): Manifest | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    errors.push('pack.json must be an object.');
    return null;
  }
  const record = value as Record<string, unknown>;
  const local: string[] = [];
  for (const key of Object.keys(record)) {
    if (!MANIFEST_FIELDS.has(key)) local.push(`pack.json has unknown field "${key}".`);
  }

  const title = requiredText(record.title, 'title', MAX_TITLE, local);
  const category = requiredText(record.category, 'category', MAX_CATEGORY, local);
  const description = requiredText(record.description, 'description', MAX_DESCRIPTION, local);
  const company = optionalText(record.company, 'company', MAX_PARTY, local);
  const role = optionalText(record.role, 'role', MAX_PARTY, local);
  const date = requiredText(record.date, 'date', 10, local);
  if (date && !isDate(date)) local.push('date must be YYYY-MM-DD.');

  let topics: string[] = [];
  let topicsDeclared = false;
  if (record.topics !== undefined) {
    topicsDeclared = true;
    topics = readTopics(record.topics, local);
  }

  let example = false;
  if (record.example !== undefined) {
    if (typeof record.example !== 'boolean') local.push('example must be true or false.');
    else example = record.example;
  }

  if (local.length > 0 || !title || !category || !description || !date) {
    errors.push(...local);
    return null;
  }
  errors.push(...local);
  return { title, category, description, company, role, date, topics, topicsDeclared, example };
}

function readTopics(value: unknown, errors: string[]): string[] {
  if (!Array.isArray(value)) {
    errors.push('topics must be an array of strings.');
    return [];
  }
  const topics: string[] = [];
  const seen = new Set<string>();
  for (const topic of value) {
    if (typeof topic !== 'string' || !tidy(topic)) {
      errors.push('Each topic must be a non-empty string.');
      continue;
    }
    const text = tidy(topic);
    if (text.length > MAX_TOPIC) {
      errors.push(`Topic "${text.slice(0, 24)}" must be ${MAX_TOPIC} characters or fewer.`);
      continue;
    }
    const key = text.toLowerCase();
    if (seen.has(key)) {
      errors.push(`Topic "${text}" is listed twice.`);
      continue;
    }
    seen.add(key);
    topics.push(text);
  }
  return topics;
}

function readGuide(guide: string | null, errors: string[]): string | null {
  if (guide == null) return null;
  const text = guide.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').trim();
  if (!text) {
    errors.push('guide.md is empty. Delete the file or add the guide text.');
    return null;
  }
  return `${text}\n`;
}

function readQuestions(slug: string, manifest: Manifest, csv: string, errors: string[]): Question[] {
  const table = readQuestionTable(csv);
  if (table.error) {
    errors.push(table.error);
    return [];
  }

  const questions: Question[] = [];
  const usedIds = new Set<string>();
  const prompts = new Set<string>();

  for (const [index, row] of table.rows.entries()) {
    const rowErrors: string[] = [];
    if (row.correctError) rowErrors.push(row.correctError);
    const content = validateQuestionContent({
      prompt: row.prompt,
      choices: row.choices,
      correct: row.correctError ? [] : row.correct,
      explanation: row.explanation,
      tags: row.tags,
    });
    const contentErrors = row.correctError
      ? content.errors.filter((error) => error !== 'Mark at least one correct answer.')
      : content.errors;
    rowErrors.push(...contentErrors);

    const placement = resolvePlacement(row.domain, manifest, rowErrors);
    const id = resolvePackId(slug, index + 1, row.id, usedIds, rowErrors);
    const promptKey = content.content
      ? `${placement?.key ?? row.domain}\n${content.content.prompt.toLowerCase()}`
      : '';
    if (content.content && prompts.has(promptKey)) rowErrors.push('Duplicate of an earlier row.');

    if (rowErrors.length > 0 || !content.content || !placement || !id) {
      for (const message of rowErrors) errors.push(`${row.label}: ${message}`);
      continue;
    }

    prompts.add(promptKey);
    questions.push({
      id,
      packId: slug,
      packTitle: manifest.title,
      prompt: content.content.prompt,
      choices: content.content.choices,
      correct: content.content.correct,
      explanation: content.content.explanation,
      ...(content.content.tags.length > 0 ? { tags: content.content.tags } : {}),
      ...placement.fields,
    });
  }

  if (questions.length === 0 && errors.length === 0) errors.push('The pack has no questions.');
  return questions;
}

function resolvePlacement(
  domainCell: string,
  manifest: Manifest,
  errors: string[],
): { key: string; fields: Pick<Question, 'exam' | 'domain' | 'topic'> } | null {
  const domain = resolveDomain(domainCell);
  if (domain) {
    return {
      key: domain,
      fields: { exam: DOMAIN_CATALOG[domain].exam, domain },
    };
  }

  const text = tidy(domainCell);
  if (!text) {
    errors.push('Choose a domain.');
    return null;
  }
  if (manifest.topicsDeclared) {
    const match = manifest.topics.find((topic) => topic.toLowerCase() === text.toLowerCase());
    if (!match) {
      const allowed = manifest.topics.length > 0 ? manifest.topics.join(', ') : 'an A+ domain';
      errors.push(`Unknown domain or topic "${text}". Use ${allowed}.`);
      return null;
    }
    return { key: match.toLowerCase(), fields: { topic: match } };
  }
  if (text.length > MAX_TOPIC) {
    errors.push(`Topic must be ${MAX_TOPIC} characters or fewer.`);
    return null;
  }
  return { key: text.toLowerCase(), fields: { topic: text } };
}

function resolvePackId(
  slug: string,
  rowNumber: number,
  raw: string | undefined,
  used: Set<string>,
  errors: string[],
): string | null {
  const auto = packQuestionId(slug, rowNumber);
  const requested = raw?.trim().toLowerCase() ?? '';
  const id = requested || auto;
  if (!new RegExp(`^pack-${slug}-\\d{2,}$`).test(id)) {
    errors.push(`Id must look like ${auto}.`);
    return null;
  }
  if (used.has(id)) {
    errors.push(`Duplicate id ${id}.`);
    return null;
  }
  used.add(id);
  return id;
}

function requiredText(value: unknown, name: string, max: number, errors: string[]): string | null {
  if (typeof value !== 'string' || !tidy(value)) {
    errors.push(`pack.json needs a ${name}.`);
    return null;
  }
  const text = tidy(value);
  if (text.length > max) {
    errors.push(`${name} must be ${max} characters or fewer.`);
    return null;
  }
  return text;
}

function optionalText(value: unknown, name: string, max: number, errors: string[]): string | undefined {
  if (value == null || value === '') return undefined;
  if (typeof value !== 'string') {
    errors.push(`${name} must be a string.`);
    return undefined;
  }
  const text = tidy(value);
  if (!text) return undefined;
  if (text.length > max) {
    errors.push(`${name} must be ${max} characters or fewer.`);
    return undefined;
  }
  return text;
}

function isDate(value: string): boolean {
  const match = DATE.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}
