# Ajaia Docs

Ajaia Docs is a lightweight collaborative document editor built for the Ajaia AI-Native Full Stack Developer Assessment. It provides credentials-based authentication, rich-text editing, reliable autosave, file import, document previews, and owner-controlled sharing without the complexity of real-time multiplayer infrastructure.

Source repository: [github.com/EzeibekweEmma/ajaia-docs](https://github.com/EzeibekweEmma/ajaia-docs)

Live URL: [ajaia-docs-seven-roan.vercel.app](https://ajaia-docs-seven-roan.vercel.app)

> Deployment status, verified 10 November 2026: the login page is reachable over HTTPS and returns `200`, but the published Alice credentials return `401`. The live deployment also appears to predate the latest local hardening commits. Run the production migration and seed steps, push the current branch, redeploy, and complete the smoke test below before submission.

## Features

- Signed, HTTP-only cookie sessions with seeded demo accounts
- Responsive dashboard with owned and shared document sections
- Document creation, previews, rename, delete, and last-updated metadata
- Tiptap editor storing structured JSON rather than untrusted HTML
- Paragraph, H1, H2, bold, italic, underline, bullet-list, and numbered-list formatting
- Debounced autosave with ordered requests, visible status, failure recovery, and retry
- Owner, editor, and viewer access levels enforced by the backend
- Searchable sharing dialog with role changes and access removal
- Transactional ownership transfer that retains the previous owner as an editor
- `.txt`, `.md`, and `.docx` import with a server-enforced 1 MB limit
- Validation with Zod and safe `401`, `403`, and `404` responses
- Focused Vitest service, route, hook, import, permission, and component tests
- Production security headers and explicit public-field database selects

Real-time simultaneous editing is not included. Collaborators edit the latest persisted document sequentially.

## Technology stack

| Area | Technology |
| --- | --- |
| Application | Next.js 16 App Router, React 19, strict TypeScript |
| Styling | Tailwind CSS 4, Lucide React |
| Editor | Tiptap 3 |
| Backend | Next.js Route Handlers |
| Database | PostgreSQL, Prisma ORM 7, `@prisma/adapter-pg` |
| Authentication | `jose`, `bcryptjs`, signed HTTP-only cookies |
| Validation | Zod |
| Import | Native text decoding, focused Markdown conversion, Mammoth for DOCX |
| Testing | Vitest, React Testing Library, jsdom |
| Deployment target | Vercel plus persistent PostgreSQL, such as Neon |

## Prerequisites

- Node.js 22 and npm
- PostgreSQL 15 or newer, locally or through a hosted provider
- Git
- A Vercel account and hosted PostgreSQL project for production deployment

## Environment variables

Copy the tracked template. Never commit the resulting `.env` file.

```bash
cp .env.example .env
```

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string. Use a pooled provider URL for the Vercel runtime when available. |
| `SESSION_SECRET` | Yes | Random secret containing at least 32 characters, used to sign session tokens. |

Generate a session secret with:

```bash
openssl rand -base64 32
```

Example local configuration:

```dotenv
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/ajaia_docs?schema=public"
SESSION_SECRET="replace-this-with-a-generated-secret-of-at-least-32-characters"
```

The repository ignores `.env*`, `.vercel`, private keys, generated Prisma output, and build artifacts. Only `.env.example` is intentionally tracked.

## Local setup

1. Clone and enter the repository.

   ```bash
   git clone https://github.com/EzeibekweEmma/ajaia-docs.git
   cd ajaia-docs
   ```

2. Install dependencies. The `postinstall` script generates the Prisma client.

   ```bash
   npm install
   ```

3. Create `.env` and configure `DATABASE_URL` and `SESSION_SECRET` as described above.

4. Create an empty PostgreSQL database. For example, with Docker:

   ```bash
   docker run --name ajaia-docs-postgres \
     -e POSTGRES_PASSWORD=postgres \
     -e POSTGRES_DB=ajaia_docs \
     -p 5432:5432 \
     -d postgres:16
   ```

5. Apply committed migrations and seed the demo users.

   ```bash
   npm run db:migrate:deploy
   npm run db:seed
   ```

6. Start the development server.

   ```bash
   npm run dev
   ```

7. Open [http://localhost:3000](http://localhost:3000).

## Database commands

| Command | Purpose |
| --- | --- |
| `npm run db:generate` | Regenerate the Prisma client after schema changes. |
| `npm run db:migrate -- --name <name>` | Create and apply a migration during development. |
| `npm run db:migrate:deploy` | Apply committed migrations without creating new ones. Use this for CI and production. |
| `npm run db:seed` | Idempotently create or update all demo accounts with bcrypt hashes. |
| `npm run db:studio` | Open Prisma Studio for local inspection. |

The committed migrations create the user, document, and sharing tables, then add viewer/editor roles. Running the seed repeatedly does not create duplicate users because each account is upserted by its unique email.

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

The login screen exposes these assessment-only credentials for convenient review. Passwords are stored in PostgreSQL only as bcrypt hashes.

## Permissions

| Action | Owner | Editor | Viewer | Unrelated user |
| --- | --- | --- | --- | --- |
| Open document | Yes | Yes | Yes | No |
| Edit content | Yes | Yes | No | No |
| Rename | Yes | Yes | No | No |
| Share and manage access | Yes | No | No | No |
| Delete document | Yes | No | No | No |
| Transfer ownership | Yes | No | No | No |

Private documents return the same `404` response for missing and unrelated access, which avoids confirming that a private document exists.

## Verification

Run the same commands used during implementation:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

Latest local result on 10 November 2026:

- ESLint passed.
- Strict TypeScript passed.
- Vitest passed: 40 tests across 9 files.
- The optimized Next.js production build passed.

The test suite covers autosave ordering and retry behavior, owner/editor/viewer permissions, unrelated-user denial, route authentication and validation responses, public response boundaries, collaborator sharing denial, invalid imports, ownership transfer, and sharing UI workflows.

## Production deployment with Vercel and PostgreSQL

### 1. Provision PostgreSQL

Create a Neon or equivalent PostgreSQL project. Keep both provider connection strings when available:

- A direct connection for one-time migration and seed commands.
- A pooled connection for the Vercel serverless runtime.

Do not place either URL in source control.

### 2. Apply production migrations and seed

Run these commands from a trusted machine using the production database URL. Using a direct connection for schema operations is preferred.

```bash
DATABASE_URL="<production-direct-postgresql-url>" npm run db:migrate:deploy
DATABASE_URL="<production-direct-postgresql-url>" npm run db:seed
```

Migrations are deliberately not run inside `npm run build`; multiple concurrent deployment builds should not compete to change the production schema.

### 3. Configure Vercel

1. Import `https://github.com/EzeibekweEmma/ajaia-docs` into Vercel.
2. Keep the framework preset as Next.js.
3. Use `npm install` and `npm run build`; the defaults normally detect both.
4. Add these Production environment variables:
   - `DATABASE_URL=<production-pooled-postgresql-url>`
   - `SESSION_SECRET=<generated-secret-at-least-32-characters>`
5. Add the variables to Preview deployments only if preview instances should access a separate preview database.
6. Deploy the current `main` branch.

Keep `SESSION_SECRET` stable across redeployments or existing sessions will be invalidated. Never use the local example secret in production.

### 4. Production smoke test

After deployment:

1. Confirm `/login` loads over HTTPS.
2. Log in as Alice using the documented credentials.
3. Create, rename, edit, and refresh a document.
4. Import a small `.txt` file.
5. Share the document with Bob as editor.
6. Log out, log in as Bob, and confirm the document appears under **Shared with me**.
7. Edit as Bob, then verify Alice can see the saved change.
8. Confirm a viewer cannot edit and an editor cannot share.
9. Check Vercel logs for database or environment errors.

## Project structure

```text
prisma/                 Schema, migrations, and idempotent seed
src/app/                Pages, loading/error boundaries, and API routes
src/components/         Authentication, dashboard, editor, and sharing UI
src/hooks/              Ordered autosave state machine
src/lib/auth/           Session and current-user helpers
src/lib/documents/      Document persistence and import conversion
src/lib/permissions/    Reusable document authorization
src/lib/sharing/        Sharing and ownership-transfer services
src/lib/validation/     Zod request and Tiptap schemas
tests/routes/           Direct Route Handler tests
tests/unit/             Service, hook, import, and component tests
```

See [ARCHITECTURE.md](ARCHITECTURE.md) for design details and [AI_WORKFLOW.md](AI_WORKFLOW.md) for the actual AI-assisted implementation process.

## Known limitations

- No real-time co-editing, live cursors, comments, or presence. Saves are sequential.
- No public registration, password recovery, email invitations, or account administration.
- No public-link sharing or workspace hierarchy.
- Markdown import intentionally supports a focused subset rather than the full Markdown specification.
- DOCX import extracts editable text; it does not preserve the original Word layout or advanced formatting.
- There is no version history or conflict-resolution UI beyond ordered autosave requests.
- Automated tests use mocked service boundaries rather than a disposable PostgreSQL integration database.
- The currently published Vercel deployment must be reseeded and redeployed before its demo login can be considered submission-ready.
