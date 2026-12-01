# Topic packs

A topic pack is a folder of questions the app can quiz, alongside the built-in CompTIA A+ bank and My questions. Use one pack per job application, a career-adjacent IT set, or a later technical topic such as solar panels, electric motors, or electrical generation.

Adding a pack does not require a TypeScript change. Add the folder, generate the registry, and commit both.

## Folder

The folder name is the slug. Use lowercase letters, numbers, and hyphens: `packs/northwind-help-desk`.

```text
packs/<slug>/pack.json
packs/<slug>/questions.csv
packs/<slug>/guide.md       optional
```

`pack.json` and `questions.csv` are required. `guide.md` is optional. Do not put a pack anywhere except `packs/<slug>/`. `__fixtures__/` is for tests and is not shipped.

## pack.json

```json
{
  "title": "Northwind help desk",
  "category": "Jobs",
  "description": "Screening questions for the Northwind service desk role.",
  "company": "Northwind",
  "role": "Help desk",
  "date": "2026-12-01",
  "topics": ["Tickets", "Fiber"]
}
```

| Field | Required | Notes |
| --- | --- | --- |
| title | yes | Shown on the pack card. 80 characters or fewer. |
| category | yes | Groups the picker. Use `Jobs`, `IT Career`, or `Technology` unless a new group is earned. 40 characters or fewer. |
| description | yes | One or two sentences on the card. 500 characters or fewer. |
| company | no | Shown as `company · role` when you set either. 80 characters or fewer. |
| role | no | Same limit as company. |
| date | yes | `YYYY-MM-DD`. The day the pack was added. |
| topics | no | Free-form topic names this pack is allowed to use. Each name is 40 characters or fewer. |
| example | no | `true` marks a sample. The app badges it and lists it after real categories. Omit it for a real pack. |

Unknown fields fail the check. There is no `slug` field. The folder name is the slug.

`topics` changes how the CSV `domain` column is checked:

- Omit `topics` to allow any short topic string, plus any A+ domain.
- Include `topics` to allow only those names, plus any A+ domain. A typo then fails CI.
- `"topics": []` allows only A+ domains.

## questions.csv

Use the same columns as [custom-questions-template.csv](custom-questions-template.csv). `tags` is optional. `id` is optional and is the extra column packs use.

```text
domain,prompt,choiceA,choiceB,choiceC,choiceD,correct,explanation,tags,id
```

| Column | What to put |
| --- | --- |
| domain | An A+ domain or a pack topic. See below. |
| prompt | The question. 500 characters or fewer. |
| choiceA … choiceD | Four answers. None can be empty, and all four must be different. 280 characters or fewer each. |
| correct | `B` for one answer, or `A;C` when more than one is correct. `A,C` and `AC` also work. Leave at least one choice unmarked. |
| explanation | Why the right answers are right. 1000 characters or fewer. |
| tags | Optional. Separate them with semicolons. At most 8 tags, 32 characters each. |
| id | Optional. `pack-<slug>-01`, `pack-<slug>-02`, and so on. At least two digits. |

Quote a cell that contains a comma or a line break. The header row is required. The validator is the same one My questions uses for prompts, choices, the correct column, explanations, and tags.

### The domain column

A cell can be either of these:

- An A+ domain id (`networking`) or the name shown in the app (`Networking`, `Hardware & Network Troubleshooting`). The question counts toward that exam and that domain, and toward the pack.
- A pack topic (`Solar`, `Motors`, `Fiber`). The question earns XP and can join the retry queue. It does not change the nine A+ domain scores.

A+ domain names win when a cell matches one. If `topics` is set, any other cell must match a listed topic, ignoring case. The stored topic keeps the casing from `pack.json`.

My questions still accept only the nine A+ domains. Free-form topics belong in a pack file.

### Ids

Ids are stable and prefixed so they never collide with a built-in id such as `net-01` or a My questions id such as `custom-...`.

- If you omit `id`, the first data row becomes `pack-<slug>-01`, the second `pack-<slug>-02`, and so on.
- If you set `id`, it must match `pack-<slug>-` plus at least two digits, and it must be unique in the pack.
- Row order is the automatic id. Set the `id` column when you may reorder rows, or progress for those questions will point at a different prompt.
- Do not reuse an id after deleting a question if old progress should stay attached to the old prompt.

### Vary the correct letter

Shuffle happens when the question is shown. The file order is not the order on screen, and grading follows the choice text, so a saved score stays right after a shuffle. Still vary the correct letter in the file. A batch that parks the answer on B (24 of 38 in one set) is hard to review in a spreadsheet, and it teaches the pattern to anyone reading the CSV. Mix A, B, C, D, and select-all rows.

Name the answer by its text in the explanation. Do not write "choice A" or "the answer is B". After the shuffle, that letter is not the one on screen.

## guide.md

Optional. The pack card gets a Guide button, and the app renders the file on a scrolling screen. Dark mode is the default when the device does not pick a theme.

The renderer understands:

- `#`, `##`, and `###` headings
- paragraphs, split by a blank line
- bullet lists (`- ` or `* `) and numbered lists (`1. `)
- fenced code blocks
- `**bold**` inside a paragraph or list item

Keep the guide short enough to read between rounds.

## Generate and check

```bash
npm run packs:generate   # rewrites src/content/packs/registry.generated.ts
npm run packs:check      # fails if that file does not match packs/
npm test                 # fails if a pack CSV or pack.json is invalid
```

Commit the folder and the generated registry. Do not edit the registry by hand.

`npm start`, `npm run web`, and `npm run export:web` regenerate the registry first so a local folder is picked up. CI still expects the committed registry to match.

CI fails in two places:

- `npm run packs:check` prints `Topic packs: ...` and exits non-zero when a folder is missing `pack.json` or `questions.csv`, when `pack.json` is not JSON, when `guide.md` is empty, or when the registry is stale.
- `npm test` prints `Topic pack validation failed:` and lists each pack and row. An empty choice, a bad id, a duplicate id, or an unknown topic fails the run. The message names the slug and the row, for example `invalid: Row 2: Choice C is empty.`

## What a round does

The Topic packs screen groups All A+, My questions, and each pack by category. Example packs are last and badged. Starting a pack quizzes only that pack, up to 10 questions. Retry missed uses the same pack. XP, confidence, and the review queue are the same rules as an A+ round. Pack progress is the pack's own correct-of-answered tally, on the pack card and on the progress screen.

Reset clears XP, the streak, the queue, badges, and pack tallies. It does not delete packs or My questions.

## Example

`packs/example` is a three-question sample with a guide. `example` is `true`, the category is `Example`, and the prompts say they are placeholders. It proves the pipeline. It is not study material. Delete the folder when you no longer want it in the app, then run `npm run packs:generate`.

Copy that folder, replace the copy, and keep the questions generic until the real set is ready. Do not add a real question bank in a code change that is only about the pack machinery.
