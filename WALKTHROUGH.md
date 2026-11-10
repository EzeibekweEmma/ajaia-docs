# Ajaia Docs Walkthrough Script

Target length: 4–6 minutes. Record the live deployment at `https://ajaia-docs-seven-roan.vercel.app` and keep the browser address visible at the beginning.

## Before recording

- Confirm Alice and Bob can log in.
- Close unrelated browser tabs and hide personal notifications.
- Prepare a small UTF-8 `.txt` file under 1 MB with two or three paragraphs.
- Use a new document so the walkthrough does not depend on existing data.
- Confirm the recording captures both the browser and spoken narration.

## Recording sequence

1. **Introduction — 20 seconds**
   - Show the live URL and login screen.
   - State that Ajaia Docs uses Next.js, Tiptap, Prisma, and PostgreSQL.

2. **Authentication and dashboard — 30 seconds**
   - Select Alice's demo account and sign in.
   - Point out owned/shared sections, document previews, create, and import actions.

3. **Create and edit — 60 seconds**
   - Create a blank document.
   - Rename it.
   - Add a heading, paragraph, bold, italic, underline, bullet list, and numbered list.
   - Pause briefly to show Unsaved -> Saving -> Saved.
   - Refresh and show that title and formatting persist.

4. **Import — 30 seconds**
   - Return to the dashboard and import the prepared `.txt` file.
   - Show that the filename became the title and line breaks became editable paragraphs.

5. **Sharing and collaboration — 90 seconds**
   - Open Share from either the card menu or editor.
   - Search for Bob, choose Editor, and grant access.
   - Log out, log in as Bob, and show the document under Shared with me.
   - Open it, make a visible edit, and wait for Saved.
   - Log back in as Alice and show Bob's persisted change.

6. **Permissions — 45 seconds**
   - Change another user to Viewer and show the view-only editor state.
   - As Alice, show role change and Remove access.
   - Mention that collaborators cannot share because permissions are enforced by the API.
   - Optionally show the ownership-transfer confirmation without completing it.

7. **Quality and close — 30 seconds**
   - Briefly show the repository documentation or terminal results: 40 tests, lint pass, and production build pass.
   - State the known limitation: sequential collaboration rather than live cursors or real-time co-editing.
   - End on the dashboard or editor.

## After recording

- Verify the video has audible narration and no exposed secrets.
- Upload it with reviewer-visible permissions.
- Replace `PENDING` in `walkthrough-url.txt` with the public video URL.
- Update the final checklist in `SUBMISSION.md`, commit, and push.
