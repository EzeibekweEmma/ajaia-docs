# Ajaia Docs

A lightweight collaborative document editor built for the Ajaia AI-Native Full Stack Developer Assessment.

The application is under active implementation. Authentication, the PostgreSQL data foundation, the document dashboard, rich-text editing with reliable autosave, and owner-controlled Viewer/Editor sharing are complete. Owners can change roles or remove access. Text import follows in the next phase. Full architecture, deployment, and submission documentation will be added during the delivery phase.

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

The seed is idempotent and stores only bcrypt password hashes. Demo credentials are also shown on the login screen.

## Verification commands

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

Focused autosave and sharing-permission tests are included. Broader authorization, validation, and route coverage is added in the dedicated quality phase.
