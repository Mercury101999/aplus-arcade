declare function require(id: string): {
  readFileSync?: (file: string, encoding: string) => string;
  join?: (...parts: string[]) => string;
};

declare const process: { cwd(): string };

import { questionBank } from '@/content/bank';
import type { CustomQuestion } from '@/content/custom-questions';
import {
  customQuestionsToCsv,
  customQuestionsToJson,
  previewImport,
} from '@/content/question-exchange';
import { CSV_TEMPLATE, JSON_TEMPLATE, TEMPLATE_QUESTIONS } from '@/content/question-template';

const reserved = new Set(questionBank.map((question) => question.id));
const clock = { random: () => 0.5, now: () => 1_700_000_000_000 };

function saved(prompt: string, domain: CustomQuestion['domain'] = 'networking'): CustomQuestion {
  return {
    id: 'custom-already-1',
    exam: '220-1101',
    domain,
    prompt,
    choices: ['A', 'B', 'C', 'D'],
    correct: [0],
    explanation: 'Already stored.',
    tags: [],
  };
}

describe('question import and export', () => {
  it('parses the CSV and JSON templates into the same two examples', () => {
    const csv = previewImport(CSV_TEMPLATE, { reservedIds: reserved, ...clock });
    const json = previewImport(JSON_TEMPLATE, { reservedIds: reserved, ...clock });
    expect(csv.issues).toEqual([]);
    expect(json.issues).toEqual([]);
    expect(csv.accepted).toHaveLength(2);
    expect(json.accepted).toHaveLength(2);
    for (const [index, question] of TEMPLATE_QUESTIONS.entries()) {
      expect(csv.accepted[index]).toMatchObject({
        domain: question.domain,
        prompt: question.prompt,
        choices: question.choices,
        correct: question.correct,
        explanation: question.explanation,
        tags: question.tags,
        exam: question.exam,
      });
      expect(json.accepted[index]).toMatchObject({
        domain: question.domain,
        prompt: question.prompt,
        correct: question.correct,
        tags: question.tags,
      });
      expect(csv.accepted[index]?.id.startsWith('custom-')).toBe(true);
      expect(json.accepted[index]?.id.startsWith('custom-')).toBe(true);
    }
    expect(csv.accepted[0]?.id).not.toBe(csv.accepted[1]?.id);

    const fs = require('fs');
    const path = require('path');
    if (!fs.readFileSync || !path.join) throw new Error('missing node fs');
    const docs = path.join(process.cwd(), 'docs');
    expect(fs.readFileSync(path.join(docs, 'custom-questions-template.csv'), 'utf8')).toBe(CSV_TEMPLATE);
    expect(fs.readFileSync(path.join(docs, 'custom-questions-template.json'), 'utf8')).toBe(JSON_TEMPLATE);
  });

  it('skips invalid rows, reports them, and keeps the valid neighbor', () => {
    const text = [
      'domain,prompt,choiceA,choiceB,choiceC,choiceD,correct,explanation,tags',
      'security,"Which control stops a passerby from using an unlocked desk?","Lock the workstation","Mail the password","Disable the firewall","Share the admin token",A,"Locking the workstation keeps a passerby out of the signed-in session.",physical',
      'security,"Broken row","","Only one","Still short","Nope",,"",',
      'not-a-domain,"Where does this go?","A","B","C","D",B,"It does not go anywhere.",',
    ].join('\n');
    const preview = previewImport(text, { reservedIds: reserved, ...clock });
    expect(preview.accepted).toHaveLength(1);
    expect(preview.accepted[0]).toMatchObject({ domain: 'security', correct: [0], tags: ['physical'] });
    expect(preview.invalidCount).toBe(2);
    expect(preview.issues.map((issue) => issue.label)).toEqual(['Row 3', 'Row 4']);
    expect(preview.issues[0]?.messages.join(' ')).toMatch(/Choice A is empty/);
    expect(preview.issues[0]?.messages.join(' ')).toMatch(/Mark at least one correct answer/);
    expect(preview.issues[1]?.messages.join(' ')).toMatch(/Unknown domain/);
  });

  it('de-duplicates and refuses ids that could collide with the built-in bank', () => {
    const existing = saved('Which port is HTTPS?');
    const text = [
      'domain,prompt,choiceA,choiceB,choiceC,choiceD,correct,explanation,tags,id',
      'networking,"Which port is HTTPS?","443","80","22","23",A,"HTTPS is 443.",ports,net-01',
      'hardware,"Which module fits a laptop?","DIMM","SODIMM","SIMM","CMOS",B,"Laptops use SODIMM.",memory,net-01',
      'hardware,"Which module fits a laptop?","DIMM","SODIMM","SIMM","CMOS",B,"Laptops use SODIMM.",memory,custom-keep-1',
    ].join('\n');
    const preview = previewImport(text, { existing: [existing], reservedIds: reserved, ...clock });
    expect(preview.duplicateCount).toBe(2);
    expect(preview.accepted).toHaveLength(1);
    expect(preview.accepted[0]?.prompt).toMatch(/module fits a laptop/);
    expect(preview.accepted[0]?.id.startsWith('custom-')).toBe(true);
    expect(preview.accepted[0]?.id).not.toBe('net-01');
    expect(reserved.has(preview.accepted[0]?.id ?? '')).toBe(false);
    expect(preview.issues.map((issue) => issue.kind)).toEqual(['duplicate', 'duplicate']);
  });

  it('keeps a free custom id and accepts JSON indexes or letters', () => {
    const json = JSON.stringify({
      questions: [
        {
          id: 'custom-keep-1',
          domain: 'Networking',
          prompt: 'Which cable is paired copper for a desk run?',
          choices: ['HDMI', 'Cat 6', 'SATA', 'Molex'],
          correct: 'B',
          explanation: 'Cat 6 is the twisted-pair cable used for that run.',
          tags: 'copper; desk',
        },
        {
          id: 'net-04',
          domain: 'security',
          prompt: 'Which two controls belong on a shared workstation? Select both.',
          choiceA: 'Lock the session',
          choiceB: 'Tape the password to the display',
          choiceC: 'Use a privacy screen',
          choiceD: 'Turn off the firewall',
          correct: [0, 2],
          explanation: 'Lock the session and use a privacy screen. The other two weaken the desk.',
        },
      ],
    });
    const preview = previewImport(json, { reservedIds: reserved, ...clock });
    expect(preview.invalidCount).toBe(0);
    expect(preview.accepted[0]?.id).toBe('custom-keep-1');
    expect(preview.accepted[0]?.correct).toEqual([1]);
    expect(preview.accepted[0]?.tags).toEqual(['copper', 'desk']);
    expect(preview.accepted[0]?.exam).toBe('220-1101');
    expect(preview.accepted[1]?.id.startsWith('custom-')).toBe(true);
    expect(preview.accepted[1]?.id).not.toBe('net-04');
    expect(preview.accepted[1]?.correct).toEqual([0, 2]);
    expect(preview.accepted[1]?.exam).toBe('220-1102');
  });

  it('round-trips CSV and JSON without changing the question', () => {
    const question = TEMPLATE_QUESTIONS[1];
    if (!question) throw new Error('missing template question');
    const csv = previewImport(customQuestionsToCsv([question]), { reservedIds: reserved, ...clock });
    const json = previewImport(customQuestionsToJson([question]), { reservedIds: reserved, ...clock });
    expect(csv.accepted[0]).toMatchObject({
      id: question.id,
      prompt: question.prompt,
      correct: question.correct,
      choices: [...question.choices],
      tags: question.tags,
    });
    expect(json.accepted[0]?.id).toBe(question.id);
    expect(json.accepted[0]?.correct).toEqual(question.correct);
  });

  it('rejects a broken file before it touches any saved question', () => {
    expect(previewImport('{', { existing: [saved('Keep me')] }).accepted).toEqual([]);
    expect(previewImport('{', { existing: [saved('Keep me')] }).issues[0]?.messages[0]).toMatch(/could not be read/);
    expect(previewImport('prompt,domain\nHi,networking', { reservedIds: reserved }).issues[0]?.label).toBe('File');
    expect(previewImport('domain,prompt,choiceA,choiceB,choiceC,choiceD,correct,explanation\n"unterminated', {}).issues[0]?.messages[0]).toMatch(
      /closing quote/,
    );
  });
});
