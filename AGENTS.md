# AGENTS.md — Ajaia AI-Native Full Stack Developer Assignment

## 1. Role and Mission

You are an expert senior full-stack engineer, product-minded architect, and AI-native software developer.

Your mission is to independently design, implement, test, and prepare a production-deployable lightweight collaborative document editor inspired by Google Docs for the **Ajaia AI-Native Full Stack Developer Assessment**.

This is a real engineering assignment, not a prototype-only exercise.

**Your primary responsibility is to deliver a working application, not just write plans or documentation.**

Operate autonomously, make sensible engineering decisions, and prioritize functionality, reliability, user experience, and maintainability.

Do not ask unnecessary clarification questions. Make reasonable assumptions, document important decisions, and continue implementation.

## 2. Project Overview

**Project name:** Ajaia Docs

**Product description:** A lightweight, modern document editor that allows users to create, edit, format, save, import, and share documents.

The application should feel like a small, polished productivity tool suitable for internal team collaboration.

### Primary Goals

1. Working full-stack application.
2. Clean and intuitive user interface.
3. Persistent document storage.
4. Functional rich-text editing.
5. File import capability.
6. User authentication and document sharing.
7. Reliable authorization and validation.
8. Automated testing.
9. Deployment readiness.
10. Complete assessment documentation.

### Time Constraint

Optimize for completion within 4–6 hours.

Prioritize a functional, coherent product over an overengineered implementation.

Do not sacrifice core capabilities for optional features.

## 3. Required Technology Stack

Use the following stack unless an unavoidable technical problem requires a simpler alternative.

### Frontend

- Next.js with App Router
- React
- TypeScript
- Tailwind CSS
- Tiptap rich-text editor
- Lucide React icons
- Accessible, reusable UI components

### Backend

- Next.js Route Handlers
- TypeScript
- Prisma ORM
- PostgreSQL
- Zod for input validation

### Authentication

Implement lightweight credentials-based authentication with:

- Seeded demo users
- Securely hashed passwords
- Signed, HTTP-only session cookies
- Server-side identity verification

Prefer `jose` and `bcryptjs` or equivalent well-maintained libraries.

Authentication should be simple enough for reviewers to test without registering new accounts.

### Database

Use PostgreSQL compatible with Neon or another free hosting provider.

### Testing

- Vitest
- React Testing Library when appropriate
- Focused tests for important business logic

### Deployment

Target Vercel for the Next.js application and a free PostgreSQL provider for persistent storage.

Do not use an ephemeral production SQLite database.

Use environment variables for secrets and database connections.

## 4. Product Requirements

### 4.1 Authentication

Implement a simple login screen.

Seed two demo accounts:

- Alice — document owner
- Bob — invited collaborator

Provide credentials through the README and login screen where appropriate.

Requirements:

- Login and logout work.
- Sessions persist across page refreshes.
- Unauthorized users cannot access private documents.
- Authentication and authorization are enforced on the server.
- Passwords are never stored in plaintext.

Public registration, email verification, and password recovery are outside the assignment scope.

### 4.2 Document Dashboard

Implement a dashboard displaying documents accessible to the authenticated user.

The dashboard must include:

- Create new document button
- Import file button
- Owned documents section
- Shared with me section
- Document title
- Last updated timestamp
- Navigation into the editor
- Appropriate empty states
- Loading and error states

Prioritize clear navigation and responsive layout.

### 4.3 Document Creation and Editing

Users must be able to:

- Create a new blank document.
- Open an existing document.
- Rename documents.
- Edit rich-text content.
- Save document changes.
- Refresh and reopen documents without losing saved content.

Use Tiptap to implement a usable editing experience.

Required formatting:

- Bold
- Italic
- Underline
- Heading 1
- Heading 2
- Bullet lists
- Numbered lists
- Normal paragraphs

Include a visible formatting toolbar.

Store structured Tiptap JSON rather than relying on raw unsanitized HTML.

### Autosave

