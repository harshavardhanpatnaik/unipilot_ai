# UniPilot AI – Software Testing Plan

Act as a senior QA engineer and software test architect.

Create a comprehensive TEST_PLAN.md.

Read and follow all relevant project documentation:
- PROJECT.md
- REQUIREMENTS.md
- ARCHITECTURE.md
- TECH_STACK.md
- DATABASE_SCHEMA.md
- API_DOCUMENTATION.md
- SECURITY.md
- AI_AGENT_DESIGN.md
- IMPLEMENTATION_RULES.md
- ERROR_HANDLING.md
- DEVELOPMENT_ROADMAP.md

## 1. Testing Strategy

Define:
- Unit testing.
- Integration testing.
- API testing.
- Frontend component testing.
- End-to-end testing.
- Database testing.
- AI workflow testing.
- Security testing.
- Regression testing.

Recommend compatible testing tools based on TECH_STACK.md.

## 2. Authentication Testing

Test:
- Student signup.
- Duplicate email handling.
- Login.
- Invalid password.
- Logout.
- Protected routes.
- Expired session.
- Unauthorized access.

## 3. BYOK Testing – Critical

Test the following:

- Saving an OpenRouter configuration.
- Saving a Gemini configuration.
- Saving a Groq configuration.
- Selecting a model.
- Testing valid API keys.
- Testing invalid API keys.
- Missing API configuration.
- Unsupported model.
- Provider timeout.
- Provider quota exhaustion.
- Updating a provider configuration.
- Deleting a configuration.
- Switching between providers.

### Cross-User Isolation Tests

Create two test students: Student A and Student B.

Verify:
- Student A can use only Student A's API configuration.
- Student B can use only Student B's API configuration.
- Student A cannot retrieve Student B's key or configuration.
- Student B cannot retrieve Student A's key or configuration.
- No API key appears in frontend responses.
- No API key appears in logs.
- No shared developer API key is used as fallback.

## 4. Exam Rescue Agent Testing

Test:
- Exam input validation.
- Syllabus upload.
- Previous paper upload.
- Multiple document processing.
- Topic extraction.
- Evidence-based frequency calculation.
- Topic importance ranking.
- Study timetable generation.
- Timetable regeneration.
- MCQ generation.
- Answer evaluation.
- Weak-topic identification.
- Revision recommendations.

Include empty, invalid and corrupted input cases.

## 5. Lecture-to-Learning Agent Testing

Test:
- Multiple audio uploads.
- Video upload.
- PDF upload.
- PPT/PPTX upload.
- Unsupported formats.
- Corrupted files.
- Audio transcription.
- Video audio extraction.
- PDF text extraction.
- PPT text extraction.
- Combined content processing.
- Source attribution.
- Smart Notes generation.
- Summary generation.
- Flashcards.
- MCQs.
- Viva questions.
- Knowledge evaluation.

## 6. AI Workflow Testing

Test:
- Missing LLM configuration.
- Invalid provider credentials.
- Model response timeout.
- Invalid structured output.
- Workflow interruption.
- Retry behaviour.
- Large input.
- Empty extracted context.
- Prompt injection attempts in uploaded files.
- Unsupported factual claims.

## 7. File and Database Testing

Test:
- File ownership.
- File access restrictions.
- File size limits.
- File type validation.
- Storage failure.
- Database validation.
- User-level record isolation.
- Deletion and cleanup.

## 8. UI/UX Testing

Verify:
- Multi-colour design consistency.
- Cobalt, Tangerine and Cloud White usage.
- No green theme.
- Sidebar consistency.
- Navigation.
- Form validation.
- Loading indicators.
- Empty states.
- Error messages.
- Responsive layout.
- Accessibility and readability.

## 9. Test Case Format

Use a consistent table:

- Test Case ID.
- Module.
- Scenario.
- Preconditions.
- Test Steps.
- Expected Result.
- Actual Result.
- Status.

Create unique test IDs.

## 10. Acceptance Criteria

Define what must pass before each phase can be considered complete.

Critical security and BYOK isolation failures must block release.

## 11. Test Reporting

Define how test results, failures, unresolved bugs and regression status are recorded.

Do not claim any tests have passed merely because test cases are documented.

Create only TEST_PLAN.md. Do not write test code.