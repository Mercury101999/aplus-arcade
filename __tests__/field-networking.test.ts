import { questionBank } from '@/content/bank';
import { validateBank } from '@/content/validate';
import { applyAnswer, emptyProgress, sanitizeProgress } from '@/game/progress';
import { pickQuestions } from '@/game/quiz';

const FIELD_IDS = [
  'net-17',
  'net-18',
  'net-19',
  'net-20',
  'net-21',
  'tr-17',
  'tr-18',
  'tr-19',
  'tr-20',
  'tr-21',
  'tr-22',
  'tr-23',
] as const;

const NETWORKING_IDS = ['net-17', 'net-18', 'net-19', 'net-20', 'net-21'] as const;
const TROUBLESHOOTING_IDS = ['tr-17', 'tr-18', 'tr-19', 'tr-20', 'tr-21', 'tr-22', 'tr-23'] as const;

function question(id: string) {
  const found = questionBank.find((item) => item.id === id);
  if (!found) throw new Error(`missing ${id}`);
  return found;
}

function correctText(id: string): string[] {
  const item = question(id);
  return item.correct.map((index) => item.choices[index] ?? '');
}

describe('field networking lesson', () => {
  it('adds twelve valid Core 1 questions on networking and network troubleshooting', () => {
    expect(validateBank(questionBank)).toEqual([]);
    const field = FIELD_IDS.map((id) => question(id));
    expect(new Set(field.map((item) => item.id)).size).toBe(field.length);
    expect(field).toHaveLength(12);

    for (const item of field) {
      expect(item.exam).toBe('220-1101');
      expect(item.correct.length).toBeGreaterThan(0);
      expect(item.correct.length).toBeLessThan(item.choices.length);
      expect(item.explanation.trim().length).toBeGreaterThan(0);
      for (const index of item.correct) {
        expect(item.choices[index]?.trim().length).toBeGreaterThan(0);
      }
    }

    for (const id of NETWORKING_IDS) {
      expect(question(id).domain).toBe('networking');
    }
    for (const id of TROUBLESHOOTING_IDS) {
      expect(question(id).domain).toBe('hardware-network-troubleshooting');
    }
  });

  it('pins the lesson facts to the correct choices', () => {
    expect(correctText('net-17').join(' ')).toMatch(/ipconfig \/all/);
    expect(correctText('net-17').join(' ')).toMatch(/default gateway/);
    expect(correctText('net-17').join(' ')).toMatch(/DNS servers/);
    expect(correctText('net-18').join(' ')).toMatch(/APIPA/);
    expect(correctText('net-18').join(' ')).toMatch(/DHCP failed/);
    expect(correctText('net-19').join(' ')).toMatch(/longer range and better wall penetration/);
    expect(correctText('net-19').join(' ')).toMatch(/IoT devices and cameras/);
    expect(correctText('net-19').join(' ')).toMatch(/5 GHz is faster with a shorter range/);
    expect(correctText('net-20').join(' ')).toMatch(/2\.4 GHz/);
    expect(correctText('net-21')).toEqual([
      'The IPv4 address starts with 169.254',
      'No default gateway is listed',
      'The DNS server list is empty',
    ]);
    expect(correctText('tr-17')).toEqual([
      'Link and activity lights, and whether the cable is fully seated',
      'The PoE budget, or whether an injector is actually feeding the device',
      'The switch port lights for that drop',
    ]);
    expect(correctText('tr-18')).toEqual([
      '127.0.0.1, your own IP, the default gateway, 8.8.8.8, google.com',
    ]);
    expect(correctText('tr-19').join(' ')).toMatch(/^8\.8\.8\.8/);
    expect(correctText('tr-20').join(' ')).toMatch(/nslookup google.com/);
    expect(correctText('tr-20').join(' ')).toMatch(/ipconfig \/flushdns/);
    expect(correctText('tr-21').join(' ')).toMatch(/symptom/);
    expect(correctText('tr-21').join(' ')).toMatch(/root cause/);
    expect(correctText('tr-21').join(' ')).toMatch(/how you verified the fix/);
    expect(correctText('tr-22').join(' ')).toMatch(/weak at the door/);
    expect(correctText('tr-22').join(' ')).toMatch(/combined 2\.4\/5 GHz SSID/);
    expect(correctText('tr-23').join(' ')).toMatch(/2\.4-only SSID/);
    expect(correctText('tr-23').join(' ')).toMatch(/extender or mesh node/);
    expect(correctText('tr-23').join(' ')).toMatch(/re-pair and confirm the camera stays online/);
  });

  it('sends a new miss to the retry queue and domain stats without dropping saved progress', () => {
    const doorbell = question('tr-23');
    const saved = emptyProgress();
    saved.review = { 'net-01': { reason: 'missed', updatedAt: '2026-11-18' } };
    saved.xp = 40;
    saved.byDomain.networking = { answered: 4, correct: 3 };

    const wrongIndex = doorbell.choices.findIndex((_, index) => !doorbell.correct.includes(index));
    const missed = applyAnswer(
      saved,
      doorbell,
      { selected: [wrongIndex], confidence: 'sure' },
      new Date('2026-12-01T15:00:00'),
    );

    expect(missed.correct).toBe(false);
    expect(missed.state.xp).toBe(45);
    expect(missed.state.review['net-01']?.reason).toBe('missed');
    expect(missed.state.review['tr-23']?.reason).toBe('missed');
    expect(missed.state.byDomain.networking).toEqual({ answered: 4, correct: 3 });
    expect(missed.state.byDomain['hardware-network-troubleshooting']).toEqual({
      answered: 1,
      correct: 0,
    });
    expect(missed.state.byExam['220-1101']).toEqual({ answered: 1, correct: 0 });
    expect(saved.review['tr-23']).toBeUndefined();

    const round = pickQuestions(
      questionBank,
      { mode: 'retry', exam: '220-1102', domain: 'security', count: 10 },
      Object.keys(missed.state.review),
    );
    expect(round.map((item) => item.id).sort()).toEqual(['net-01', 'tr-23']);

    const cleared = applyAnswer(
      missed.state,
      doorbell,
      { selected: [...doorbell.correct], confidence: 'somewhat' },
      new Date('2026-12-01T15:00:00'),
    );
    expect(cleared.correct).toBe(true);
    expect(cleared.reviewChange).toBe('cleared');
    expect(cleared.state.review['tr-23']).toBeUndefined();
    expect(cleared.state.review['net-01']?.reason).toBe('missed');
    expect(cleared.state.byDomain['hardware-network-troubleshooting']).toEqual({
      answered: 2,
      correct: 1,
    });

    const legacy = sanitizeProgress({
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
        'hardware-network-troubleshooting': { answered: 3, correct: 2 },
      },
      review: {
        'net-04': { reason: 'missed', updatedAt: '2026-11-30' },
        'tr-05': { reason: 'low-confidence', updatedAt: '2026-11-29' },
      },
      achievements: ['first-round'],
      confidentMisses: ['net-04'],
    });
    expect(legacy.version).toBe(1);
    expect(legacy.xp).toBe(80);
    expect(legacy.streak).toBe(4);
    expect(legacy.lastActiveDate).toBe('2026-11-30');
    expect(legacy.totals).toEqual({ answered: 20, correct: 15 });
    expect(legacy.byDomain.networking).toEqual({ answered: 5, correct: 4 });
    expect(legacy.byDomain['hardware-network-troubleshooting']).toEqual({ answered: 3, correct: 2 });
    expect(legacy.byDomain.hardware).toEqual({ answered: 0, correct: 0 });
    expect(legacy.review['net-04']?.reason).toBe('missed');
    expect(legacy.review['tr-05']?.reason).toBe('low-confidence');
    expect(legacy.achievements).toEqual(['first-round']);
    expect(legacy.confidentMisses).toEqual(['net-04']);
  });
});
