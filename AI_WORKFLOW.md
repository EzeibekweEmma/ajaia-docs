# AI Workflow

## How I used AI

I used Codex throughout this assignment as a coding assistant inside the project workspace. I worked in phases, starting with the repository setup and ending with verification and submission documents.

Codex helped me:

- Inspect the project and turn the brief into implementation phases
- Set up Next.js, TypeScript, Tailwind CSS, Prisma, PostgreSQL, and Vitest
- Build authentication, document APIs, the dashboard, Tiptap editing, and autosave
- Add file import, sharing roles, access removal, and ownership transfer
- Write focused service, route, hook, import, and component tests
- Run linting, type checks, tests, migrations, seeding, builds, and local API checks
- Review errors and update the code until the checks passed
- Prepare the setup, architecture, workflow, and submission notes

I used the terminal for repository inspection, dependency installation, migrations, tests, builds, Git checks, and local production verification. I used patch-based edits so I could inspect changes clearly.

## Decisions I kept

I kept these choices because they matched the timebox and the assessment goals:

- One Next.js application instead of separate frontend and backend projects
- Signed HTTP-only cookie sessions instead of adding a full authentication platform
- Tiptap JSON instead of raw HTML
- Reusable server-side permission checks for every document action
- Sequential shared editing instead of unfinished real-time collaboration
- Debounced, ordered full-document saves with retry
- Explicit production migrations instead of running migrations during every build
- Seeded users so the reviewer can test ownership, editor, and viewer behavior immediately

## Changes I requested or refined

I did not accept every first version as final. During the work I asked for and reviewed changes such as:

- Adding viewer access and access removal after the first editor-sharing flow
- Adding ownership transfer as a transaction
- Expanding import from TXT to approved Markdown and DOCX support after the core flow worked
- Changing dashboard cards to include document previews and rename, share, and delete actions
- Changing the sharing form to searchable registered-user selection
- Adding more seeded users for role testing
- Removing the visible credential cards from the login page while keeping Alice's email as the placeholder
- Removing private source links from the assessment documents
- Keeping offline editing, dark mode, a document bin, and real-time collaboration as clearly documented follow-up work

I rejected unnecessary scope such as public registration, email invitations, comments, public document links, and a rushed real-time editing layer.

## How I reviewed the work

I reviewed the implementation in small phases instead of treating generated code as complete by default. I inspected diffs, checked server response fields, reviewed authorization paths, and fixed type, lint, test, and build errors as they appeared.

I also checked the main workflow against local PostgreSQL:

1. Alice logged in and created a document.
2. Alice renamed, formatted, saved, reopened, and imported content.
3. Alice shared with Bob as an editor.
4. Bob found the document and saved a change.
5. Alice saw Bob's change.
6. Viewer writes, collaborator sharing, unrelated access, and duplicate sharing were rejected.
7. Access removal and ownership transfer worked.
8. Temporary verification documents were deleted afterward.

I ran the seed more than once to confirm that it remained idempotent.

## Verification I ran

On 10 November 2026, I recorded these results:

```text
npm run lint       passed
npm run typecheck  passed
npm run test       passed: 40 tests in 9 files
npm run build      passed
```

I also confirmed that both migrations were applied and all seven users seeded successfully. The local production server returned the expected security headers without `X-Powered-By`. The live login page and Alice login both returned `200`.

I did not run a data-changing end-to-end test against the live database because I did not have production database or deployment access in the workspace. I used the local production build and PostgreSQL for the complete workflow instead.

## Known gaps

- The automated tests do not start a disposable PostgreSQL instance.
- I did not add a Playwright browser suite.
- Simultaneous edits use the latest saved version without a conflict screen.
- Offline drafts do not survive a reload.
- The app has no dark mode, bin, or version history.
- Import conversion does not preserve every Markdown or DOCX feature.
- I still need to record and upload the walkthrough video.
