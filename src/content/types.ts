export const EXAM_IDS = ['220-1101', '220-1102'] as const;

export type ExamId = (typeof EXAM_IDS)[number];

export const DOMAIN_IDS = [
  'mobile-devices',
  'networking',
  'hardware',
  'virtualization-cloud',
  'hardware-network-troubleshooting',
  'operating-systems',
  'security',
  'software-troubleshooting',
  'operational-procedures',
] as const;

export type DomainId = (typeof DOMAIN_IDS)[number];

export interface Question {
  id: string;
  /** Set when the question belongs to one of the nine A+ domains. */
  exam?: ExamId;
  /** Set when the question belongs to one of the nine A+ domains. */
  domain?: DomainId;
  /**
   * Free-form topic for a pack question that does not fit an A+ domain.
   * These questions still earn XP and join the retry queue. They do not
   * change the nine A+ domain tallies.
   */
  topic?: string;
  /** Slug of the topic pack this question came from. */
  packId?: string;
  /** Title of that pack, kept on the question so a round can name it. */
  packTitle?: string;
  prompt: string;
  choices: string[];
  /** Indexes into `choices`. One index is single-choice. More than one is select-all-that-apply. */
  correct: number[];
  explanation: string;
  /** Optional study tags. Built-in items leave this unset. */
  tags?: string[];
}
