# ERROR 03 — LECTURE-TO-LEARNING QUALITY, WORKFLOW RELIABILITY & USER INTERACTION

## 1. PROJECT CONTEXT

Project: UniPilot AI — Your Academic AI Partner.

This is an existing application. Do not create a new application or replace the current architecture.

Before implementation, read:

- All documentation inside `prompts/`
- Existing `phase_prompts/`
- Previous error-fixing prompts
- `prompts/PROGRESS.md`
- `prompts/CHANGELOG.md`
- Existing frontend and backend source code
- Existing Lecture-to-Learning workflow and AI infrastructure

Existing stack:
- React
- Node.js
- Express
- MongoDB
- LangChain.js
- LangGraph.js
- Existing BYOK provider integration
- Existing authentication and user-specific data isolation

Preserve the working Exam Rescue Agent.

The user has successfully tested OpenRouter integration previously. Do not replace the existing provider configuration or introduce developer-owned API keys.

## 2. EXECUTION RULES

1. Inspect the actual implementation before changing anything.
2. Identify root causes, not just visible symptoms.
3. Preserve existing working features.
4. Reuse existing services, models, APIs and shared infrastructure.
5. No mock AI responses or hardcoded generated content.
6. No fake successful workflow statuses.
7. No silent provider fallback.
8. Do not expose API keys, passwords, session cookies or authentication tokens.
9. Do not unnecessarily introduce new dependencies.
10. Do not implement the final UI redesign in this task.
11. Keep the existing UI styling temporarily.
12. Run regression tests after every major change.
13. Do not begin the next phase without reporting actual results.

---

# PART A — REGENERATE RESOURCES WORKFLOW ERROR

## 3. INVESTIGATE THE 15-SECOND TIMEOUT

Current observed error:

`Action Error: timeout of 15000ms exceeded`

It appears when the user clicks Regenerate Resources in Lecture-to-Learning.

Investigate the complete request lifecycle:

- Frontend regenerate button and event handler.
- API client timeout configuration.
- Backend route and controller.
- Lecture-to-Learning service.
- LangGraph execution.
- LLM provider request.
- Structured output parsing.
- MongoDB persistence.
- Workflow execution tracker.

Determine exactly where the timeout originates.

Do not assume that the frontend timeout is the only issue.

Check whether:
- The workflow is still processing after the frontend stops waiting.
- The same generation request is accidentally triggered multiple times.
- The frontend is waiting for a response that has already failed.
- The backend is blocked waiting for an LLM response.
- A workflow node is retrying unnecessarily.
- Structured output parsing is taking excessive time.
- The execution tracker incorrectly reports success after failure.
- Partial resources are being saved when the workflow fails.

## 4. IMPLEMENT RELIABLE LONG-RUNNING EXECUTION

Choose an architecture compatible with the existing project.

For lengthy AI processing, consider an asynchronous execution model:

1. User requests resource generation.
2. Backend creates an execution record.
3. API returns an execution ID.
4. Frontend displays processing status.
5. Backend executes the workflow.
6. Frontend retrieves progress through polling or an existing real-time mechanism.
7. Generated resources are persisted.
8. Frontend displays completed resources.

Use the existing execution tracker if appropriate.

Required statuses:

- pending
- running
- completed
- failed

Requirements:

- Accurate workflow status.
- Meaningful progress information.
- No false success state.
- Clear failure reason.
- Retry support.
- Duplicate-request protection.
- Correct cancellation behaviour if supported.
- Safe persistence of completed outputs.
- No loss of existing session data.

Do not implement an unnecessary job queue if the existing architecture can handle the requirement reliably.

---

# PART B — SMART NOTES QUALITY

## 5. REDESIGN THE ACTUAL AI OUTPUT STRUCTURE

Current problem:

The Smart Notes page displays extracted source text in a long, poorly structured format.

This is not acceptable as an academic study resource.

The purpose is to help students understand concepts and prepare for university examinations.

Inspect the extraction, context-building, prompting, structured parsing, persistence and rendering pipeline.

Separate these responsibilities:

1. Original source extraction.
2. Source understanding.
3. Concept identification.
4. Structured note generation.
5. Source attribution.
6. Frontend presentation.

Extracted text must remain available as source material, but must not be presented as the final Smart Notes output.

## 6. REQUIRED SMART NOTES FORMAT

Generate structured, readable study notes with the following sections whenever supported by the source:

### A. Topic Overview
- Topic name.
- Simple introduction.
- Why the concept matters.
- Learning objectives.

