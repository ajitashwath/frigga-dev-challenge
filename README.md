# Shortlist

Shortlist is a single-user job application tracker. It keeps roles, dates, interview notes and hiring stages together so applicants can find an opportunity and decide what needs attention.

![Shortlist board showing sample applications in four stages](docs/board.png)

[Mobile screenshot](docs/mobile.png)

## Quick start

Use Node.js 22.12 or later in the Node 22 line and npm. From the project root, run

```sh
npm ci
npm run build
npm start
```

Open [Shortlist](http://127.0.0.1:4000). The first local run downloads a MongoDB 7.0.24 binary (about 600 MB on Windows). Allow time and disk space for the download and database. The app starts a real local MongoDB process and persists records in the ignored `.data/` directory. It inserts 11 fictional examples when it first creates the collection. Deleting every application leaves the board empty.

For development, stop the running server and use `npm run dev`. Open [the Vite frontend](http://127.0.0.1:5173). Vite forwards API calls to Express on port 4000. Run one local instance at a time because MongoDB locks its data directory.

To use your own MongoDB server, set the environment variable `MONGODB_URI` in the shell before starting. For example, in PowerShell run `$env:MONGODB_URI="mongodb://127.0.0.1:27017"`. The app uses the database `shortlist` and collection `applications` and skips sample data on external connections. Keep credentials out of version control.

## Try the workflow

1. Choose **Add application**, enter a company, job title and location, then select a date, stage, work mode and job type. A column's plus button preselects its stage.
2. Click the card to add interview notes. Drag it to Interview or use the Stage menu in the editor. Reload to verify the saved change.
3. Star a role and find it under **Starred**. Search company, title or location, filter by work mode or job type, and sort by date or company within each stage. Switch between board and list layouts.
4. Check **Insights** for stage totals across all records. Open a card and choose **Delete** to confirm removal.

## How it works

- React and Vite render the client. `src/main.jsx` owns application state, API requests and derived views. `src/Board.jsx` groups cards and handles drops. `src/Editor.jsx` manages the native dialog and forms. Inter and Lucide provide the typography and UI icons. Selected company marks in `src/logos.json` come from Simple Icons. All trademarks belong to their owners.
- Express 5 runs on Node.js. `server/index.js` owns database startup and HTTP serving. `server/app.js` accepts a collection so tests can use an isolated database. The MongoDB driver stores one document per application.
- `shared.js` supplies field options to the UI and the Zod schema. Dates are calendar strings in YYYY-MM-DD format. They sort lexicographically and display in local time. The UI waits for a successful server response before updating its copy of a record.

| Request | Result |
| --- | --- |
| GET /api/applications | 200 with an array |
| POST /api/applications | 201 with the created record and its ID |
| PATCH /api/applications/:id | 200 with the updated document |
| DELETE /api/applications/:id | 204 with an empty body |

Example POST body

```json
{
  "company": "Example",
  "role": "Developer",
  "location": "Delhi",
  "date": "2026-12-22",
  "mode": "Remote",
  "type": "Internship",
  "stage": "Applied",
  "starred": false,
  "notes": "Prepare a project walkthrough"
}
```

PATCH accepts a nonempty subset of these fields. Unknown fields, invalid IDs, blank required text and invalid dates return 400. Missing records return 404. The server limits JSON bodies to 32 KB and notes to 2,000 characters. API errors use an `error` field.

## Verification

```sh
npm test
npm run build
npm run test:ui
```

The Node test runner and Supertest exercise HTTP responses and inspect stored MongoDB records. Playwright starts the built app on port 4174 with a separate temporary database. Windows uses installed Microsoft Edge. On other platforms run `npx playwright install chromium` first. Both suites need the MongoDB binary, even if you normally use an external database.

Browser coverage includes creation, notes, drag and drop, reload, starring, search, filtering, deletion, insights, mobile stage changes and retry after a failed save. A regression check verifies that canceling deletion preserves unsaved notes.

## Limitations

This local demo has no login or user isolation. Keep it on loopback. The avatar is decorative. The board loads the entire collection and filters in memory, which suits a personal shortlist. Simultaneous edits from multiple tabs can overwrite one another. Insights shows current counts and does not reconstruct historical stage changes.

## AI development experience

Codex assisted with implementation, debugging, tests and documentation. Code0 2.3.7 was installed in VS Code and used to request a review of the three topics below. Claude required a separate login and the Copilot CLI was unavailable. No review response was received. These are independent test results. The Code0 activity log remains incomplete.

| Review topic | Independent verification | Outcome |
| --- | --- | --- |
| PATCH validation | Send a valid stage change together with an unknown field and read the document back. | The API returned 400 and preserved the entire original record. |
| Date display | Render March 8, 2026 in Los Angeles and Kolkata using Playwright browser contexts. | Both displayed March 8. |
| Stage sorting | Switch between company and oldest-first order and inspect the Applied and Interview columns separately. | The expected companies stayed in each stage in the correct order. |
