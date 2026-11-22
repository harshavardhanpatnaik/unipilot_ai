# TASK 01 — Lecture-to-Learning File Upload Reliability

First read the updated report:

`error_fixing_prompts/TASK_00_PROJECT_AUDIT_REPORT.md`

Use its Verified Findings section as the implementation reference.

Fix only the Lecture-to-Learning file-upload and persistence functionality.

### Investigate

- Session creation.
- File upload API.
- Multer or existing upload middleware.
- File validation.
- File storage.
- MongoDB file/session references.
- User ownership validation.
- Frontend upload state.
- Uploaded file listing.
- File deletion.
- Multiple-file upload.

### Requirements

1. Support all currently intended file formats.
2. Support multiple files in one learning session.
3. Associate every uploaded file with the correct session and authenticated user.
4. Persist file metadata correctly.
5. Display the actual uploaded file count.
6. Display filename, format and file size.
7. Handle invalid file types and oversized files.
8. Prevent duplicate file records.
9. Ensure deleting a file updates the database and frontend.
10. Refreshing or reopening a session must preserve uploaded files.

Verify PDF, PPTX, PPT, audio and video handling without removing existing supported functionality.

### Important implementation rules

- Reuse existing upload services and models.
- Do not create duplicate services.
- Do not rename working files unnecessarily.
- Do not modify the LangGraph content-generation workflow.
- Do not modify Smart Notes, Flashcards, Viva or MCQ functionality.
- Preserve authentication and user isolation.
- Do not delete existing user data.
- Handle the existing EADDRINUSE port conflict separately; do not change application ports without justification.

### Testing

Add or update relevant tests for:

- Single-file upload.
- Multiple-file upload.
- Unsupported formats.
- File-size limits.
- Session association.
- User ownership.
- Duplicate upload prevention.
- File deletion.
- Persistence after page refresh.

Run relevant backend tests and frontend build.

Update:
- `prompts/PROGRESS.md`
- `prompts/CHANGELOG.md`
- Relevant API documentation.

### Final report

Provide:
1. Root causes.
2. Files modified.
3. Database changes.
4. API changes.
5. Tests and actual results.
6. Manual testing instructions.
7. Remaining issues.

Do not begin TASK 02.

STOP and wait for my approval.