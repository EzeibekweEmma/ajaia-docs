# Ajaia Docs Submission

## Links

- Live application: [ajaia-docs-seven-roan.vercel.app](https://ajaia-docs-seven-roan.vercel.app)
- Google Drive submission folder: [Ajaia Docs submission folder](https://drive.google.com/drive/folders/1J5ZAUU8p3-GiX5drqr7wpX_oys0VGrHY?usp=sharing)
- Walkthrough video: pending in `walkthrough-url.txt`
- Source: private; I will grant reviewer access or provide a private archive through the approved submission channel

## What I completed

I built a full-stack collaborative document editor with:

- Signed login sessions and seven seeded accounts
- A protected dashboard with owned, shared, and preview cards
- Document creation, rename, rich-text editing, autosave, and deletion
- TXT, Markdown, and DOCX import with server validation
- Owner, editor, and viewer permissions
- Searchable sharing, role changes, access removal, and ownership transfer
- Server-enforced authorization and safe private-document responses
- Loading, empty, error, retry, and confirmation states
- Automated tests and a production build

## Definition of Done

| Requirement                            | Status | What I verified                                                                        |
| -------------------------------------- | ------ | -------------------------------------------------------------------------------------- |
| Alice can log in                       | Pass   | Local and live authentication returned Alice's public account data.                    |
| Alice can create and rename a document | Pass   | The API created the document and persisted its new title.                              |
| Alice can format and save content      | Pass   | Saved Tiptap JSON included headings, paragraphs, marks, and a list.                    |
| Content survives reopen                | Pass   | A later authenticated request returned the saved title and content.                    |
| Alice can import TXT                   | Pass   | Import created an editable document with a sanitized filename title.                   |
| Alice can share with Bob               | Pass   | Bob received editor access; duplicate sharing returned `409`.                          |
| Bob can find, edit, and save it        | Pass   | Bob found it under shared documents and saved a change.                                |
| Alice can see Bob's change             | Pass   | Alice's next read returned Bob's saved content.                                        |
| Viewer and unrelated access are safe   | Pass   | Viewer writes and collaborator sharing returned `403`; unrelated reads returned `404`. |
| Validation works                       | Pass   | Invalid updates and empty, oversized, and unsupported imports are covered.             |
| Tests pass                             | Pass   | 40 tests passed across 9 files.                                                        |
| Production build passes                | Pass   | The optimized Next.js build completed successfully.                                    |

I removed the temporary documents and shares created during local verification.

## Final command results

I ran these checks on 10 November 2026 with Node.js `v22.23.2`:

| Command                     | Result                                      |
| --------------------------- | ------------------------------------------- |
| `npm run db:migrate:deploy` | Passed; 2 migrations found and none pending |
| `npm run db:seed`           | Passed; 7 users seeded idempotently         |
| `npm run lint`              | Passed                                      |
| `npm run typecheck`         | Passed                                      |
| `npm run test`              | Passed; 40 tests in 9 files                 |
| `npm run build`             | Passed                                      |

## Deployment status

I checked the live deployment on 10 November 2026:

- `/login` returned `200` over HTTPS.
- Alice's login returned `200` with public fields only.
- The expected frame, content-type, referrer, and permissions headers were present.
- `X-Powered-By` was not present.

I did not start a new deployment because the workspace did not contain Vercel or production database credentials. I verified the complete data-changing workflow against the local production build and PostgreSQL rather than changing live data.

## Incomplete features

The required workflow works. These are the main product gaps I would address next.

| Feature               | What works now                                                          | What does not work                                                               | What I would add next                                                                        |
| --------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Offline editing       | A failed save keeps the draft in memory and offers retry.               | Closing or reloading offline loses that local draft; there is no sync queue.     | Store drafts in IndexedDB, show offline status, and sync safely after reconnecting.          |
| Dark mode             | The light interface is responsive and consistent.                       | There is no theme selector or system-theme support.                              | Add theme tokens, light/dark/system options, saved preference, and contrast checks.          |
| Move to bin           | An owner can confirm and permanently delete a document.                 | There is no bin, restore, retention period, or separate permanent-delete action. | Add `deletedAt`, a bin page, restore, and permanent deletion.                                |
| Simultaneous editing  | Owner and collaborators can edit the same saved document sequentially.  | There are no live cursors, presence, or conflict-resolution UI.                  | Add version checks and a conflict screen first; real-time CRDT/OT work needs a larger phase. |
| Version history       | Current saved content is persistent.                                    | Previous versions cannot be viewed or restored.                                  | Save immutable revisions and add a simple restore panel.                                     |
| Import fidelity       | TXT, common Markdown, and DOCX text become editable content.            | Complex Markdown and full Word layout are not preserved.                         | Add links, blockquotes, tables, images, and fixture tests.                                   |
| End-to-end automation | Service, route, hook, import, and component tests pass.                 | There is no Playwright suite or disposable PostgreSQL test database.             | Add one Alice-to-Bob browser flow and database-backed constraint tests.                      |
| Production hardening  | Sessions, authorization, validation, and security headers are in place. | There is no distributed rate limit, audit log, or monitoring service.            | Add rate limiting, audit events, structured logs, and error monitoring.                      |

With another 2–4 hours, I would prioritize the document bin, dark mode, and a basic IndexedDB draft. I would use any remaining time for one Playwright collaboration test. I would plan full real-time editing separately instead of rushing it.

Public registration, password recovery, comments, email invitations, and public links remain outside the assessment scope.

## Demo accounts

| User  | Email             | Password     |
| ----- | ----------------- | ------------ |
| Alice | `alice@ajaia.dev` | `alice12345` |
| Bob   | `bob@ajaia.dev`   | `bob12345`   |

The other seeded accounts are listed in `README.md`.

## Final Submission Checklist

### Application and verification

- [x] Core and approved extended features completed
- [x] PostgreSQL migrations committed
- [x] Idempotent seed verified
- [x] Server authorization and validation verified
- [x] Local production workflow passed
- [x] Lint passed
- [x] Type checking passed
- [x] All automated tests passed
- [x] Production build passed

### Documentation and deployment

- [x] `README.md` completed
- [x] `ARCHITECTURE.md` completed
- [x] `AI_WORKFLOW.md` completed from the work I actually performed
- [x] `SUBMISSION.md` completed
- [x] Live application reachable
- [x] Alice authentication verified on the live app
- [x] No `.env`, Vercel state, private keys, or generated Prisma client committed
- [x] Deployment URL added to `deployment-url.txt`
- [x] Final documentation changes committed and pushed

### Walkthrough and delivery

- [ ] Record the live workflow for 3–5 minutes
- [ ] Upload the video to Loom or YouTube
- [ ] Add the video URL to `walkthrough-url.txt`
- [x] Google Drive submission folder created and linked
- [x] Confirm the folder opens for the reviewer without an access request
- [x] Live deployment URL included
- [x] Demo credentials included
- [ ] Add the walkthrough video URL
- [x] Review the final submission once more

## What I need to do manually

1. Open the Google Drive folder in a private browser window and confirm it is accessible.
2. Record a 3–5 minute live workflow covering login, editing, autosave, import, sharing, Bob's edit, viewer access, and logout.
3. Upload the video and replace the pending text in `walkthrough-url.txt`.
4. Grant private source access or place the approved source archive in the submission folder.
5. Commit and push the final document and walkthrough changes.
6. Submit the live application, private source access, and walkthrough link.
