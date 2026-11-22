# ERROR 01 – LECTURE-TO-LEARNING RUNTIME DEBUGGING

**Project:** UniPilot AI  
**Module:** Lecture-to-Learning Agent  
**Priority:** Critical  
**Type:** Backend Workflow Failure + Frontend Runtime Error  
**Status:** Pending Fix

---

# 1. PROJECT CONTEXT

The application has been manually tested using a real OpenRouter model.

- **Provider:** OpenRouter
- **Model:** `meta-llama/llama-3.3-70b-instruct`

The following functionality has already been verified:

- MongoDB connection
- Student registration and authentication
- BYOK API key configuration
- OpenRouter connection testing
- Subject creation
- Exam Rescue analysis
- Exam Rescue quiz generation
- PPTX upload to Lecture-to-Learning sessions

However, clicking **Generate Learning Resources** after uploading a PPTX file causes a backend workflow failure and frontend application crash.

**Important:** Do not rebuild the application. Do not replace existing working implementations. Diagnose and repair the actual root causes.

# 2. MANDATORY DOCUMENTATION REVIEW

Before making any changes:

1. Read all relevant documentation inside `prompts/`.
2. Read the complete contents of this error-fixing prompt.
3. Inspect the actual Phase 5, Phase 6 and Phase 7 implementations.
4. Understand the existing architecture, database models, LangGraph workflow and frontend API integration.
5. Inspect existing tests before modifying implementation.

Treat `prompts/` as the canonical project documentation location.

# 3. BUG 01 – sourceContext TYPE ERROR

**Observed backend error:**

```text
TypeError: sourceContext.slice is not a function
```

**Workflow:** `lecture_learning_workflow`

**Endpoint:**

```text
POST /api/v1/learning-sessions/:id/process
```

The error occurs after uploading a PPTX file and starting learning-resource generation.

## Files to investigate

```text
backend/src/ai/graph/lectureLearningWorkflow.js
backend/src/services/lectureLearning.service.js
backend/src/services/media/documentProcessor.js
backend/src/ai/structuredParser.js
backend/src/ai/contextManager.js
backend/src/ai/workflowState.js
```

Also inspect every workflow node that reads or modifies `sourceContext`.

## Required investigation

1. Trace the exact value returned by the `buildSourceContext` node.
2. Identify its actual JavaScript data type.
3. Trace how it is passed into downstream workflow nodes.
4. Identify the exact location where `.slice()` is called.
5. Determine why the received value does not match the expected type.
6. Identify whether the problem originates in PPTX extraction, source-context construction, workflow state or downstream processing.

## Required fix

- Define one consistent data contract for `sourceContext`.
- Ensure `buildSourceContext` returns the correct structure.
- Ensure every downstream consumer follows the same contract.
- If it is a string, validate and normalize it before string operations.
- If it is an array of source segments, preserve it and use appropriate array operations.
- Do not blindly convert objects into strings using `String()` or `JSON.stringify()` as a workaround.
- Preserve source attribution:
  - Original filename
  - Page number
  - Slide number
  - Timestamp, wherever available
- Preserve context-window limits and source-grounding behaviour.
- Validate workflow state at node boundaries.
- Add tests for actual PPTX extraction output and source-context structure.

# 4. BUG 02 – INCORRECT WORKFLOW COMPLETION STATUS

The backend logs show that workflow errors occur, but the execution tracker subsequently reports:

```text
execution completed successfully
```

The service then returns HTTP 400.

This indicates a possible inconsistency in workflow error propagation and execution tracking.

## Investigate

- LangGraph workflow execution.
- Workflow node error handling.
- BaseWorkflow implementation.
- Execution tracker.
- Lecture-to-Learning service.
- Persistence logic for generated deliverables.

## Required fix

- Failed workflow nodes must propagate failures correctly.
- A failed execution must never be marked as completed successfully.
- Maintain accurate execution states:
  - pending
  - running
  - completed
  - failed
- Preserve useful internal error details in backend logs.
- Return safe and meaningful error responses to the frontend.
- Do not persist incomplete deliverables as successful outputs.
- Support retry after failure without corrupting existing session data.

# 5. BUG 03 – FRONTEND ALERT COMPONENT CRASH

**Observed browser error:**

```text
Cannot read properties of undefined (reading 'icon')
```

**Location:**

```text
frontend/src/components/ui/Alert.jsx:41
```

**Component usage:**

```text
frontend/src/pages/LectureToLearningPage.jsx:60
```

## Required investigation

Inspect:

