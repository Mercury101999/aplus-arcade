import fs from 'fs';
import path from 'path';

import { questionBank } from '@/content/bank';
import { isCustomQuestionId } from '@/content/custom-questions';
import { loadPackSources, questionsForStudySet, topicPacks } from '@/content/packs';
import { parsePack, type PackSourceInput } from '@/content/packs/parse';
import type { Question } from '@/content/types';
import { applyAnswer, emptyProgress } from '@/game/progress';
import { pickQuestions } from '@/game/quiz';

const root = path.resolve(__dirname, '..');

function readFolder(dir: string): PackSourceInput {
  const guidePath = path.join(dir, 'guide.md');
  return {
    slug: path.basename(dir),
    manifest: JSON.parse(fs.readFileSync(path.join(dir, 'pack.json'), 'utf8')) as unknown,
    csv: fs.readFileSync(path.join(dir, 'questions.csv'), 'utf8'),
    guide: fs.existsSync(guidePath) ? fs.readFileSync(guidePath, 'utf8') : null,
  };
}

const sampleCsv = [
  'domain,prompt,choiceA,choiceB,choiceC,choiceD,correct,explanation,tags',
  'Fiber,Which sample answer stands in for a fiber topic?,Glass,Copper,Air,Water,A,Glass is the sample answer for this placeholder row.,optics',
  'networking,Which sample answer stands in for an A+ domain row?,Ping,Traceroute,Dig,Nslookup,C,This placeholder uses the Networking domain so it can count toward that A+ tally.,tools',
].join('\n');