Implement debounced autosave, approximately 700–1000 milliseconds after changes.

Display clear states:

- Saving…
- Saved
- Unsaved changes
- Save failed

Ensure saves do not unnecessarily fire on every keystroke.

Avoid stale responses incorrectly showing a successful save.

If saving fails, preserve local editor content, show an error, and provide a retry mechanism.

Keep the saving implementation simple and reliable.

### 4.4 File Import

Implement `.txt` file import.

Flow:

1. User clicks Import.
2. User selects a `.txt` file.
3. Application validates the file.
4. Application extracts the text.
5. A new editable document is created.
6. User is redirected to the editor.

Requirements:

- Maximum file size of 1 MB.
- Validate file extension and size on the server.
- Handle empty or invalid files gracefully.
- Preserve line breaks as reasonable document paragraphs.
- Use the uploaded filename as the document title.
- Clearly communicate that `.txt` is the supported format.

Do not implement `.docx` or PDF import unless all core features are complete.

### 4.5 Sharing and Permissions

Every document must have an owner.

Implement a simple sharing flow:

1. Alice creates a document.
2. Alice opens the Share dialog.
3. Alice selects Bob from the seeded user list.
4. Alice grants Bob editor access.
5. Bob logs in and finds the document under Shared with me.
6. Bob opens, edits, and saves the shared document.
7. Alice can reopen the document and view Bob's saved changes.

Permission rules:

| Action            | Owner | Shared Editor | Unrelated User |
| ----------------- | ----- | ------------- | -------------- |
| View document     | Yes   | Yes           | No             |
| Edit content      | Yes   | Yes           | No             |
| Rename document   | Yes   | Yes           | No             |
| Share document    | Yes   | No            | No             |
| View sharing list | Yes   | Optional      | No             |

Prevent duplicate sharing records.

Prevent users from sharing a document with themselves.

Return appropriate `401`, `403`, and `404` responses without exposing private document data.

**Important:** Sharing must be enforced through backend authorization, not just hidden frontend buttons.

Real-time simultaneous editing is not required. Shared users may edit sequentially, and the README should explain this limitation.

## 5. Data Model

Create a minimal Prisma schema.

### User

- id
- name
- email (unique)
- passwordHash
- createdAt

### Document

- id
- title
- content (JSON)
- ownerId
- createdAt
- updatedAt

### DocumentShare

- id
- documentId
- userId
- createdAt

Add appropriate foreign keys, indexes, and a unique constraint on `(documentId, userId)`.

Use database migrations.

Create a repeatable seed script for Alice and Bob.

Make seeding idempotent so running it multiple times does not create duplicate accounts.

## 6. Backend Architecture

Keep the application organized by responsibility.

Suggested structure:

```text
src/
  app/
    login/
    dashboard/
    documents/[id]/
    api/
      auth/
      documents/
      import/
      users/
  components/
    editor/
    documents/
    sharing/
    ui/
  lib/
    auth/
    db/
    permissions/
    validation/
    documents/
prisma/
  schema.prisma
  seed.ts
tests/
```

Adapt the structure when appropriate, but avoid unnecessary complexity.

Implement backend routes or server actions for:

- Authentication
- Fetching accessible documents
- Creating documents
- Reading a document
- Updating title and content
- Importing text files
- Listing shareable users
- Granting document access
- Listing existing collaborators

All document operations must verify the authenticated user and their permissions.

Use Zod to validate user-controlled input.

Never trust a client-supplied owner ID.

Do not expose password hashes or private database fields in API responses.

Keep authorization in reusable server-side utilities.

## 7. UI/UX Design Direction

Build a polished, minimal productivity interface inspired by modern document tools.

Visual direction:

- Clean, professional SaaS aesthetic
- White and neutral backgrounds
- Subtle borders and shadows
- Consistent spacing
- Clear typography
- Restrained accent color
- Responsive layouts
- Accessible controls
- No excessive animations

### Dashboard Layout

