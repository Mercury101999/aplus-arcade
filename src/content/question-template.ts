import type { CustomQuestion } from './custom-questions';
import { customQuestionsToCsv } from './question-exchange';

/** Example rows shipped with the app and copied to docs/. Ids are not part of the template. */
export const TEMPLATE_QUESTIONS: readonly CustomQuestion[] = [
  {
    id: 'custom-template-hardware',
    exam: '220-1101',
    domain: 'hardware',
    prompt: 'A laptop needs more RAM. Which memory module do you install in that laptop?',
    choices: ['DIMM', 'SODIMM', 'SIMM', 'CMOS battery'],
    correct: [1],
    explanation:
      'Laptops take SODIMM modules. Full-size DIMMs are for desktop boards. Match the generation the motherboard supports before you seat the module.',
    tags: ['memory', 'laptop'],
  },
  {
    id: 'custom-template-change',
    exam: '220-1102',
    domain: 'operational-procedures',
    prompt:
      'Which items belong in a change request before you swap a production disk? Select all that apply.',
    choices: [
      'The reason for the change',
      'A backout plan',
      "The user's personal email password",
      'Who approved the window',
    ],
    correct: [0, 1, 3],
    explanation:
      'A change request records why the change is happening, how you will undo it, and who approved the window. A user\'s password is not part of the request.',
    tags: ['change-control'],
  },
];

export const CSV_TEMPLATE = customQuestionsToCsv(TEMPLATE_QUESTIONS, false);

/**
 * JSON example. The first item uses a letter string for `correct`.
 * The second uses a list of letters. Numbers in a list are zero-based indexes.
 */
export const JSON_TEMPLATE = `{
  "version": 1,
  "questions": [
    {
      "domain": "hardware",
      "prompt": "A laptop needs more RAM. Which memory module do you install in that laptop?",
      "choices": ["DIMM", "SODIMM", "SIMM", "CMOS battery"],
      "correct": "B",
      "explanation": "Laptops take SODIMM modules. Full-size DIMMs are for desktop boards. Match the generation the motherboard supports before you seat the module.",
      "tags": ["memory", "laptop"]
    },
    {
      "domain": "operational-procedures",
      "prompt": "Which items belong in a change request before you swap a production disk? Select all that apply.",
      "choices": [
        "The reason for the change",
        "A backout plan",
        "The user's personal email password",
        "Who approved the window"
      ],
      "correct": ["A", "B", "D"],
      "explanation": "A change request records why the change is happening, how you will undo it, and who approved the window. A user's password is not part of the request.",
      "tags": ["change-control"]
    }
  ]
}
`;