### B. Detailed Explanation
- Explain concepts in a logical sequence.
- Use meaningful headings and subheadings.
- Explain technical terminology.
- Explain how and why a concept works.
- Include relevant examples.

### C. Important Definitions
- Definition.
- Explanation in simple language.
- Important technical terms.

### D. Working Principles
- Step-by-step explanation.
- Processes and mechanisms.
- Relevant formulas or rules when present in the source.

### E. Examples
- Practical examples.
- Academic examples.
- Worked examples when appropriate.

### F. Comparison Tables
Where the material supports comparison, include structured tables.

### G. Diagrams and Visual Explanation
- Include relevant diagrams.
- Explain diagram components.
- Preserve relationships between concepts.

### H. Important Examination Points
- Key concepts.
- Important differences.
- Short-answer preparation.
- Long-answer preparation.

### I. Quick Revision
- Essential points.
- Key terminology.
- Important relationships.

### J. Source References
- Original filename.
- Page number.
- Slide number.
- Timestamp where available.

IMPORTANT:
Do not invent facts, formulas, page numbers or source references.

Use the uploaded material as the primary evidence. Clearly identify additional explanations that are not explicitly available in the source, if external knowledge is enabled.

Notes should be detailed enough to understand and write university examination answers. Avoid both extremely short summaries and unnecessary filler.

The output must use a structured schema, not an unstructured text dump.

---

# PART C — FLASHCARDS QUALITY

## 7. IMPROVE FLASHCARD GENERATION

Current problem:

Flashcards contain extremely short, single-line questions and answers with insufficient learning value.

Implement meaningful educational flashcards.

Each card should contain:

- Clear question.
- Complete answer.
- Explanation where necessary.
- Relevant example when useful.
- Topic association.
- Difficulty.
- Source reference.

Support different question styles:

1. Definition cards.
2. Concept understanding cards.
3. Why/how questions.
4. Difference/comparison cards.
5. Application-based questions.
6. Process and sequence cards.
7. Formula or technical-term cards.
8. Scenario-based questions.

Example of expected quality:

Front:
"Why is synthetic data useful in computer vision? Explain its role in model training."

Back:
"Synthetic data is artificially generated visual data used to supplement real-world datasets. It can increase training-data diversity, provide controlled scenarios and help create examples that are difficult or expensive to collect in the real world. Its usefulness depends on how closely the generated data represents the target environment."

This is an example of the expected detail level, not content to hardcode.

Requirements:

- Avoid meaningless one-line cards.
- Avoid repeating the same question.
- Maintain factual accuracy.
- Use the actual uploaded source.
- Provide a useful number of cards based on source size.
- Support topic and difficulty filtering.
- Make cards readable on desktop and mobile.
- Preserve previous cards when regenerating selected sections unless the user explicitly requests replacement.

Add appropriate controls:
- Generate more cards.
- Regenerate cards.
- Filter by topic.
- Filter by difficulty.
- Shuffle.
- Navigate previous/next.
- Reveal answers.
- Mark cards as known or needs revision.
- Track learning progress.

---

# PART D — VIVA SIMULATOR

## 8. IMPROVE VIVA QUESTION GENERATION

Current problem:

The Viva Simulator provides limited options and does not provide sufficient control over question generation.

Implement a proper question-generation interface.

Before generating questions, allow the student to configure:

- Topic or entire uploaded material.
- Number of questions.
- Difficulty: Easy, Medium, Hard, Mixed.
- Question style: Definition, Conceptual, Why/How, Application, Scenario-based.
- Include answers: Yes/No.
- Include explanation: Yes/No.

Question counts should support:
- 5
- 10
- 15
- 20
- Custom count

Provide:

1. Generate Questions.
2. Generate More Questions.
3. Regenerate Selected Questions.
4. Regenerate Entire Set.
5. Show/Hide Model Answers.
6. Explain the Answer.
7. Mark as Easy/Medium/Hard.
8. Topic-wise filtering.
9. Start Viva Practice.
10. Submit Student Answer.
11. Evaluate Student Answer.
12. Show Score and Feedback.
13. Identify Weak Topics.
14. Recommend Follow-up Questions.

A viva practice session should feel like an actual university oral examination.

Do not merely display static question lists.

When evaluating answers:
- Check conceptual correctness.
- Identify missing key points.
- Explain mistakes.
- Provide a model answer.
- Give constructive feedback.
- Do not reward unrelated or incorrect content.

Maintain the existing session and source attribution.

---

# PART E — MCQ EVALUATION

## 9. REMOVE THE FIXED FIVE-QUESTION LIMIT

Current problem:

Clicking Start Diagnostic Test always generates only five questions.

Students must be able to control the assessment size.