describe('topic packs', () => {
  it('loads every pack folder or fails with the pack errors', () => {
    const packsDir = path.join(root, 'packs');
    const folders = fs
      .readdirSync(packsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry: { name: string }) => readFolder(path.join(packsDir, entry.name)));
    const loaded = loadPackSources(
      folders,
      new Set(questionBank.map((question) => question.id)),
    );
    if (loaded.errors.length > 0) {
      throw new Error(`Topic pack validation failed:\n${loaded.errors.map((error) => `- ${error}`).join('\n')}`);
    }
    expect(loaded.packs.length).toBe(folders.length);
  });

  it('keeps the generated registry in step with packs/', () => {
    const fromDisk = parsePack(readFolder(path.join(root, 'packs/example')));
    const fromRegistry = topicPacks.find((pack) => pack.slug === 'example');
    expect(fromDisk.errors).toEqual([]);
    expect(fromRegistry).toBeTruthy();
    expect(fromRegistry?.questions.map((question) => question.id)).toEqual(
      fromDisk.pack?.questions.map((question) => question.id),
    );
    expect(fromRegistry?.questions.map((question) => question.prompt)).toEqual(
      fromDisk.pack?.questions.map((question) => question.prompt),
    );
    expect(fromRegistry?.guide).toContain('Example pack');
  });

  it('gives the example pack stable prefixed ids, an A+ domain, and a free-form topic', () => {
    const pack = topicPacks.find((item) => item.slug === 'example');
    if (!pack) throw new Error('example pack missing from the registry');
    expect(pack.example).toBe(true);
    expect(pack.category).toBe('Example');
    expect(pack.questions.map((question) => question.id)).toEqual([
      'pack-example-01',
      'pack-example-02',
      'pack-example-03',
    ]);
    expect(pack.questions[0]).toMatchObject({ topic: 'Sample', correct: [0] });
    expect(pack.questions[0]?.domain).toBeUndefined();
    expect(pack.questions[1]).toMatchObject({ topic: 'Sample', correct: [2] });
    expect(pack.questions[1]?.domain).toBeUndefined();
    expect(pack.questions[2]?.correct).toEqual([0, 3]);

    const ids = new Set(questionBank.map((question) => question.id));
    for (const installed of topicPacks) {
      for (const question of installed.questions) {
        expect(question.id.startsWith(`pack-${installed.slug}-`)).toBe(true);
        expect(ids.has(question.id)).toBe(false);
        expect(isCustomQuestionId(question.id)).toBe(false);
        ids.add(question.id);
      }
    }
  });

  it('rejects an invalid pack file with a message CI can print', () => {
    const result = parsePack(readFolder(path.join(root, '__fixtures__/packs/invalid')));
    expect(result.pack).toBeNull();
    const message = result.errors.join('\n');
    expect(message).toMatch(/Choice C is empty/);
    const loaded = loadPackSources([readFolder(path.join(root, '__fixtures__/packs/invalid'))]);
    expect(loaded.packs).toEqual([]);
    expect(loaded.errors.join('\n')).toMatch(/^invalid: Row 2: Choice C is empty/);
  });

  it('rejects a broken manifest, a bad id, a duplicate id, and an unknown topic', () => {
    const broken = parsePack({
      slug: 'solar',
      manifest: { title: 'Solar' },
      csv: sampleCsv,
      guide: null,
    });
    expect(broken.pack).toBeNull();
    expect(broken.errors.join('\n')).toMatch(/pack.json needs a category/);

    const badId = parsePack({
      slug: 'solar',
      manifest: {
        title: 'Solar',
        category: 'Technology',
        description: 'A placeholder pack.',
        date: '2026-12-01',
        topics: ['Fiber'],
      },
      csv: [
        'domain,prompt,choiceA,choiceB,choiceC,choiceD,correct,explanation,id',
        'Fiber,Which sample answer stands in for a fiber topic?,Glass,Copper,Air,Water,A,Glass is the sample answer for this placeholder row.,net-01',
      ].join('\n'),
      guide: null,
    });
    expect(badId.pack).toBeNull();
    expect(badId.errors.join('\n')).toMatch(/Id must look like pack-solar-01/);

    const duplicate = parsePack({
      slug: 'solar',
      manifest: {
        title: 'Solar',
        category: 'Technology',
        description: 'A placeholder pack.',
        date: '2026-12-01',
        topics: ['Fiber'],
      },
      csv: [
        'domain,prompt,choiceA,choiceB,choiceC,choiceD,correct,explanation,id',
        'Fiber,First placeholder row for the duplicate id check?,Glass,Copper,Air,Water,A,Glass is the sample answer.,pack-solar-01',
        'Fiber,Second placeholder row for the duplicate id check?,Glass,Copper,Air,Water,C,Glass is still the sample answer.,pack-solar-01',
      ].join('\n'),
      guide: null,
    });
    expect(duplicate.errors.join('\n')).toMatch(/Duplicate id pack-solar-01/);

    const unknown = parsePack({
      slug: 'solar',
      manifest: {
        title: 'Solar',
        category: 'Technology',
        description: 'A placeholder pack.',
        date: '2026-12-01',
        topics: ['Solar'],
      },
      csv: sampleCsv,
      guide: null,
    });
    expect(unknown.errors.join('\n')).toMatch(/Unknown domain or topic "Fiber"/);
  });

  it('assigns row ids and accepts a free-form topic when topics are not declared', () => {
    const result = parsePack({
      slug: 'motors',
      manifest: {
        title: 'Motors',
        category: 'Technology',
        description: 'A placeholder pack.',
        date: '2026-12-01',
      },
      csv: sampleCsv,
      guide: null,
    });
    expect(result.errors).toEqual([]);
    expect(result.pack?.questions.map((question) => question.id)).toEqual(['pack-motors-01', 'pack-motors-02']);
    expect(result.pack?.questions[0]?.topic).toBe('Fiber');
    expect(result.pack?.questions[0]?.domain).toBeUndefined();
    expect(result.pack?.questions[1]?.domain).toBe('networking');
  });

  it('keeps free-form topics out of A+ domain stats and still scores the pack', () => {
    const result = parsePack({
      slug: 'motors',
      manifest: {
        title: 'Motors',
        category: 'Technology',
        description: 'A placeholder pack.',
        date: '2026-12-01',
        topics: ['Fiber'],
      },
      csv: sampleCsv,
      guide: null,
    });
    const topic = result.pack?.questions[0];
    const exam = result.pack?.questions[1];
    if (!topic || !exam || !result.pack) throw new Error('expected two pack questions');

    const missed = applyAnswer(emptyProgress(), topic, { selected: [1], confidence: 'sure' }, new Date('2026-12-01T12:00:00'));
    expect(missed.correct).toBe(false);
    expect(missed.state.xp).toBe(5);
    expect(missed.state.totals).toEqual({ answered: 1, correct: 0 });
    expect(missed.state.byDomain.networking).toEqual({ answered: 0, correct: 0 });
    expect(missed.state.byExam['220-1101']).toEqual({ answered: 0, correct: 0 });
    expect(missed.state.byPack.motors).toEqual({ answered: 1, correct: 0 });
    expect(missed.state.review[topic.id]?.reason).toBe('missed');

    const scored = applyAnswer(
      missed.state,
      exam,
      { selected: [...exam.correct], confidence: 'somewhat' },
      new Date('2026-12-01T12:00:00'),
    );
    expect(scored.correct).toBe(true);
    expect(scored.state.byDomain.networking).toEqual({ answered: 1, correct: 1 });
    expect(scored.state.byPack.motors).toEqual({ answered: 2, correct: 1 });
    expect(scored.state.xp).toBe(20);

    const pool = questionsForStudySet(questionBank, [], [result.pack], { kind: 'pack', slug: 'motors' });
    const retry = pickQuestions(pool, { mode: 'retry', exam: 'all', domain: 'all', count: 10 }, [topic.id]);
    expect(retry.map((question) => question.id)).toEqual([topic.id]);
    const networking = pickQuestions(
      [...questionBank, topic as Question],
      { mode: 'standard', exam: '220-1101', domain: 'networking', count: 10 },
      [],
      () => 0,
    );
    expect(networking.some((question) => question.id === topic.id)).toBe(false);
  });
});
