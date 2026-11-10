# Architecture

## Overview

I kept Ajaia Docs as one Next.js application. Server Components load protected pages, Client Components handle interactive UI, Route Handlers expose the API, and Prisma writes to PostgreSQL.

```text
Browser
  -> Next.js page or API route
  -> signed session check
  -> Zod validation
  -> document or sharing service
  -> permission check
  -> Prisma
  -> PostgreSQL
```

This kept the deployment simple while still separating UI, HTTP handling, authorization, and data access.

## Frontend and backend boundary

I load `/dashboard` and `/documents/[id]` on the server after checking the session. The browser receives only the public user and document fields it needs.

I use Client Components for:

- Login and logout
- Creating and importing documents
- Dashboard menus and confirmations
- Tiptap and its toolbar
- Autosave feedback and retry
- Sharing, role changes, access removal, and ownership transfer

Hiding a button is not a security rule. Every API mutation checks the session and permission again on the server.

## API

| Route | Purpose |
| --- | --- |
| `/api/auth/login`, `/logout`, `/session` | Session lifecycle |
| `/api/documents` | List and create documents |
| `/api/documents/[id]` | Read, update, and delete one document |
| `/api/documents/[id]/shares` | List collaborators and grant access |
| `/api/documents/[id]/shares/[shareId]` | Change a role or remove access |
| `/api/documents/[id]/ownership` | Transfer ownership |
| `/api/import` | Validate and import a file |
| `/api/users` | Return registered users with public fields only |

I use `401` for missing authentication, `403` for a known action the user cannot perform, and a safe `404` when revealing a private document would leak information. Invalid requests use `400`, `413`, or `415` where appropriate.

## Data model

`User` stores a unique email, name, bcrypt password hash, and creation time.

`Document` stores its title, Tiptap JSON content, owner, and timestamps. The content column is PostgreSQL `JSONB`.

`DocumentShare` joins a document to a user with either a `viewer` or `editor` role. A unique constraint on `(documentId, userId)` prevents duplicate access records.

I use `Document.ownerId` as the source of ownership instead of representing the owner as another share.

## Authentication

The seed hashes all passwords with bcrypt. Login compares the password and signs a seven-day HS256 token with `jose`. I store that token in a cookie with these settings:

- HTTP-only
- `SameSite=Lax`
- Path `/`
- Secure in production

Protected requests verify the signature and then load only the user's `id`, `name`, and `email`. Logout expires the cookie.

## Authorization and sharing

My reusable permission helper resolves `owner`, `editor`, `viewer`, or no access.

- Owners can read, edit, rename, share, remove access, delete, and transfer ownership.
- Editors can read, edit, and rename.
- Viewers can only read.
- Unrelated users cannot discover or open the document.

I prevent self-sharing in the service and prevent duplicates in both the service and database. Collaborators cannot share a document.

Ownership transfer runs in one Prisma transaction. The selected collaborator becomes the owner, their old share is removed, and the previous owner becomes an editor. A conditional update protects against two transfers succeeding at the same time.

## Rich-text storage and autosave

I store Tiptap JSON instead of uploaded or edited HTML. Zod validates the document tree before it reaches the database, and the serialized content is limited to about 1 MB.

The editor waits 850 ms after a change before saving. The autosave hook allows one request at a time and tracks draft revisions. If a newer change exists when an older request finishes, the older response cannot mark the newer draft as saved.

On failure, I keep the draft in memory, show **Save failed**, and offer retry. I also warn before leaving with unsaved changes. This protects normal editing but is not a complete offline system.

## File import

The import API accepts `.txt`, `.md`, and `.docx` files up to 1 MB. It checks the session, extension, size, empty content, filename, and converted JSON on the server.

- TXT lines become Tiptap paragraphs.
- Markdown converts common headings, lists, bold, and italic content.
- DOCX uses Mammoth to extract editable text.

I chose useful editable output over attempting to reproduce an entire Word layout.

## Security choices

- I never return password hashes.
- Database URLs and session secrets stay on the server.
- I validate request bodies and sharing roles with strict Zod schemas.
- I convert imports to structured JSON instead of rendering uploaded HTML.
- Security headers block framing, MIME sniffing, and unused browser permissions.
- I disabled the `X-Powered-By` header.
- Private lookups do not expose document existence to unrelated users.

## Testing

I use Vitest with React Testing Library and jsdom. The 40 tests cover permissions, route responses, invalid updates and imports, login response fields, import conversion, autosave ordering and retry, sharing controls, role changes, and ownership transfer.

The service and route tests mock Prisma and authentication boundaries for speed. I also ran the complete authenticated workflow against local PostgreSQL and the production build.

## Decisions and tradeoffs

- I chose one deployable Next.js app instead of a separate API service.
- I used seeded credentials so the assessment is quick to review.
- I used structured Tiptap JSON instead of raw HTML.
- I used full-document debounced saves because they are reliable at this scale.
- I kept collaboration sequential instead of adding incomplete real-time infrastructure.
- I run production migrations explicitly instead of during the Vercel build.

## What I would add with another 2–4 hours

My first priorities would be:

1. Add soft deletion with `deletedAt`, a bin page, restore, and permanent delete.
2. Add light, dark, and system themes with a saved preference and contrast checks.
3. Save local draft snapshots in IndexedDB and show offline/sync status.
4. Add one Playwright flow for Alice sharing with Bob and add PostgreSQL-backed constraint tests if time remains.

After that, I would add optimistic version checks, rate limiting, audit events, monitoring, and CI. Real-time CRDT or OT collaboration would need a separate, larger implementation window.
