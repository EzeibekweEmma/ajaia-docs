# Ajaia Docs Architecture

## Overview

Ajaia Docs is a single Next.js application with server-rendered pages, client-side productivity interactions, Route Handler APIs, and persistent PostgreSQL storage. It intentionally avoids a separate backend service so authentication, validation, authorization, and deployment remain coherent within the assessment timebox.

The main request path is:

```text
Browser
  -> Next.js page or Route Handler
  -> signed session verification
  -> Zod validation
  -> document/sharing service
  -> reusable permission check
  -> Prisma Client with PostgreSQL adapter
  -> PostgreSQL
```

## Frontend and backend boundaries

Server Components load authenticated pages and initial data:

- `/login` redirects authenticated users to the dashboard.
- `/dashboard` requires a user and fetches owned/shared documents on the server.
- `/documents/[id]` requires a user, performs an authorized lookup, and passes safe document data into the editor.

Client Components handle interactions that need local state:

- Login and logout requests
- Create and import controls
- Dashboard card menus and confirmation dialogs
- Tiptap editing and formatting
- Autosave status and retry
- Sharing search, role management, access removal, and ownership transfer

Route Handlers are the trust boundary. UI visibility is only a convenience; every document mutation independently verifies the signed session and server-side permission.

## API surface

| Route | Methods | Responsibility |
| --- | --- | --- |
| `/api/auth/login` | `POST` | Validate credentials and create the signed cookie session. |
| `/api/auth/logout` | `POST` | Expire the session cookie. |
| `/api/auth/session` | `GET` | Return the current public user or `401`. |
| `/api/documents` | `GET`, `POST` | List accessible documents or create a blank owned document. |
| `/api/documents/[id]` | `GET`, `PATCH`, `DELETE` | Read, update, or owner-delete a document. |
| `/api/documents/[id]/shares` | `GET`, `POST` | Owner-only collaborator listing and access grants. |
| `/api/documents/[id]/shares/[shareId]` | `PATCH`, `DELETE` | Owner-only role change or access removal. |
| `/api/documents/[id]/ownership` | `POST` | Atomically transfer ownership to an existing collaborator. |
| `/api/import` | `POST` | Validate, convert, and create an imported document. |
| `/api/users` | `GET` | List other registered users using public fields only. |

Expected failures use `401` for missing authentication, `403` for an authenticated user lacking permission, `404` when document existence should not be disclosed, and `400`/`413`/`415` for invalid input or imports.

## Data model

### User

- `id`: CUID primary key
- `name`
- `email`: unique
- `passwordHash`: bcrypt hash, mapped to `password_hash`
- `createdAt`

### Document

- `id`: CUID primary key
- `title`
- `content`: PostgreSQL `JSONB` containing Tiptap JSON
- `ownerId`: foreign key to `User`
- `createdAt`, `updatedAt`

Indexes support owner and recent-document queries. Deleting a user cascades to owned documents; deleting a document cascades to its sharing records.

### DocumentShare

- `id`: CUID primary key
- `documentId`
- `userId`
- `role`: `viewer` or `editor`
- `createdAt`

The unique constraint on `(documentId, userId)` is the final duplicate-sharing guard. A user becomes an owner through `Document.ownerId`, not through a share row.

## Document storage format

The editor stores structured Tiptap JSON in `Document.content`. The accepted tree is validated recursively with Zod, must have a root `doc` node, and is limited to approximately 1 MB when serialized.

Structured JSON was chosen instead of raw HTML because it:

- Maps directly to Tiptap state.
- Avoids rendering arbitrary uploaded HTML.
- Preserves semantic marks and nodes for future transformations.
- Keeps validation and storage independent from browser DOM behavior.

The current schema supports the nodes and marks required by the toolbar. The UI does not use `dangerouslySetInnerHTML` for document content.

## Authentication

The seed creates assessment users with bcrypt cost 12 hashes. Login performs a bcrypt comparison even for an unknown email by using a fixed invalid hash, reducing useful account-enumeration timing differences.

After successful login, `jose` signs an HS256 JWT containing the user ID, issuer, audience, issue time, and seven-day expiry. The cookie is:

- HTTP-only
- `SameSite=Lax`
- Path `/`
- Secure in production
- Explicitly expired during logout

Every protected operation resolves the token on the server and looks up a public user projection containing only `id`, `name`, and `email`.

## Sharing and authorization

