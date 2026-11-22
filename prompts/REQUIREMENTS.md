# UniPilot AI – Software Requirements Specification

Act as a senior business analyst and software requirements engineer.

Create a detailed `REQUIREMENTS.md` for UniPilot AI.

The document must describe functional requirements, non-functional requirements, user roles, workflows, constraints and acceptance criteria.

## 1. User Roles

Define:
- Student (primary user).
- Application administrator, only if necessary for system maintenance.

Students must have isolated accounts, files, configurations and progress.

## 2. Authentication Requirements

- Student signup.
- Student login.
- Logout.
- Secure password handling.
- Session management.
- Protected application routes.
- Appropriate authentication error messages.

## 3. BYOK Requirements – Mandatory

Every student must configure their own LLM API credentials.

Requirements:
- Provider selection.
- Model selection.
- Secure API key entry.
- Test connection.
- Save configuration.
- Update or replace key.
- Validate provider/model compatibility.
- Handle invalid keys, quota errors, timeouts and provider failures.
- Dynamically route requests using the currently authenticated user's configuration.

Never silently fall back to a developer-owned API key.

Never expose API keys to frontend logs, browser storage or client-visible responses.

## 4. Exam Rescue Agent Requirements

Document requirements for:

A. Exam configuration:
- Subject name.
- Exam date.
- Available study hours.
- Syllabus upload.
- Previous paper upload.
- Additional material upload.

B. Document processing:
- PDF validation.
- Text extraction.
- Multiple document processing.
- Error reporting.
- Processing status.

C. Topic analysis:
- Topic identification.
- Importance ranking.
- Difficulty assessment.
- Previous-paper frequency.
- Evidence references.
- Confidence or uncertainty indicators.

D. Study plan:
- Personalized timetable.
- Daily targets.
- Estimated duration.
- Completion tracking.
- Plan regeneration.

E. Assessment:
- MCQ generation.
- Answer submission.
- Answer evaluation.
- Explanations.
- Weak-topic identification.
- Revision plan generation.

## 5. Lecture-to-Learning Agent Requirements

Document support for:
- Multiple audio uploads.
- Multiple video uploads.
- Multiple PDFs.
- Multiple PPT/PPTX files.
- Supported live recording.
- Optional supported video URL processing.

Document:
- Upload validation.
- File size limits to be configurable.
- Processing progress.
- Transcription.
- Text and slide extraction.
- Combined source analysis.
- Source attribution.

Generated materials:
- Smart Notes.
- Summary.
- Flashcards.
- MCQs.
- Diagrams.
- Viva questions.
- Knowledge evaluation.
- Weak-topic recommendations.

## 6. Learning Evaluation Requirements

- Students can attempt questions.
- System evaluates responses.
- Evaluation must be grounded in available source content.
- Feedback should explain mistakes.
- Scores and weak areas must be recorded.
- Revision recommendations should use past performance.

## 7. Image Generation Requirements

- Shared optional image-generation capability.
- Both agents can request suitable illustrations or diagrams.
- Integration must be configurable.
- Image-generation failures must not block normal learning workflows.
- Clearly distinguish generated illustrations from factual diagrams.

## 8. Non-Functional Requirements

Include:
- Security.
- Privacy.
- Reliability.
- Performance.
- Scalability.
- Maintainability.
- Accessibility.
- Usability.
- Data isolation.
- Error recovery.

## 9. Acceptance Criteria

Write testable acceptance criteria for every major feature.

Use unique requirement IDs such as:
- AUTH-001.
- BYOK-001.
- EXAM-001.
- LECTURE-001.
- SECURITY-001.

## 10. Scope Restrictions

Do not add attendance management, notice management or unrelated features.

Do not claim a feature is supported unless its implementation is technically feasible and documented.

Create only `REQUIREMENTS.md`. Do not create source code.