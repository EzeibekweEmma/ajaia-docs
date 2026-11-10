# Ajaia Docs Submission

## Application summary

Ajaia Docs is a production-oriented collaborative document editor built with Next.js, TypeScript, Tiptap, Prisma, and PostgreSQL. Reviewers can log in with seeded accounts, create and import documents, format and autosave content, and collaborate through backend-enforced viewer/editor permissions.

## Source and deployment

- Source repository: [https://github.com/EzeibekweEmma/ajaia-docs](https://github.com/EzeibekweEmma/ajaia-docs)
- Local working branch: `main`
- Live URL: [https://ajaia-docs-seven-roan.vercel.app](https://ajaia-docs-seven-roan.vercel.app)
- Walkthrough video: pending; see `walkthrough-url.txt`

### Deployment status

The public login page was verified reachable on 10 November 2026 (`200`, correct page title, HTTPS). However, a login attempt using `alice@ajaia.dev` / `alice12345` returned `401`. The live response headers also indicate that it predates the latest local hardening configuration.

The URL is therefore **reachable but not yet verified submission-ready**. The production database must be migrated and seeded, the latest local commits must be pushed, and Vercel must redeploy before the final walkthrough.

## Features completed

- Credentials login/logout and persistent signed sessions
- Seven idempotently seeded demo accounts with bcrypt password hashes
- Protected dashboard with owned/shared sections and document previews
- Blank document creation, rename, deletion, and persistent retrieval
- Tiptap rich-text editing with all required formatting controls
- Reliable debounced autosave with ordered requests, failure preservation, and retry
- TXT import plus approved Markdown and DOCX import
- Viewer and editor access roles
- Searchable owner-only sharing UI
- Role changes and access removal
- Transactional ownership transfer
- Server-enforced authorization and strict validation
- Responsive loading, error, empty, and confirmation states
- Security headers and explicit public-field responses
- Focused automated service, route, hook, import, permission, and component tests

## Incomplete or intentionally excluded

- Real-time simultaneous co-editing, live cursors, and presence
- Comments or commenter access
- Version history and conflict-resolution UI
- Public links, registration, password reset, and email invitations
- Full-fidelity Markdown and DOCX layout conversion
- Browser-driven end-to-end tests and PostgreSQL integration tests
- Walkthrough recording
- Final verification of the current commit on the public Vercel URL

These items are outside the required core except for the walkthrough and final deployment verification, which remain manual submission tasks.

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

## Test and build results

Latest verified local results on 10 November 2026:

| Command | Result |
| --- | --- |
| `npm run lint` | Passed |
| `npm run typecheck` | Passed |
| `npm run test` | Passed: 40 tests in 9 files |
| `npm run build` | Passed: optimized Next.js production build |

Manual local API verification also covered Alice-to-Bob sharing, editing permissions, ownership transfer, former-owner editor access, forbidden collaborator transfer, transfer back, and cleanup.

## Known limitations

- Collaboration is sequential and uses the most recently persisted save.
- The autosave model sends complete title/content snapshots rather than patches.
- Imported DOCX files preserve extracted text, not original Word styling and layout.
- A large deployment should add rate limiting, observability, integration tests, and optimistic concurrency.
- The current public deployment does not yet accept the documented Alice credentials.

## Required manual completion steps

1. Push the current local `main` branch to GitHub.
2. In the production PostgreSQL project, run:

   ```bash
   DATABASE_URL="<production-direct-postgresql-url>" npm run db:migrate:deploy
   DATABASE_URL="<production-direct-postgresql-url>" npm run db:seed
   ```

3. Confirm Vercel Production has the correct pooled `DATABASE_URL` and a stable random `SESSION_SECRET` of at least 32 characters.
4. Trigger a new production deployment from the updated `main` branch.
5. Complete the production smoke test in `README.md`, including Alice login and the Alice -> Bob -> Alice collaboration workflow.
6. Record a concise walkthrough showing login, creation, formatting, autosave, import, sharing, Bob's edit, view-only behavior, and access management.
7. Upload the video and replace the pending line in `walkthrough-url.txt` with the real public link.
8. Update this file only if the final deployment URL or test results change.
9. Submit the GitHub repository, verified live URL, and walkthrough URL.
