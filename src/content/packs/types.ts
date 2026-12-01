import type { Question } from '../types';

export interface TopicPack {
  slug: string;
  title: string;
  category: string;
  description: string;
  company?: string;
  role?: string;
  date: string;
  topics: string[];
  /** Sample packs stay in the repo so the pipeline can be checked. The app badges them. */
  example: boolean;
  guide: string | null;
  questions: Question[];
}

export interface GeneratedPackSource {
  slug: string;
  manifest: unknown;
  csv: string;
  guide: string | null;
}
