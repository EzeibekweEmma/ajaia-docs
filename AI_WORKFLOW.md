# AI Workflow

This document records the AI-assisted work that actually occurred while building Ajaia Docs. It does not claim human review, deployment actions, recordings, or tests that did not happen.

## Tools used

- **OpenAI Codex:** repository inspection, implementation planning, code generation, incremental refactoring, test authoring, documentation drafting, and command orchestration.
- **Terminal and standard project tools:** npm, Next.js, TypeScript, ESLint, Vitest, Prisma, Git, curl, and Docker.
- **Local PostgreSQL in Docker:** migrations, idempotent seeding, and end-to-end Alice/Bob authorization checks.
- **Vercel deployment URL checks:** read-only HTTPS requests confirmed that the supplied login page is reachable and tested the published Alice credentials.

No AI image generation, external design generation, or automated deployment credential access was used.

## Work accelerated by AI

Codex accelerated:

- Next.js, TypeScript, Tailwind, ESLint, Vitest, and Prisma setup
- Prisma models, migrations, and idempotent demo-user seeding
- Signed cookie authentication and server-side identity helpers
- Document services, Route Handlers, and reusable permission checks
- Dashboard cards, previews, menus, dialogs, loading, error, and empty states
- Tiptap configuration and toolbar controls
- Ordered debounced autosave with retry and stale-response protection
- Viewer/editor sharing, access removal, searchable user selection, and ownership transfer
- TXT, Markdown, and DOCX validation and conversion
- Service, hook, component, import, and direct Route Handler tests
- Security and accessibility hardening
- Reviewer, architecture, workflow, deployment, and submission documentation

## Decisions retained in the implementation

The final implementation kept the assessment's required stack and the developer's phased direction:

- Next.js App Router and Route Handlers rather than a separate API server
- PostgreSQL and committed Prisma migrations rather than production SQLite
- Tiptap structured JSON rather than raw HTML
- Seeded credentials instead of public registration
- Backend-enforced owner/editor/viewer permissions
- Sequential shared editing rather than real-time multiplayer
- A dashboard with content previews and rename/delete/share menus
- A Google-inspired searchable sharing dialog without a commenter role
- View-only access, access removal, and later ownership transfer

## Suggestions changed, deferred, or rejected

- The original required import was `.txt`. After the developer explicitly asked whether `.md` and `.docx` could also be accepted, the implementation added both while preserving the 1 MB server limit.
- A commenter role was explicitly excluded; only viewer and editor roles were implemented.
- Ownership transfer was initially displayed as deferred because the developer said not to implement it yet. It was implemented only after a later explicit request.
- Real-time collaboration, live cursors, comments, public links, registration, email invitations, version history, and AI writing features were not added because they were outside the assessed core and timebox.
- Migrations were not inserted into the Vercel build command. They remain an explicit pre-deployment operation to avoid concurrent schema changes from multiple builds.

## How generated code was reviewed

Changes were made in small phases rather than as one unreviewed rewrite. For each phase, Codex:

1. Inspected the existing files and repository state.
2. Reused existing services and components when possible.
3. Reviewed diffs and ran `git diff --check` before commits.
4. Checked public database projections for password or private-field exposure.
5. Ran strict TypeScript, ESLint, focused tests, the full test suite, and production builds as appropriate.
6. Fixed failures before committing.
7. Kept unrelated working-tree changes out of phase commits.

The authorization workflow was also exercised against local PostgreSQL: Alice created and shared a temporary document, transferred ownership to Bob, retained editor access, received `403` when attempting an owner-only transfer, and Bob transferred the document back. The temporary document was then deleted.

The seed was executed twice after adding more users to confirm that upserts remained idempotent.

## Correctness verification

The latest Phase 6 verification on 10 November 2026 produced:

```text
npm run lint   -> passed
npm run test   -> 40 tests passed across 9 files
npm run build  -> passed
```

`npm run typecheck` also passed during the phase. The production build listed every expected page and API route, including the ownership endpoint.

The local production server was started and inspected with curl. It returned the configured anti-framing, MIME-sniffing, referrer, and permissions headers and did not return `X-Powered-By`.

The supplied Vercel URL was checked separately. An initial check found the page online while Alice authentication returned `401`. After the deployment updated, the final check returned `200` for both `/login` and Alice authentication, and exposed the expected hardened headers. The complete data-mutating collaboration workflow was verified on the local production build rather than creating temporary records in the live database.

## Known weaknesses

- Route and service tests mock the database rather than creating a disposable PostgreSQL instance.
- There is no browser-driven end-to-end suite.
- Concurrent edits across different users use last persisted save semantics; there is no version conflict UI.
- Authentication has no distributed rate limiter or lockout policy.
- Markdown and DOCX conversion are intentionally limited.
- The final documentation commit still needs to be pushed, and the live browser walkthrough still needs to be recorded.
- A walkthrough video has not yet been recorded.