Add a configuration interface before starting the test.

Question count options:

- 5 Questions
- 10 Questions
- 15 Questions
- 20 Questions
- Custom Number

Also support:

- Topic selection.
- Difficulty selection.
- Easy.
- Medium.
- Hard.
- Mixed difficulty.
- Time limit where supported.
- Negative marking configuration only if genuinely implemented.
- Shuffle questions.
- Shuffle options.
- Start Test.

After submission, show:

- Total questions.
- Correct answers.
- Incorrect answers.
- Unanswered questions.
- Score.
- Percentage.
- Topic-wise performance.
- Difficulty-wise performance.
- Explanations for incorrect answers.
- Weak topics.
- Recommended revision.
- Retry incorrect questions.
- Generate another test.

The question count selected by the student must be honoured by the backend.

Do not just change the frontend label while the backend continues generating five questions.

Validate the requested count and ensure the generated assessment contains the expected number of unique questions.

If the source material cannot support the requested number, clearly communicate the limitation instead of fabricating questions.

---

# PART F — ARCHITECTURE DIAGRAM

## 10. FIX EMPTY ARCHITECTURE DIAGRAM

Current problem:

The Architecture Diagram tab displays an empty diagram area.

Inspect:

- AI diagram generation prompt.
- LangGraph output.
- Mermaid syntax generation.
- Backend response structure.
- Diagram persistence.
- Frontend Mermaid renderer.
- Error handling.

Requirements:

1. Generate an actual conceptual architecture diagram from the uploaded learning material.
2. Use meaningful nodes and relationships.
3. Generate valid Mermaid syntax.
4. Validate syntax before rendering.
5. Render the actual diagram in the UI.
6. Support zoom and readable presentation.
7. Support fullscreen viewing if practical.
8. Provide a source/code view.
9. Provide retry and regeneration controls.

If the source contains no architecture-related concept, generate an appropriate concept map only when supported by the material.

Never display a blank diagram while claiming generation succeeded.

If rendering fails, show a useful error and preserve the generated source for debugging.

Do not hardcode a sample diagram as the final output.

---

# PART G — NEW USER INTERACTION WORKSPACE

## 11. CREATE A SEPARATE USER INTERACTION OPTION

The application currently has two major academic AI workspaces:

1. Exam Rescue.
2. Lecture-to-Learning.

Add a third major workspace:

**User Interaction — Your AI Academic Assistant**

This should be a separate navigation option and a dedicated workspace, not just another tab inside Lecture-to-Learning.

Purpose:

Students should be able to ask questions directly and receive useful AI answers.

Examples:

- Explain a topic from my uploaded lecture.
- Explain a difficult concept in simple language.
- Compare two concepts.
- Give a real-world example.
- Explain a formula step by step.
- Help me understand a diagram.
- Generate an image for a topic.
- Ask follow-up questions.
- Ask questions about previously uploaded study materials.

## 12. USER INTERACTION FUNCTIONAL REQUIREMENTS

Implement:

### A. Conversation Interface
- New conversation.
- Conversation history.
- Rename conversation.
- Delete conversation with confirmation.
- Clear conversation with confirmation.
- Message input.
- Send button.
- Enter to send.
- Shift + Enter for new line.
- Loading and streaming states if supported.
- Retry failed response.
- Copy answer.
- Useful error messages.

### B. Academic Context
Allow the user to choose:

- General academic question.
- Ask about a specific subject.
- Ask about a specific Lecture-to-Learning session.
- Ask about uploaded documents.
- Ask about a particular topic.

Use authenticated user's own uploaded data only.

### C. Grounded Answers

When the student asks a question about uploaded materials:

- Retrieve relevant source content.
- Answer using the available evidence.
- Include filename and page/slide/timestamp references where available.
- Clearly distinguish source-derived content from additional explanation.
- State when the source does not contain the answer.
- Do not fabricate citations.

Allow follow-up questions while retaining the correct conversation context.

### D. Conversation Controls

Provide:
- New Chat.
- Recent Chats.
- Regenerate Answer.
- Stop Generation where supported.
- Copy Response.
- Helpful/Not Helpful feedback.
- Attach Material.
- Select Subject.
- Select Learning Session.

Use the existing authenticated user model and secure database persistence.

Conversations must be isolated by user.

Do not expose another student's conversations or uploaded material.

---

# PART H — GOOGLE FLOW IMAGE GENERATION THROUGH PLAYWRIGHT

## 13. IMAGE GENERATION CAPABILITY

The user wants to request image generation directly through User Interaction.

Example:

"Generate an image explaining the working principle of a CNN."