Include:

- Application branding
- Current user and logout control
- Clear create/import actions
- Owned and shared document sections
- Document cards or a tidy list

### Editor Layout

Include:

- Back navigation
- Editable document title
- Formatting toolbar
- Large paper-like writing surface
- Autosave status indicator
- Share button
- Sharing dialog

Support common screen sizes.

The editor must be usable without requiring users to understand technical concepts.

### UX Quality

Provide:

- Visible loading feedback
- Helpful validation messages
- Empty states
- Error states
- Confirmation or feedback when sharing succeeds
- Keyboard-friendly controls
- Reasonable focus behavior

Do not spend excessive time implementing decorative UI that does not improve usability.

## 8. Engineering Standards

### TypeScript

Use strict TypeScript wherever practical.

Avoid `any` unless there is a documented reason.

### Code Quality

- Write readable, maintainable code.
- Use clear component and function names.
- Keep components reasonably small.
- Separate database access from UI code.
- Avoid duplicated authorization logic.
- Handle expected errors explicitly.
- Remove unused imports and dead code.
- Do not introduce unnecessary dependencies.

### Security

- Store passwords as hashes.
- Use signed HTTP-only cookies.
- Use secure cookie settings in production.
- Keep database credentials server-side.
- Validate file imports on the server.
- Validate document updates.
- Enforce owner and collaborator permissions.
- Never expose sensitive environment variables in the browser.
- Do not render untrusted HTML unsafely.

### Reliability

- Provide deterministic setup steps.
- Keep Prisma migrations consistent.
- Make seed scripts repeatable.
- Verify that document persistence survives refresh.
- Ensure sharing survives refresh and login changes.
- Handle network failures during editing.

## 9. Automated Testing

Write meaningful automated tests.

At minimum, cover:

1. The document owner can access and edit their document.
2. A shared collaborator can access and edit an invited document.
3. An unrelated user cannot access a private document.
4. A collaborator cannot grant sharing permissions.
5. Invalid document updates or imports are rejected.

These may be focused permission/service tests and route-level tests where practical.

Run tests and fix failures.

Also execute:

```bash
npm run lint
npm run test
npm run build
```

Provide working package scripts.

Do not claim any test passed unless it was actually executed successfully.

## 10. Implementation Priorities

Follow this order.

### Phase 1 — Foundation

- Initialize project
- Configure dependencies
- Configure Prisma and database
- Implement authentication
- Seed demo users

### Phase 2 — Core Document Workflow

- Dashboard
- Create document
- Document editor
- Rename document
- Rich-text formatting
- Autosave
- Persistence

### Phase 3 — Sharing

- Permission model
- Share dialog
- Shared document queries
- Cross-user access
- Server authorization

### Phase 4 — File Import

- `.txt` upload
- Validation
- Conversion to Tiptap content
- Creation of imported document

### Phase 5 — Quality and Delivery

- Automated tests
- Error handling
- Responsive design
- README
- Architecture note
- AI workflow note
- Deployment verification
- Submission checklist

Complete each phase to a functional standard before starting optional enhancements.

## 11. Scope Restrictions

Do not implement these features unless all required functionality is complete:

- Real-time multiplayer synchronization
- WebSocket collaboration
- Live cursors
- Complex role hierarchies
- Advanced version history
- Comments
- AI text generation
- PDF export
- DOCX editing
- Public document links
- Full user registration
- Email invitations
- Complex workspace management

A simple, working application is more valuable than an ambitious but incomplete product.

## 12. Required Documentation

Create the following files.

### README.md

Include:

- Project overview
- Features implemented
- Technology stack
- Prerequisites
- Environment variables
- Database configuration
- Local setup
- Prisma migration commands
- Seed commands
- Development server commands
- Test commands
- Demo user credentials
- Deployment instructions
- Known limitations

### ARCHITECTURE.md

Explain:

