# Course Planner Demo

Plan courses across semesters, track ECTS, and try a transcript import with fictional data. The curriculum, course descriptions, course IDs, and grades were created for this demo.

## Run locally

Use Node.js 24 LTS.

```sh
npm ci
npm run dev
```

Open the loopback address that Vite prints. The app stores the plan, import statuses, and preferences in your browser. The transcript stays in the browser during import. Use the synthetic sample files when exploring the demo.

## Try a transcript

1. Open **Import transcript** and select the [synthetic XLSX](examples/synthetic-transcript.xlsx) or [synthetic CSV](examples/synthetic-transcript.csv).
2. The preview should show two passed courses worth 12 ECTS, one pending course, and one owed course.
3. Confirm the import. Close the optional preferences quiz to see the updated overview, then open the plan or the ECTS review.

The demo import expects `course_id`, `grade`, and `status` columns. Status can be `passed`, `pending`, or `owed`. The catalog supplies ECTS. The local profile stores matched course IDs and statuses. **Erase all data** in settings to reset the demo.

## Checks

```sh
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

The browser checks use the production build and Chromium in headless mode on loopback.
The production build includes bundled dependency notices in `dist/.vite/license.md`.
