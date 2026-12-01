# A+ Arcade

[![CI](https://github.com/Mercury101999/aplus-arcade/actions/workflows/ci.yml/badge.svg)](https://github.com/Mercury101999/aplus-arcade/actions/workflows/ci.yml)
[![Pages](https://github.com/Mercury101999/aplus-arcade/actions/workflows/pages.yml/badge.svg)](https://mercury101999.github.io/aplus-arcade/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**A+ Arcade** is a small study app for the CompTIA A+ Core 1 (220-1101) and Core 2 (220-1102) exams. It runs short quiz rounds, shows the explanation immediately, and keeps score on the device. There is no account and no server.

Live demo: [https://mercury101999.github.io/aplus-arcade/](https://mercury101999.github.io/aplus-arcade/)

I built it as a portfolio piece while preparing for help-desk interviews: the same kind of troubleshooting the exams ask about, practiced in ten-question shifts.

## Screenshots

| Home | Confidence check |
| --- | --- |
| ![Home screen with exam and domain filters](docs/screenshots/home.png) | ![A question with an answer selected and Sure marked, before the result](docs/screenshots/confidence.png) |

| Explanation | Progress |
| --- | --- |
| ![Result panel with the correct answer, explanation, and confidently-wrong flag](docs/screenshots/explanation.png) | ![Progress screen with level, accuracy, and weakest domains](docs/screenshots/progress.png) |

![Dark mode home screen](docs/screenshots/dark-mode.png)

Dark mode is the default when the device does not pick a theme. A light device setting still switches the palette. The layout stays the same.

## Features

- **157 original questions** across the nine official domains (at least 16 each). Every item has one or more correct choices and a short explanation. These are not copied from a commercial bank.
- **10-question rounds** filtered by exam, by domain, or mixed.
- **Instant feedback** with the correct answer and the explanation.
- **Confidence check** before the result: Guessing, Somewhat, or Sure. The progress screen compares those ratings with what actually happened and calls out answers that were marked Sure and missed.
- **Retry missed.** A wrong answer, or a correct answer you only guessed, goes into a review queue. A question leaves the queue after a correct answer you were willing to stand behind (Somewhat or Sure).
- **A light arcade layer:** XP, levels, a daily streak, and badges. Correct and confident answers are worth more. Motion is skipped when the device asks for reduced motion.
- **Progress** by exam and domain, weakest domains first, plus a reset that asks you to confirm.
- **On-device storage** with AsyncStorage, including web. Nothing is sent to a backend.
- **My questions.** Write your own, or import them from a CSV or JSON file. A round can include them, leave them out, or use only yours. Misses still join the retry queue, and answers still count toward the domain scores.
- **Topic packs.** Drop a folder under `packs/` for a job quiz, an IT-career set, or a later topic such as solar or motors. The round picker groups them by category. A pack can use the nine A+ domains or a free-form topic. Free-form topics do not change the A+ domain scores. See [Topic packs](docs/topic-packs.md).

## Tech stack

- Expo SDK 58, Expo Router, and TypeScript in strict mode
- React Native, so the same UI targets iOS, Android, and web
- AsyncStorage for progress
- Jest and React Native Testing Library
- ESLint (`eslint-config-expo`)
- GitHub Actions for typecheck, lint, and tests
- A second workflow exports the web build and deploys it to GitHub Pages at `/aplus-arcade/`

## Architecture

The rules of the game do not live in the screens. That keeps them easy to test and hard to drift.

- `src/content` is the typed question bank, plus custom-question validation, the CSV/JSON exchange, and topic packs. A validator checks unique ids, in-range answers, explanations, and that every domain is covered. Pack folders are compiled into `src/content/packs/registry.generated.ts`.
- `src/game` is pure TypeScript: round selection, XP, streaks, the review queue, levels, and badges. It does not import React.
- `src/storage` reads and writes that state through AsyncStorage and drops anything it cannot parse. Version 1 progress is migrated into a version 2 save that also holds custom questions. The version 1 key is still written, so a failed save cannot wipe the scores.
- `src/screens` and `src/components` render the home, quiz, and progress flows. Routes in `src/app` only connect those screens to Expo Router.
- `src/theme` holds the light and dark palettes. A test checks the text pairs against WCAG AA contrast.

A round is 10 questions. Each answer is worth 5 XP. A correct answer adds 5, Somewhat adds another 5, and Sure adds 10, so a confident correct answer is 20 XP. The streak counts calendar days on the device, not a server clock.

## Custom questions

My questions, on the home screen, stores questions on this device. They use the same shape as the built-in bank: a prompt, four choices, one or more correct answers, an explanation, and a domain from the nine exam domains. Tags are optional. The exam comes from the domain, so a Networking question is Core 1 and a Security question is Core 2.

The home screen has three filters: built-in and mine, built-in only, and my questions only. The choice is saved with your progress. A miss, or a correct guess, still joins the review queue. A correct answer you were willing to stand behind still leaves the queue. Domain scores include your questions. Deleting a question takes it out of future rounds and out of the queue. Scores you already earned stay. Reset clears XP, the streak, the queue, and badges. It leaves your questions in place.

Ids you create start with `custom-`, so they never collide with a built-in id such as `net-01`. Import keeps an id only when it already has that prefix and is not in use. Anything else gets a new `custom-` id. A row whose domain and prompt are already in My questions is skipped.

![My questions, with a saved question and the import tools, in dark mode](docs/screenshots/my-questions.png)

### CSV

The first row is the header. Open it in Google Sheets or Excel, fill one question per row, and export CSV. `tags` is optional.

```text
domain,prompt,choiceA,choiceB,choiceC,choiceD,correct,explanation,tags
```

| Column | What to put |
| --- | --- |
| domain | A domain id, such as `networking`, or the name shown in the app, such as `Networking` |
| prompt | The question |
| choiceA … choiceD | The four answers. None can be empty |
| correct | `B` for one answer, or `A;C` when more than one is correct. `A,C` and `AC` also work |
| explanation | Why the right answers are right |
| tags | Optional. Separate them with semicolons: `memory;laptop` |

Quote a cell that contains a comma. The in-app template and `docs/custom-questions-template.csv` each include a single-answer row and a select-all row.

### JSON

Use an array of questions, or an object with a `questions` array. `correct` can be letters (`"B"` or `["A","D"]`) or zero-based indexes (`[1]`), which is the shape the app stores. `tags` can be an array or a semicolon-separated string. `id` is optional.

```json
{
  "version": 1,
  "questions": [
    {
      "domain": "hardware",
      "prompt": "A laptop needs more RAM. Which memory module do you install in that laptop?",
      "choices": ["DIMM", "SODIMM", "SIMM", "CMOS battery"],
      "correct": "B",
      "explanation": "Laptops take SODIMM modules.",
      "tags": ["memory", "laptop"]
    }
  ]
}
```

That file version is the spreadsheet shape. It is not the on-device save version. The same example is `docs/custom-questions-template.json`, and both templates can be downloaded from My questions. On the web build, export downloads `aplus-arcade-my-questions.csv` or `.json`.

Import shows a preview first. Rows with errors are listed and skipped. Valid rows are imported. Duplicates are skipped.

## Topic packs

A topic pack is a folder of questions for something other than a mixed A+ round: one quiz per job application, a career-adjacent IT set, or a later technical topic. The app reads the folder. You do not add a question by editing TypeScript.

```text
packs/<slug>/pack.json
packs/<slug>/questions.csv
packs/<slug>/guide.md    optional
```

`questions.csv` uses the same columns as My questions. The `domain` column accepts an A+ domain or a pack topic such as `Solar` or `Fiber`. Set `topics` in `pack.json` when you want CI to reject a typo. Question ids look like `pack-<slug>-01` and never collide with a built-in id or a `custom-` id.

Topic packs are on the home screen. All A+, My questions, and each pack are separate rounds. Each pack has its own progress. Misses still join the retry queue, and answers still earn XP. If the folder has `guide.md`, the pack has a guide screen. Answer choices are shuffled when a question is shown, so a file that parks the correct answer on B does not teach that pattern. Grading follows the choice text. Explanations should name that text, not a letter.

`packs/example` is a three-question sample, marked Example, so the pipeline is visible. It is not study material. The authoring rules, field limits, and the generate command are in [docs/topic-packs.md](docs/topic-packs.md).

## Storage

Progress used to be one version 1 blob at `aplus-arcade.progress.v1`. Custom questions live in a version 2 save at `aplus-arcade.save.v2`, and the version 1 progress is copied forward: XP, the streak, the review queue, badges, and domain tallies. The version 1 key is still updated on each save. If the version 2 blob cannot be read, the app rebuilds from version 1 rather than starting you over.

Pack tallies live on that same progress object, under `byPack`. An older save has no `byPack` field. Loading it fills an empty record, so existing XP, streaks, queues, and custom questions stay. No new save version is required.

## Run it

Node.js 22 or newer.

```bash
npm install
npm run web      # web
npm start        # then press i or a for a simulator, or scan the QR code with Expo Go
npm run ios
npm run android
```

The web export and the dev server both use the base path `/aplus-arcade`, which is what GitHub Pages needs for a project site. Open the URL Expo prints. It includes that path.

```bash
npm test
npm run typecheck
npm run lint
npm run packs:check
npm run export:web
npm run pages:prepare
```

To preview the production web build the way Pages serves it:

```bash
npm run export:web
npm run pages:prepare
mkdir -p /tmp/gh-pages/aplus-arcade
cp -a dist/. /tmp/gh-pages/aplus-arcade/
npx serve /tmp/gh-pages
```

Then open `http://127.0.0.1:3000/aplus-arcade/`.

## Tests

`npm test` runs 58 tests:

- the whole question bank (unique ids, valid answers, explanations, every domain)
- the field-networking lesson (Core 1 items, the retry queue, and saved progress)
- round filters, the retry queue, and multi-select grading
- XP, streaks, levels, badges, and corrupt save data
- contrast of both themes
- the home screen, a quiz round through the explanation, and the progress screen including reset confirmation
- CSV and JSON parsing, validation, de-duplication, and ids that cannot collide with the built-in bank
- the version 1 to version 2 save migration, including a reset that must not restore stale progress
- the My questions editor: an empty form, create, edit, delete confirmation, and an import preview
- topic-pack loading, id prefixes, free-form topics, invalid pack files, the pack picker, guide text, and shuffled-choice grading

## What I learned

The interesting part was not the questions. It was keeping the scoring honest. A confidence rating is useless if it is collected after the answer is revealed, and a review queue that never lets a question go becomes a junk drawer. Writing those rules as plain functions, then driving the screens from the result, made the edge cases (a correct guess, a confident miss, a skipped day) easy to pin down with tests.

Shipping the same project to a phone and to GitHub Pages forced the storage and the router to be boring on purpose. AsyncStorage is the whole backend. The web build has to load scripts from `/aplus-arcade/`, and GitHub Pages needs a real `index.html` for each route plus a `.nojekyll` file because the bundle lives under `_expo`. Getting that path right mattered more than adding another feature.

I also treated contrast and focus as part of the build, not a pass at the end. The palette test fails if body text drops under 4.5:1, and the web CSS draws a visible focus ring. Color is paired with words like Correct, Not quite, Solid, and Review.

## Disclaimer

A+ Arcade is an unofficial study aid. CompTIA, A+, and the exam titles Core 1 (220-1101) and Core 2 (220-1102) are trademarks of CompTIA, Inc. This project is not affiliated with, endorsed by, or sponsored by CompTIA. The questions were written for this repository. They are practice, not a prediction of an exam score, and not a dump of real exam items.

## License

[MIT](LICENSE) © 2026 Jack Powell