The system should identify that this is an image-generation request and initiate an image-generation workflow.

Preferred external tool:
Google Flow through Playwright browser automation, subject to the service's access rules and technical feasibility.

Also retain the previously discussed ChatGPT image-generation option as a possible alternative only when it is actually configured and available.

Do not falsely claim that image generation succeeded.

## 14. PLAYWRIGHT WORKFLOW

Design a dedicated, isolated browser automation service.

Suggested logical workflow:

1. Receive image-generation request.
2. Extract the user's image prompt.
3. Show the interpreted prompt to the user.
4. Ask for confirmation before submitting an external generation request.
5. Launch or access the approved browser session.
6. Navigate to Google Flow.
7. Check authentication state.
8. If authenticated, continue.
9. If not authenticated, request user-controlled login.
10. Allow the user to complete login directly.
11. Detect whether two-step verification is required.
12. Pause automation safely.
13. Capture the relevant browser screenshot.
14. Display the screenshot and verification status inside User Interaction.
15. Ask the user to complete or approve the required action.
16. Resume only after explicit user confirmation.
17. Continue the image-generation workflow.
18. Enter the approved prompt.
19. Start generation.
20. Wait for actual completion.
21. Identify the generated image.
22. Download the generated image when permitted.
23. Validate the downloaded file.
24. Store the image securely.
25. Display the generated image in the conversation.
26. Allow the user to regenerate or create another image.

## 15. TWO-STEP VERIFICATION AND HUMAN APPROVAL

This is a critical requirement.

When Google requests two-step verification:

- Stop automated actions.
- Do not attempt to bypass two-step verification.
- Do not bypass CAPTCHA or other security challenges.
- Capture a screenshot only when permitted and safe.
- Display the screenshot or clear instructions in the User Interaction workspace.
- Show an explicit pending approval state.
- Ask the user to complete the verification using the legitimate Google authentication interface.
- Resume only after the user explicitly confirms completion.
- Re-check authentication state before continuing.

Do not automatically approve security prompts.

Do not automate the entry of OTP codes or bypass device approval.

If a Google security challenge cannot be safely automated, provide a clear manual continuation step.

## 16. CREDENTIAL AND SESSION SECURITY

Never:
- Store Google passwords in MongoDB.
- Log passwords.
- expose cookies or authentication tokens to React.
- return browser session secrets through APIs.
- share one user's browser session with another user.
- allow one user's Playwright process to control another user's session.

Prefer user-controlled authentication and isolated browser contexts.

If persistent sessions are necessary, investigate a secure, user-specific session strategy. Do not implement insecure cookie copying or plain-text credential storage.

Require explicit user authorization before accessing external accounts.

Use proper process isolation, cleanup and access control.

Respect Google Flow's current access rules and technical restrictions. Do not assume unlimited generations or unrestricted automation.

If Google Flow does not permit the proposed automation, report the actual restriction and provide a supported alternative design rather than bypassing controls.

## 17. BROWSER AUTOMATION STATUS UI

Inside User Interaction, show meaningful statuses:

- Preparing request.
- Waiting for browser.
- Login required.
- Waiting for user verification.
- Waiting for user approval.
- Generating image.
- Downloading image.
- Completed.
- Failed.

For approval-required states:

- Display the screenshot or instructions.
- Explain what the user must do.
- Provide Continue/Approve and Cancel controls.
- Never resume without the required explicit user action.

The backend must independently validate the user's authorization and the approval request. Do not trust a frontend-only approval flag.

## 18. IMAGE OUTPUT MANAGEMENT

Support:

- Preview generated image.
- Display image in conversation.
- Download image.
- Regenerate image.
- Generate another image.
- Preserve prompt history.
- Link image to its originating conversation.

Validate file type and size.

Prevent arbitrary file downloads and path traversal.

Do not expose server file paths or browser profile data.

---

# PART I — SHARED AI AND ARCHITECTURE REQUIREMENTS

## 19. REUSE EXISTING AI INFRASTRUCTURE

Inspect and reuse:

- Existing BYOK configuration.
- LLM factory.
- Prompt templates.
- Structured output parser.
- Context manager.
- Source attribution.
- Workflow state.
- Workflow execution tracker.
- Existing error handler.

All academic AI features must use the authenticated user's configured provider and model.

No developer-owned shared API keys.

No silent fallback.

If the user's configured provider is unavailable, show a clear error.

For Playwright-based Google Flow, treat browser authentication as a separate external-service integration, not as an LLM API key.

Do not unnecessarily introduce a Python microservice. Preserve the current Node.js architecture unless an explicit technical limitation is demonstrated and documented.

