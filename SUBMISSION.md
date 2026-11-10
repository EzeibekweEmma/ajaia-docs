# Ajaia Docs Submission

## Application summary

Ajaia Docs is a production-oriented collaborative document editor built with Next.js, TypeScript, Tiptap, Prisma, and PostgreSQL. Reviewers can log in with seeded accounts, create or import documents, format and autosave content, and collaborate through backend-enforced owner, editor, and viewer permissions.

## Submission locations

- Source access: private; grant the reviewer access or provide a private source archive through the assessment's approved submission channel.
- Local branch: `main`
- Live deployment: [https://ajaia-docs-seven-roan.vercel.app](https://ajaia-docs-seven-roan.vercel.app)
- Walkthrough recording: pending in `walkthrough-url.txt`
- Walkthrough script: `WALKTHROUGH.md`

## Deployment status

The existing Vercel deployment was checked on 10 November 2026:

- `GET /login` returned `200` over HTTPS.
- The page returned the expected hardened headers: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy`.
- The `X-Powered-By` disclosure header was absent.
- `POST /api/auth/login` with Alice's documented credentials returned `200` and only public user fields.

No new deployment was initiated because no Vercel or production-database credentials were available in the workspace. The complete data-mutating workflow was verified against the local production build and PostgreSQL. A final live browser walkthrough remains a manual step.

## Definition of Done verification

| Requirement | Status | Evidence from final verification |
| --- | --- | --- |
| Reviewer can log in as Alice | Pass | Local and public production login returned Alice's public user record; cookie-backed session survived a follow-up session request. |
| Alice can create a document | Pass | Blank document created through the production Route Handler against PostgreSQL. |
| Alice can rename it | Pass | Title changed to `Phase 8 verification` and was returned by the server. |
| Alice can edit and format text | Pass | Persisted Tiptap JSON included a heading, paragraph, bold/underline marks, and a bullet list. Toolbar/component code covers all required formats. |
| Changes persist after refresh/reopen | Pass | A separate authenticated `GET` returned the saved title and structured content. |
| Alice can import a `.txt` file | Pass | Multipart TXT import created an editable document with the sanitized filename title. |
| Alice can share with Bob | Pass | Owner granted Bob editor access; duplicate sharing returned `409`. |
| Bob finds it under Shared with me | Pass | Bob's document list contained the document in `shared` with `editor` access. |
| Bob can edit and save | Pass | Bob changed the title and structured content through the authorized update route. |
| Alice can see Bob's update | Pass | Alice's subsequent read returned `Bob saved this update`. |
| Unauthorized access is rejected | Pass | Viewer update returned `403`, collaborator sharing returned `403`, removed access and unrelated access returned safe `404`, and unauthenticated listing returned `401`. |
| Server-side validation works | Pass | Invalid PDF import returned `415`; test suite also covers invalid JSON updates, empty files, unsupported roles, and oversized files. |
| Automated tests are included and pass | Pass | 40 tests across 9 files passed. |
| Production build succeeds | Pass | Next.js optimized build completed and listed all expected pages and API routes. |
| README is accurate and complete | Pass | Setup, environment, migrations, seed, tests, deployment, credentials, and limitations are documented. |
| Architecture and AI workflow notes exist | Pass | `ARCHITECTURE.md` and `AI_WORKFLOW.md` are complete. |
| Submission documentation is complete | Pass | This file, the README, architecture note, AI workflow note, walkthrough script, and pending URL file are present. |
| Deployment status is honestly documented | Pass | Public page/auth checks are recorded; no unverified production mutation or deployment is claimed. |

All temporary local verification documents and shares were deleted after the checks.

## Final command results

Executed on 10 November 2026 with Node.js `v22.23.2`:

| Command | Exact result |
| --- | --- |
| `npm run db:migrate:deploy` | Passed; 2 migrations found, no pending migrations. |
| `npm run db:seed` | Passed; 7 demo users seeded idempotently. |
| `npm run lint` | Passed with no ESLint errors or warnings. |
| `npm run typecheck` | Passed; `tsc --noEmit` returned successfully. |
| `npm run test` | Passed; 9 files and 40 tests passed. |
| `npm run build` | Passed; compilation, TypeScript, page-data collection, and 11 static pages completed. |

The production build exposed all expected application routes, including document CRUD, import, sharing, access management, and ownership transfer.

## Features completed

- Credentials login/logout and persistent signed sessions
- Seven idempotently seeded demo accounts with bcrypt password hashes
- Protected responsive dashboard with owned/shared sections and content previews
- Blank document creation, rename, deletion, and persistent retrieval
- Tiptap rich-text editing with all required formatting controls
- Reliable debounced autosave with ordered requests, failure preservation, and retry
- TXT, Markdown, and DOCX import with server validation and a 1 MB limit
- Viewer and editor roles with server-enforced permissions
- Searchable owner-only sharing dialog
- Role changes, view-only access, and access removal
- Transactional ownership transfer that preserves former-owner editor access
- Safe `400`, `401`, `403`, `404`, `409`, `413`, and `415` handling
- Loading, error, empty, confirmation, and autosave feedback states
- Security headers and explicit public-field responses
- Focused service, route, hook, import, permission, and component tests

## Incomplete or intentionally excluded

- Real-time simultaneous editing, live cursors, and presence
- Comments or commenter access
- Version history and optimistic conflict-resolution UI
- Public links, registration, password reset, and email invitations
- Full-fidelity Markdown and DOCX layout conversion
- Browser-driven automated end-to-end tests and disposable PostgreSQL integration tests

These are outside the required core. The only outstanding submission artifact is the walkthrough recording and its public URL.

## Demo accounts

| User | Email | Password |
| --- | --- | --- |
| Alice | `alice@ajaia.dev` | `alice12345` |
| Bob | `bob@ajaia.dev` | `bob12345` |
| Emmanuel | `emmanuel@ajaia.dev` | `emmanuel12345` |
| David Baak | `david@ajaia.dev` | `david12345` |
| John Nacho | `john@ajaia.dev` | `john12345` |
| Faith Emma | `faith@ajaia.dev` | `faith12345` |
| Michael | `michael@ajaia.dev` | `michael12345` |

The primary assessment workflow uses Alice as owner and Bob as collaborator.

## Known limitations

- Collaboration is sequential and uses the most recently persisted save.
- Autosave sends complete title/content snapshots rather than incremental operations.
- Imported DOCX files preserve extracted text, not original Word styling and layout.
- A larger production system should add rate limiting, audit logging, observability, integration tests, and optimistic concurrency.
- The final UI walkthrough must still be recorded manually.

## Final submission checklist

- [x] Core application implemented
- [x] Required and approved extended features implemented
- [x] PostgreSQL schema and migrations committed
- [x] Idempotent demo seed committed and verified
- [x] Server authorization and validation verified
- [x] Local production end-to-end workflow passed
- [x] Lint passed
- [x] TypeScript passed
- [x] All automated tests passed
- [x] Production build passed
- [x] README completed
- [x] Architecture note completed
- [x] AI workflow note completed from actual work
- [x] Submission document completed
- [x] Live URL reachable and Alice authentication verified
- [x] No `.env`, Vercel state, private key, or generated client committed
- [ ] Push the final documentation commits to the private remote
- [ ] Perform the scripted workflow once in the live browser while recording
- [ ] Upload the walkthrough and replace the pending line in `walkthrough-url.txt`
- [ ] Push the walkthrough URL update
- [ ] Submit private source access, the live URL, and the walkthrough URL

## Manual handoff steps

1. Push the current `main` branch.
2. Open the live URL and follow `WALKTHROUGH.md` while recording.
3. Upload the recording to the chosen video host with reviewer-visible permissions.
4. Replace the pending text in `walkthrough-url.txt` with the final URL.
5. Update this file's checklist, commit, and push the URL change.
6. Submit:
   - Source: private reviewer access or an approved private archive
   - Application: `https://ajaia-docs-seven-roan.vercel.app`
   - Walkthrough: the URL added to `walkthrough-url.txt`
