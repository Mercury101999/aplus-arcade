import { questionBank } from '../bank';
import { isCustomQuestionId } from '../custom-questions';
import type { Question } from '../types';

import { parsePack, type PackSourceInput } from './parse';
import { generatedPackSources } from './registry.generated';
import type { TopicPack } from './types';

export type { TopicPack } from './types';

export type StudySet = { kind: 'aplus' } | { kind: 'custom' } | { kind: 'pack'; slug: string };

export function loadPackSources(
  sources: readonly PackSourceInput[],
  reservedIds: ReadonlySet<string> = new Set(),
): { packs: TopicPack[]; errors: string[] } {
  const packs: TopicPack[] = [];
  const errors: string[] = [];
  const ids = new Set(reservedIds);

  for (const source of sources) {
    const result = parsePack(source);
    if (!result.pack) {
      for (const error of result.errors) errors.push(`${source.slug}: ${error}`);
      continue;
    }
    const collisions: string[] = [];
    for (const question of result.pack.questions) {
      if (ids.has(question.id) || isCustomQuestionId(question.id)) {
        collisions.push(`${source.slug}: ${question.id} collides with another question id.`);
      }
      ids.add(question.id);
    }
    if (collisions.length > 0) {
      errors.push(...collisions);
      continue;
    }
    packs.push(result.pack);
  }

  return { packs, errors };
}

const loaded = loadPackSources(
  generatedPackSources,
  new Set(questionBank.map((question) => question.id)),
);

/** Empty when every pack file loaded. A non-empty list fails CI. */
export const packLoadErrors: readonly string[] = loaded.errors;

/** Installed topic packs, including the marked example pack. */
export const topicPacks: readonly TopicPack[] = loaded.packs;

export function packBySlug(slug: string): TopicPack | undefined {
  return topicPacks.find((pack) => pack.slug === slug);
}

export function questionsForStudySet(
  builtin: readonly Question[],
  custom: readonly Question[],
  packs: readonly TopicPack[],
  set: StudySet,
): Question[] {
  if (set.kind === 'aplus') return [...builtin];
  if (set.kind === 'custom') return [...custom];
  return [...(packs.find((pack) => pack.slug === set.slug)?.questions ?? [])];
}

export function groupPacks(packs: readonly TopicPack[]): { category: string; packs: TopicPack[] }[] {
  const groups = new Map<string, TopicPack[]>();
  for (const pack of packs) {
    const list = groups.get(pack.category) ?? [];
    list.push(pack);
    groups.set(pack.category, list);
  }
  return [...groups.keys()]
    .sort((left, right) => {
      if (left === 'Example') return 1;
      if (right === 'Example') return -1;
      return left.localeCompare(right);
    })
    .map((category) => ({
      category,
      packs: [...(groups.get(category) ?? [])].sort((left, right) => left.title.localeCompare(right.title)),
    }));
}