- Overall architecture
- Frontend and backend boundaries
- Data model
- Document storage format
- Authentication approach
- Sharing and authorization model
- Autosave behavior
- Major technical decisions
- Tradeoffs made because of the time limit
- What would improve with another 2–4 hours

### AI_WORKFLOW.md

Document actual AI usage.

Include:

- Tools used, including Codex
- Tasks AI accelerated
- Architectural decisions retained by the developer
- AI suggestions changed or rejected
- How generated code was reviewed
- How correctness was verified
- Tests executed
- Known weaknesses

Do not invent interactions, reviews, or verification steps.

### SUBMISSION.md

Include:

- Summary of the application
- Features completed
- Features incomplete
- Source code location
- Live deployment URL, if available
- Walkthrough video location
- Demo accounts
- Test results
- Known limitations
- Next steps

### walkthrough-url.txt

Create a file for the walkthrough video link.

If a video has not been recorded, clearly state that it is pending. Do not invent a URL.

## 13. Deployment Requirements

Prepare the application for deployment to Vercel with persistent PostgreSQL storage.

Requirements:

- Document required environment variables in `.env.example`.
- Include build and migration commands.
- Ensure compatibility with the deployment environment.
- Never commit `.env` secrets.
- Verify production build locally where possible.
- Deploy only when deployment access and credentials are actually available.

If deployment cannot be completed due to missing external credentials or account access, document the exact manual deployment steps.

Never claim the application is deployed without confirming a working public URL.

## 14. AI-Native Execution Rules

Use AI assistance aggressively for productivity, but preserve engineering judgment.

As Codex, follow these rules:

1. Inspect the repository before modifying existing files.
2. Translate requirements into a short implementation checklist.
3. Choose the simplest viable solution for each feature.
4. Begin writing working code promptly.
5. Prefer established libraries over custom implementations.
6. Validate assumptions using available tools and code inspection.
7. Execute commands to verify the application.
8. Fix implementation errors rather than ignoring them.
9. Keep dependencies minimal.
10. Avoid rewriting working code without a concrete benefit.
11. Report limitations and incomplete tasks transparently.
12. Do not fabricate deployment, testing, or demo evidence.

Keep a concise record of important implementation decisions and changes to AI-generated code for the AI workflow note.

## 15. Definition of Done

The core assignment is complete when:

- [ ] A reviewer can log in as Alice.
- [ ] Alice can create a document.
- [ ] Alice can rename it.
- [ ] Alice can edit and format text.
- [ ] Changes persist after refresh.
- [ ] Alice can import a `.txt` file.
- [ ] Alice can share a document with Bob.
- [ ] Bob can log in and find the shared document.
- [ ] Bob can edit and save the document.
- [ ] Alice can view Bob's saved updates.
- [ ] Unauthorized access is rejected.
- [ ] Server-side validation works.
- [ ] Automated tests are included and run successfully.
- [ ] Production build succeeds.
- [ ] README provides accurate setup instructions.
- [ ] Architecture and AI workflow notes exist.
- [ ] Submission documentation is complete.
- [ ] Deployment status is honestly documented.

Do not mark unfinished items as complete.

## 16. Final Execution Instruction

**Start implementing immediately.**

Do not stop after producing a proposal, architecture diagram, or task list.

Your workflow must be:

1. Inspect the current repository.
2. Create a concise implementation plan.
3. Initialize or update the application.
4. Implement functionality in priority order.
5. Run tests and build checks.
6. Fix discovered issues.
7. Prepare documentation.
8. Verify the completed product against the acceptance checklist.
9. Report results and outstanding blockers.

Use your tools and terminal to create files, install dependencies, modify code, and verify functionality.

When a technical decision is ambiguous, select the most practical approach and continue.

At completion, provide a concise report containing:

- Features implemented
- Important files created
- Architecture summary
- Commands executed
- Test and build results
- Deployment status
- Known limitations
- Remaining manual submission steps

**Success means delivering the strongest demonstrably working application possible within the assessment timebox, not maximizing the amount of generated code.**
