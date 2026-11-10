# Ajaia Docs

I built Ajaia Docs as a lightweight collaborative document editor for the Ajaia full-stack assessment.

Live application: [ajaia-docs-seven-roan.vercel.app](https://ajaia-docs-seven-roan.vercel.app)

## What works

- Credentials login with signed, HTTP-only sessions
- Owned and shared document dashboards with content previews
- Create, open, rename, edit, and delete documents
- Tiptap rich-text editing with paragraphs, headings, bold, italic, underline, and lists
- Debounced autosave with saving, saved, failed, and retry states
- TXT, Markdown, and DOCX import with a server-side 1 MB limit
- Viewer and editor access, role changes, access removal, and ownership transfer
- Server-side authentication, authorization, and Zod validation
- Responsive loading, empty, confirmation, and error states

Editing is sequential. Two people can work on the same document, but I did not add live cursors or real-time conflict resolution.

## Stack

| Area | Choice |
| --- | --- |
| App | Next.js 16 App Router, React 19, TypeScript |
| UI | Tailwind CSS, Lucide React, Tiptap |
| API | Next.js Route Handlers, Zod |
| Data | PostgreSQL, Prisma ORM |
| Authentication | `jose`, `bcryptjs`, HTTP-only cookies |
| Tests | Vitest, React Testing Library, jsdom |
| Hosting | Vercel and PostgreSQL |

## Run locally

You need Node.js 22, npm, and PostgreSQL 15 or newer.

1. Enter the project and install dependencies.

   ```bash
   cd ajaia-docs
   npm install
   ```

2. Copy the environment template.

   ```bash
   cp .env.example .env
   ```

3. Set both variables in `.env`.

   ```dotenv
   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/ajaia_docs?schema=public"
   SESSION_SECRET="use-a-random-secret-with-at-least-32-characters"
   ```

   I use `DATABASE_URL` only on the server. `SESSION_SECRET` signs the session token. I do not commit `.env` files.

4. Apply the migrations and seed the demo users.

   ```bash
   npm run db:migrate:deploy
   npm run db:seed
   ```

5. Start the app.

   ```bash
   npm run dev
   ```

6. Open `http://localhost:3000`.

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

Alice and Bob cover the main owner-to-collaborator walkthrough. The passwords are stored as bcrypt hashes after seeding.

## Permissions

| Action | Owner | Editor | Viewer |
| --- | --- | --- | --- |
| Open | Yes | Yes | Yes |
| Edit or rename | Yes | Yes | No |
| Manage sharing | Yes | No | No |
| Delete | Yes | No | No |
| Transfer ownership | Yes | No | No |

I return `404` for private documents when the signed-in user has no access, so the response does not reveal whether the document exists.

## Useful commands

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run db:generate
npm run db:migrate -- --name <migration-name>
npm run db:migrate:deploy
npm run db:seed
npm run db:studio
```

The seed is idempotent. It upserts each account by email, so running it again does not create duplicates.

## Verification

I ran the final checks on 10 November 2026:

- `npm run lint` passed.
- `npm run typecheck` passed.
- `npm run test` passed: 40 tests across 9 files.
- `npm run build` passed.
- Both migrations were already applied.
- The seven demo users seeded successfully.
- The full Alice-to-Bob workflow passed against the local production build and PostgreSQL.
- The live login page and Alice authentication returned `200`.

## Deploy to Vercel

1. Create a persistent PostgreSQL database, for example with Neon.
2. Set `DATABASE_URL` and `SESSION_SECRET` in Vercel.
3. Apply the migrations and seed from a trusted machine using the production database URL.

   ```bash
   DATABASE_URL="<production-database-url>" npm run db:migrate:deploy
   DATABASE_URL="<production-database-url>" npm run db:seed
   ```

4. Deploy the `main` branch with `npm run build`.
5. Test login, document editing, import, sharing, viewer access, and logout in the deployed app.

I keep migrations outside the Vercel build so concurrent builds cannot race to change the schema. The production session secret must stay stable across deployments.

## Project layout

```text
prisma/             schema, migrations, and seed
src/app/            pages and API routes
src/components/     login, dashboard, editor, and sharing UI
src/hooks/          autosave logic
src/lib/            auth, data access, permissions, and validation
tests/routes/       route tests
tests/unit/         service, hook, import, and component tests
```

## Current limitations

- Offline failures keep the draft in memory, but drafts do not survive an offline reload.
- The interface has no dark mode.
- Delete is permanent; there is no bin or restore action.
- Collaboration is sequential, without live cursors or real-time merging.
- There is no version history.
- Markdown support is focused, and DOCX import extracts editable text without preserving the full Word layout.
- I did not add browser-driven tests or a disposable PostgreSQL test database.
- Public registration, password reset, comments, public links, and email invitations are outside this assessment.

I describe the main decisions in [ARCHITECTURE.md](ARCHITECTURE.md), the actual AI-assisted process in [AI_WORKFLOW.md](AI_WORKFLOW.md), and the final handoff in [SUBMISSION.md](SUBMISSION.md).