## 20. DATABASE AND API DESIGN

Inspect existing schemas before adding new ones.

For new User Interaction features, design secure data models and APIs for:

- Conversations.
- Messages.
- Conversation context.
- Image-generation jobs.
- Browser automation jobs.
- Approval requests.
- Generated image metadata.

Use appropriate user ownership, indexes, timestamps and status validation.

Do not store sensitive browser credentials or authentication secrets in ordinary application documents.

Do not duplicate existing session or generated-content models.

---

# PART J — TESTING AND VALIDATION

## 21. AUTOMATED TESTS

Add or update tests for:

### Lecture-to-Learning
- Resource regeneration.
- Long-running workflow handling.
- Timeout and retry handling.
- Smart Notes structure.
- Flashcard quality schema.
- Viva question counts.
- Viva answer evaluation.
- MCQ counts: 5, 10, 15, 20 and custom.
- MCQ scoring.
- Architecture diagram generation.
- Mermaid syntax validation.
- Diagram rendering failure handling.
- Source attribution.
- Persistence.
- User isolation.

### User Interaction
- Create conversation.
- Send message.
- Retrieve conversation history.
- Follow-up question context.
- Source-grounded answers.
- Conversation isolation.
- Retry and error handling.

### Image Generation
- Prompt confirmation.
- Job creation.
- Browser session isolation.
- Authentication-required state.
- Two-step verification pending state.
- Screenshot retrieval permissions.
- Approval validation.
- Cancel action.
- Generation status transitions.
- Download validation.
- Failure recovery.
- Cross-user access prevention.

### Regression
- Authentication.
- BYOK.
- Exam Rescue.
- Existing Lecture-to-Learning uploads.
- Existing generated resources.
- Existing user data.

Do not replace real integration tests with mocks and then claim that external integration works.

---

# PART K — MANUAL REAL-WORLD VERIFICATION

## 22. TEST USING REAL USER CONFIGURATION

Use the actual configured provider and model from the authenticated user's BYOK settings.

Test with a real uploaded PPTX/PDF and verify:

1. Regenerate Resources works without a premature timeout.
2. Smart Notes contain structured academic explanations.
3. Flashcards have meaningful questions and answers.
4. Viva supports generating more questions and different counts.
5. MCQ count selection works for 5, 10, 15 and 20.
6. Evaluation scores and explanations are correct.
7. Architecture diagrams render visibly.
8. Generated outputs persist after page reload.
9. User Interaction answers a question about uploaded source material with correct attribution.
10. Errors are displayed accurately.

For Google Flow:
- Test only with a user-authorized account.
- Verify actual login and approval states.
- Do not claim successful image generation unless the image is actually generated and displayed.
- If real integration testing is blocked, report exactly what remains unverified.

Do not claim that Google Flow or Playwright works based only on unit tests.

---

# PART L — FINAL REPORT AND STOP CONDITIONS

## 23. DOCUMENTATION

Update canonical documentation:

- `prompts/AI_AGENT_DESIGN.md`
- `prompts/ARCHITECTURE.md`
- `prompts/API_DOCUMENTATION.md`
- `prompts/DATABASE_SCHEMA.md`
- `prompts/SECURITY.md`
- `prompts/TEST_PLAN.md`
- `prompts/PROGRESS.md`
- `prompts/CHANGELOG.md`

Update only documents relevant to actual implemented changes.

Record actual test results and known limitations.

## 24. FINAL REPORT

Provide:

1. Root cause of the 15-second timeout.
2. Exact files changed.
3. Smart Notes improvements.
4. Flashcard improvements.
5. Viva improvements.
6. MCQ count-selection implementation.
7. Architecture diagram fix.
8. User Interaction implementation.
9. Playwright and Google Flow integration status.
10. Two-step verification and approval implementation.
11. Security measures.
12. Backend test results.
13. Frontend test results.
14. Production build result.
15. Real external integration test result.
16. Remaining issues and blockers.
17. Documentation updated.

Clearly separate:
- Implemented and tested.
- Implemented but not externally verified.
- Not implemented.
- Blocked by external service limitations.

Do not exaggerate test coverage or report a successful workflow if it failed.

## 25. STRICT SCOPE LIMIT

For this execution:

- Fix Lecture-to-Learning reliability and output quality.
- Implement the requested User Interaction functionality and its approved architecture.
- Implement Playwright/Google Flow integration only where technically and policy-compliant.
- Preserve Exam Rescue.
- Do not redesign the overall application UI.
- Do not apply the new colour palette yet.
- Do not start the next development phase.
- Stop after the final report and wait for explicit user approval.