`getDocumentPermission` resolves one of `owner`, `editor`, `viewer`, or no access. Document and sharing services reuse this logic rather than trusting client-supplied owner or role information.

- Owner: read, edit, rename, share, change roles, remove access, delete, and transfer ownership.
- Editor: read, edit, and rename.
- Viewer: read only.
- Unrelated user: no access; private document lookups resolve as not found.

Sharing prevents self-sharing and checks for an existing share before insertion. The database unique constraint handles simultaneous duplicate grants.

Ownership transfer runs in a Prisma transaction. It conditionally changes `ownerId`, removes the new owner's now-redundant share, and upserts the previous owner as an editor. The conditional update prevents two concurrent transfers from both reporting success.

## Autosave

The editor owns a complete local draft consisting of title and Tiptap content. Changes set the state to **Unsaved changes** and schedule a save after 850 ms.

The hook tracks revisions and permits only one in-flight request:

1. Capture the current revision and complete draft.
2. Send one `PATCH` request.
3. Queue newer changes while the request is active.
4. Ignore an older response for success-state purposes when a newer revision exists.
5. Start the queued save after the active request finishes.

A failure leaves the latest draft in memory, displays **Save failed**, and exposes a retry action. A `beforeunload` guard warns when unsaved changes remain. This is ordered sequential persistence, not real-time conflict resolution.

## File import

The Node.js import route accepts multipart uploads and enforces the rules again on the server:

- Supported extensions: `.txt`, `.md`, `.docx`
- Maximum input size: 1 MB
- Empty, invalid UTF-8, null-containing, unsupported, and oversized files are rejected
- Filenames are normalized and sanitized to a title no longer than 120 characters
- Converted Tiptap JSON is checked for its own 1 MB limit

Text lines become paragraphs. Markdown supports headings, bullet/numbered lists, bold, and italic in a focused converter. DOCX files use Mammoth to extract editable text; layout fidelity is deliberately out of scope.

## Security and response data

- Password hashes are selected only during login and removed from the response.
- User, owner, collaborator, and document queries use explicit public projections.
- User-controlled JSON and sharing roles are validated with strict Zod objects.
- Session secrets and database URLs remain server-side.
- Imported content is converted to structured JSON rather than rendered as uploaded HTML.
- Security headers disable framing, MIME sniffing, camera, microphone, and geolocation access and set a conservative referrer policy.
- The Next.js disclosure header is disabled in the current configuration.

## Testing strategy

Vitest runs in jsdom with React Testing Library. The 40 current tests include:

- Owner, editor, viewer, and unrelated-user permission behavior
- Owner-only deletion, sharing, role management, and ownership transfer
- Route-level `400`, `401`, `403`, and `404` responses
- Invalid updates and unsupported/empty/oversized imports
- Public login response fields and generic invalid-credential errors
- Tiptap import conversion and filename sanitization
- Autosave request ordering, failure preservation, and retry
- Sharing search, role selection, transfer confirmation, and dashboard entry point

Service and route tests mock Prisma and authentication boundaries for speed and determinism. A disposable PostgreSQL integration suite would be the next testing layer.

## Major decisions and tradeoffs

- **One deployable Next.js application:** reduces coordination and deployment overhead.
- **Credentials and seeded users:** makes assessment review deterministic; public registration is intentionally absent.
- **Sequential collaboration:** fulfills cross-user persistence without introducing WebSockets or CRDT complexity.
- **Tiptap JSON:** safer and more maintainable than untrusted HTML.
- **Route Handlers plus services:** routes handle HTTP concerns while services centralize database and authorization behavior.
- **Debounced full-document saves:** simple and reliable for assessment-size documents, though less efficient than operational transforms for very large content.
- **Manual production migrations:** avoids schema races during Vercel builds, at the cost of an explicit deployment step.
- **Focused Markdown/DOCX import:** produces useful editable content without promising document-layout fidelity.

## Improvements with another 2–4 hours

1. Add disposable PostgreSQL integration tests for migrations, constraints, and full Route Handler flows.
2. Add rate limiting and audit events for authentication and sharing changes.
3. Add a full focus trap and keyboard navigation pass for every menu and modal.
4. Add optimistic concurrency using an `updatedAt`/version precondition and a clear conflict UI.
5. Add structured logging and production error monitoring.
6. Add pagination or search for very large document and collaborator lists.
7. Add CI that runs lint, typecheck, tests, and build before Vercel deployment.
