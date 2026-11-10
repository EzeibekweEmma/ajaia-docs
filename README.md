# Ajaia Docs

A lightweight collaborative document editor built for the Ajaia AI-Native Full Stack Developer Assessment.

The application is under active implementation. Authentication, the PostgreSQL data foundation, the document dashboard, and rich-text editing with reliable autosave are complete. Sharing and import follow in the next phases. Full architecture, testing, deployment, and submission documentation will be added during the delivery phase.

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

Focused autosave reliability tests are included. Broader authorization, validation, and route coverage is added in the dedicated quality phase.
