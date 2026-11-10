# Ajaia Docs

A lightweight collaborative document editor built for the Ajaia AI-Native Full Stack Developer Assessment.

The application is under active implementation. Authentication, the PostgreSQL data foundation, document previews and dashboard actions, rich-text editing with reliable autosave, owner-controlled Viewer/Editor sharing, and `.txt`, `.md`, and `.docx` imports are complete. Owners can rename, share, delete, change roles, remove access, or transfer ownership. Full architecture, deployment, and submission documentation will be added during the delivery phase.

## Local foundation

Prerequisites: Node.js 22+, npm, and PostgreSQL.

```bash
npm install
cp .env.example .env
npm run db:migrate:deploy
npm run db:seed
npm run dev
```

Generate a strong local `SESSION_SECRET` before starting the application:

```bash
openssl rand -base64 32
```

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

The seed is idempotent and stores only bcrypt password hashes. Demo credentials are also shown on the login screen.

## Verification commands

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

The Vitest suite covers autosave ordering and retry behavior, document and sharing permissions, route authentication and validation responses, public response boundaries, import rejection, and sharing UI workflows.