1. Alert component implementation.
2. All Alert component call sites.
3. LectureToLearningPage error handling.
4. API error-response structure.
5. Frontend error boundary.

## Required fix

- Safely handle missing alert variants.
- Provide a valid default alert configuration.
- Safely render icons.
- Handle incomplete or unexpected API error responses.
- Display meaningful error messages when safe.
- Provide retry actions when appropriate.
- Never allow an error alert to crash the entire React application.
- Preserve the existing design system.

# 6. BUG 04 – VERIFY OPENROUTER BYOK INTEGRATION

The OpenRouter connection test returned HTTP 200.

Exam Rescue analysis and quiz generation also succeeded using the configured provider.

Do not unnecessarily rewrite the existing BYOK infrastructure.

Verify that Lecture-to-Learning resolves the authenticated student's configured provider and selected model through the existing `llmFactory`.

## Requirements

- Use the authenticated student's own API key.
- Do not use developer-owned shared API keys.
- Do not introduce silent provider fallbacks.
- Do not use mock AI responses as a substitute for actual generation.
- Handle provider rate limits, timeouts, invalid model responses and token-limit errors.
- Never expose API keys in frontend responses or logs.

# 7. MANDATORY AUTOMATED TESTS

Create or update tests for:

1. PPTX slide extraction.
2. Source-context construction and data type.
3. Every workflow node that consumes `sourceContext`.
4. Complete PPTX-to-learning-resource workflow.
5. OpenRouter BYOK model resolution.
6. Workflow failure propagation.
7. Execution tracker status accuracy.
8. Alert component with valid variants.
9. Alert component with missing or invalid variants.
10. Frontend handling of backend HTTP 400 and 500 responses.
11. Retry after failed workflow execution.
12. Existing Phase 6 Exam Rescue functionality.

Run:

```text
All backend tests
All frontend tests
Frontend production build
```

Report actual test counts and results.

# 8. REAL MANUAL INTEGRATION TEST

Automated tests alone are not sufficient.

Perform an actual manual integration test using:

- The configured OpenRouter provider.
- The selected `meta-llama/llama-3.3-70b-instruct` model.
- A real uploaded PPTX file.
- The authenticated student's own BYOK configuration.

Verify that the workflow actually generates and persists:

1. Smart Notes
2. Summary
3. Flashcards
4. MCQs
5. Viva Questions and Answers
6. Diagrams
7. Knowledge Evaluation
8. Weak Topic Analysis

Verify that the generated outputs are accessible in their respective frontend tabs.

Do not claim this integration test passed unless it was actually executed.

If the integration cannot be completed because of missing credentials, provider limitations or another external dependency, clearly report the blocker.

# 9. SECURITY AND REGRESSION REQUIREMENTS

- Preserve authentication and authorization.
- Preserve user-level ownership checks.
- Preserve BYOK encryption and secret handling.
- Do not expose internal stack traces to students.
- Do not log API keys or sensitive document contents unnecessarily.
- Keep Phase 6 Exam Rescue functional.
- Preserve existing database records and user data.
- Do not introduce mock fallbacks.
- Do not make unrelated UI or architecture changes.

# 10. DOCUMENTATION UPDATES

After completing and verifying the fixes, update:

```text
prompts/PROGRESS.md
prompts/CHANGELOG.md
```

Record:

- Identified root causes.
- Files changed.
- Implemented fixes.
- New and updated tests.
- Actual test results.
- Real integration-test results.
- Remaining limitations.

Do not maintain duplicate documentation unnecessarily at the project root.

# 11. FINAL IMPLEMENTATION REPORT

Provide a detailed report containing:

1. Exact root cause of the `sourceContext` error.
2. Original and corrected data contracts.
3. Explanation of corrected workflow data flow.
4. Workflow error-propagation and execution-status fixes.
5. Alert component fix.
6. OpenRouter BYOK integration verification.
7. Exact files created or modified.
8. Backend test results.
9. Frontend test results.
10. Production build result.
11. Real manual integration-test results.
12. Remaining issues and external dependencies.

Clearly distinguish automated test results from actual manual integration results.

Do not mark unverified functionality as complete.

# 12. EXECUTION RESTRICTIONS

- Fix ONLY the issues described in this document.
- Do not implement Phase 8.
- Do not rebuild existing working modules.
- Do not rewrite working OpenRouter or BYOK infrastructure unnecessarily.
- Do not skip documentation review.
- Do not hide failures by adding generic catch blocks.
- Do not report success without evidence.

**After completing the debugging and verification work, STOP and wait for explicit user approval.**