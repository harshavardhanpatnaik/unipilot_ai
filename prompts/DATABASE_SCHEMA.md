# UniPilot AI – Database Schema and Data Model

Act as a senior MongoDB database architect.

Create a detailed DATABASE_SCHEMA.md for UniPilot AI using MongoDB and Mongoose.

IMPORTANT: Read PROJECT.md, REQUIREMENTS.md, ARCHITECTURE.md, API_DOCUMENTATION.md and SECURITY.md before designing the schema. Follow their requirements. Do not invent unrelated modules.

## 1. Database Design Principles

- Use MongoDB collections with clear responsibilities.
- Use Mongoose schemas.
- Maintain strict user-level data isolation.
- Avoid unnecessary duplication.
- Define indexes for frequently queried fields.
- Use references or embedded documents appropriately.
- Include timestamps where useful.
- Validate all important fields.

## 2. Required Collections

Design schemas for:

### A. Users
Fields:
- Name.
- Email.
- Password hash.
- Account status.
- Created date.
- Updated date.

Email must be unique. Never store plaintext passwords.

### B. LLM Configurations
Fields:
- User ID.
- Provider ID.
- Selected model.
- Encrypted API key.
- Encryption metadata required for decryption.
- Connection status.
- Last tested timestamp.
- Created date.
- Updated date.

Requirements:
- One student's configuration must never be accessible to another student.
- Never store plaintext API keys.
- Never expose encrypted credentials through normal frontend API responses.
- Support configuration updates and deletion.
- Allow a student to change providers and models.

### C. Subjects
Fields:
- User ID.
- Subject name.
- Description.
- Academic metadata.
- Created date.

### D. Study Plans
Fields:
- User ID.
- Subject ID.
- Exam date.
- Daily available study hours.
- Uploaded material references.
- Topic analysis reference.
- Timetable.
- Overall progress.
- Plan status.

### E. Uploaded Materials
Fields:
- User ID.
- Subject or learning session reference.
- Original filename.
- Stored filename or storage key.
- File type.
- MIME type.
- File size.
- Processing status.
- Storage location reference.
- Created date.

Do not store large file binaries directly in ordinary MongoDB documents unless an explicitly justified storage design requires it.

### F. Topic Analysis
Fields:
- Study plan ID.
- User ID.
- Topic name.
- Importance.
- Difficulty.
- Previous paper frequency.
- Evidence references.
- Confidence.
- AI-generated insights.

Do not store unsupported topic frequencies as verified facts.

### G. Timetables
Fields:
- Study plan ID.
- User ID.
- Scheduled date.
- Topic.
- Estimated duration.
- Completion status.
- Completion timestamp.

### H. Learning Sessions
Fields:
- User ID.
- Session title.
- Uploaded material references.
- Processing status.
- Extracted content references.
- Source attribution.
- Created date.

### I. Generated Learning Content
Fields:
- User ID.
- Learning session ID.
- Content type.
- Content data.
- Source references.
- Model metadata.
- Generation timestamp.

Support notes, summaries, flashcards, MCQs, viva questions and diagrams.

### J. Assessments
Fields:
- User ID.
- Subject or learning session reference.
- Questions.
- Student answers.
- Correct answers.
- Scores.
- Feedback.
- Topic-wise performance.

### K. Learning Progress
Fields:
- User ID.
- Subject ID.
- Topic.
- Completion percentage.
- Assessment performance.
- Weakness indicators.
- Updated timestamp.

### L. Academic Conversations (User Interaction Workspace)
Fields:
- User ID (ref: `User`, required, indexed).
- Title (String, default: `'New Conversation'`).
- Context Type (`general`, `subject`, `session`, default: `'general'`).
- Subject ID (ref: `Subject`, optional).
- Session ID (ref: `LearningSession`, optional).
- Messages array:
  - Role (`student`, `assistant`, `system`).
  - Content (String, required).
  - Sources array:
    - Source Type (`session_material`, `subject_doc`, `general`).
    - Title (String).
    - Filename (String).
    - Page (Number, optional).
    - Snippet (String, optional).
  - Feedback (`helpful`, `unhelpful`, `none`).
  - Feedback Notes (String, optional).
  - Created Date (Timestamp).
- Created Date & Updated Date (Timestamps).

Strict isolation: Each query filters by `{ _id: id, userId: req.user._id }`.

### M. Image Generation Jobs (Playwright Human-in-the-Loop)
Fields:
- User ID (ref: `User`, required, indexed).
- Session ID (ref: `LearningSession`, optional).
- Prompt (String, required).
- Aspect Ratio (`16:9`, `1:1`, `4:3`, default: `'16:9'`).
- Style (`technical`, `academic`, `schematic`, `photorealistic`, default: `'technical'`).
- Status (`preparing`, `waiting_browser`, `waiting_verification`, `waiting_approval`, `generating`, `completed`, `failed`, `cancelled`).
- Verification Screenshot (String, base64 or storage URI, optional).
- Verification Type (`none`, `2fa`, `captcha`, `login_prompt`, default: `'none'`).
- Human Approved (Boolean, default: `false`).
- Image URL (String, optional).
- Image Format (`png`, `jpeg`, `svg`, `mermaid`, default: `'png'`).
- Error Message (String, optional).
- Created Date & Updated Date (Timestamps).

Security: Never stores Google passwords or session cookies. Pauses at `waiting_approval` upon detecting 2FA or CAPTCHA challenges.

### N. Google Flow Sessions (Phase 3)
Collection: `googleflowsessions`
Fields:
- `userId` (ObjectId, ref: `User`, required, unique index).
- `status` (String, enum: `['disconnected', 'connecting', 'connected', 'expired', 'error']`, default: `'disconnected'`, indexed).
- `accountEmail` (String, optional, lowercase, trimmed).
- `encryptedSessionData` (String, hex ciphertext of serialized storageState, `select: false`).
- `encryptionIv` (String, 24 hex chars / 12 bytes IV, `select: false`).
- `encryptionAuthTag` (String, 32 hex chars / 16 bytes GCM auth tag, `select: false`).
- `connectedAt` (Date, optional).
- `lastVerifiedAt` (Date, optional).
- `expiresAt` (Date, optional).
- `lastErrorCode` (String, optional safe error code).
- `createdAt` & `updatedAt` (Timestamps).

Security: Unique index on `userId` enforces single session record per student. Never stores Google passwords. Session data is encrypted at rest using AES-256-GCM. Secret fields (`encryptedSessionData`, `encryptionIv`, `encryptionAuthTag`) are excluded by default (`select: false`) and never sent across the network. Disconnect operation zeroes out all credentials and resets status.

## 3. Relationships

Explain the relationships between all collections.

Include Mermaid ER-style diagrams or relationship diagrams.

## 4. Indexing Strategy

Define indexes for:
- Unique user email.
- User-specific records.
- Study plan retrieval.
- Learning session retrieval.
- Uploaded material lookup.
- Assessment history.
- Progress queries.

Avoid unnecessary indexes.

## 5. Data Validation

Document:
- Required fields.
- Allowed values.
- Field types.
- Validation rules.
- Default values.
- Referential integrity checks.

## 6. Data Isolation

Every user-owned query must include authenticated user ownership checks.

Never rely only on an object ID supplied by the frontend.

## 7. Retention and Deletion

Explain safe deletion and cleanup for:
- User accounts.
- Uploaded files.
- Study plans.
- Learning sessions.
- Provider configurations.
- Generated content.

Create only DATABASE_SCHEMA.md. Do not create Mongoose models or application code.