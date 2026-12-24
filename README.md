# Shortlist

Shortlist is a single-user job application tracker. It keeps roles, dates, interview notes and hiring stages together so applicants can find an opportunity and decide what needs attention.

![Shortlist board showing sample applications in four stages](docs/board.png)

[Mobile screenshot](docs/mobile.png)

## Hosted demo

The Vercel project builds from GitHub's `main` branch using the Vite preset and Node.js 22. With no database configured, each browser starts with sample data and saves edits to local storage. Clearing site data resets that demo. Use fictional information only.

To enable hosted MongoDB, set `MONGODB_URI` in Vercel's server-side Production environment variables and redeploy. The functions in `api/` then use the Express API and the `shortlist.hostedApplications` collection. A secure browser cookie separates boards. A new browser starts empty and losing the cookie loses access. Browser-only records do not migrate automatically. The local setup below still uses MongoDB.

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
- `shared.js` supplies field options to the UI and the Zod schema. Dates are calendar strings in YYYY-MM-DD format. They sort lexicographically. The board uses UTC for both parsing and display to preserve the selected day. The UI waits for a successful server response before updating its copy of a record.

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

The local server has no login or user isolation. Keep it on loopback. The avatar is decorative. The board loads the entire collection and filters in memory, which suits a personal shortlist. Simultaneous edits from multiple tabs can overwrite one another. Insights shows current counts and does not reconstruct historical stage changes.

## AI development experience

Codex assisted with implementation, debugging, tests and documentation. The following reviews used the Code0 VS Code extension (version 2.3.7) with OpenRouter's free model option. The prompts described selected code and behavior. The suggestions were checked against the implementation and verified with automated tests. The Code0 review work passed four API tests and nine browser tests. A separate hosting test checks browser isolation in MongoDB.

### 1. Updating one field without losing data

The API already rejected empty updates and unknown fields. Code0 suggested testing the smallest valid request as well. A [Supertest integration test](server/api.test.js) creates an application and sends only `{"company":"Acme"}` to PATCH. It compares the full response and a separate MongoDB read with the original record. Both checks passed. The company changed and all omitted fields retained their values, so the existing Zod validation and MongoDB `$set` update needed no change.

### 2. Preserving the application date

In the Pacific/Apia time zone, a card dated December 30, 2011 displayed December 31 when parsed at local midnight. Code0 reviewed the [UTC formatter](src/presentation.js) and recommended testing extreme offsets and daylight saving transitions. The fix keeps the readable month label on cards and the ISO date in storage. The [Playwright checks](tests/board.spec.js) confirmed the intended day in Apia, Kiritimati, Los Angeles and Kolkata, including a daylight saving transition and a year boundary.

### 3. Keeping cards in a predictable order

When two applications shared a date, their relative order depended on the API response. Code0 suggested using the application ID to break ties and reversing the input to test the result. The [comparator](src/presentation.js) now uses ascending IDs when the primary sort keys match. The [browser test](tests/board.spec.js) supplies the same three records in opposite orders and checks both date directions. Pine and Cedar stay in that order under Applied, and Elm remains under Interview.
