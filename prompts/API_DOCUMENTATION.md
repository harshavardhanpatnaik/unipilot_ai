# UniPilot AI – Backend API Documentation

Act as a senior backend architect and API documentation engineer.

Create a detailed `API_DOCUMENTATION.md` specifying the REST API architecture for UniPilot AI.

This document must be implementation-ready and consistent with the MERN architecture.

## 1. API Conventions

Document:
- Base URL structure.
- API versioning.
- HTTP methods.
- Request headers.
- Authentication requirements.
- JSON request and response formats.
- Validation conventions.
- Pagination.
- Error response format.
- HTTP status codes.

Use a consistent response structure.

## 2. Authentication APIs

Specify endpoints for:
- Student signup.
- Student login.
- Logout.
- Current user profile.
- Session validation.
- Password-related operations where implemented.

For every endpoint document:
- Method.
- Route.
- Purpose.
- Authentication requirement.
- Request body.
- Success response.
- Error responses.
- Validation rules.

## 3. BYOK – Provider Configuration APIs

This section is mandatory and must be detailed.

Design endpoints for:

- List supported providers.
- List supported models for a provider.
- Save provider configuration.
- Retrieve the current user's configuration status.
- Update provider configuration.
- Delete provider configuration.
- Test API key connection.
- Test selected model compatibility.

Suggested route structure:

- GET /api/v1/llm/providers
- GET /api/v1/llm/providers/:providerId/models
- GET /api/v1/llm/config
- POST /api/v1/llm/config
- PATCH /api/v1/llm/config
- DELETE /api/v1/llm/config
- POST /api/v1/llm/test-connection

Adjust routes if necessary, but maintain consistency.

### Mandatory BYOK Request Behaviour

1. Every student has their own provider configuration.
2. Every configuration belongs to one authenticated user.
3. Every LLM task resolves the configuration using the authenticated user ID.
4. The backend retrieves that user's encrypted API key.
5. The selected provider adapter initializes the selected model.
6. LangChain/LangGraph uses that model for execution.
7. The API key is never returned in a response.
8. The API key is never accepted as an arbitrary trusted user identifier.
9. The backend must not use another student's API key.
10. Never silently fall back to a shared developer key.

Use masked configuration responses such as:
- Provider name.
- Model name.
- Connection status.
- Masked key indicator.
- Last tested timestamp.

Do not return the actual API key.

## 4. Exam Rescue APIs

Specify endpoints for:

- Create exam study plan.
- Retrieve study plans.
- Update exam details.
- Upload syllabus.
- Upload previous question papers.
- Upload additional materials.
- Start syllabus analysis.
- Retrieve analysis results.
- Generate timetable.
- Regenerate timetable.
- Retrieve topic progress.
- Generate MCQs.
- Start practice test.
- Submit answers.
- Retrieve assessment results.
- Identify weak topics.
- Generate revision recommendations.

Document upload and processing status separately where asynchronous processing is required.

## 5. Lecture-to-Learning APIs

Specify endpoints for:

- Create learning session: `POST /api/v1/learning-sessions`
- Upload multiple files: `POST /api/v1/learning-sessions/:id/upload` (multipart/form-data)
- Retrieve uploaded materials: `GET /api/v1/learning-sessions/:id/materials`
- Start content processing: `POST /api/v1/learning-sessions/:id/process?async=true` (HTTP 202 with `executionId`, duplicate prevention returning active job)
- Retrieve execution status: `GET /api/v1/learning-sessions/:id/status` (polled by frontend, maps `executionTracker` node states)
- Retrieve session deliverables: `GET /api/v1/learning-sessions/:id/deliverables`
- Dynamic Flashcards generation: `POST /api/v1/learning-sessions/:id/flashcards/generate` (body: `{ count: 5|10|15|20, difficulty: "easy"|"medium"|"hard"|"mixed" }`)
- Dynamic Viva Voce generation: `POST /api/v1/learning-sessions/:id/viva/generate` (body: `{ count: 5|10|15|20, difficulty, style: "conceptual"|"why_how"|"application"|"scenario" }`)
- Viva answer evaluation: `POST /api/v1/learning-sessions/:id/viva/evaluate` (body: `{ questionId, studentAnswer }` -> returns `{ score: 0-10, missingKeyPoints, misconceptions, feedback, modelAnswer }`)
- Start quiz assessment: `POST /api/v1/learning-sessions/:id/quiz/start` (body: `{ questionCount: 5|10|15|20, difficulty, topic }`)
- Submit quiz answers: `POST /api/v1/learning-sessions/:id/quiz/submit` (body: `{ submissionId, answers }`)
- Start knowledge evaluation: `POST /api/v1/learning-sessions/:id/evaluate`
- Retrieve learning progress: `GET /api/v1/learning-sessions/:id/progress`

## 6. Media Processing APIs

Document:
- Audio upload (`.mp3`, `.wav`, `.m4a`).
- Video upload (`.mp4`, `.mov`).
- PDF upload (`.pdf`).
- PPT/PPTX upload (`.ppt`, `.pptx`).
- Plain text upload (`.txt`, `.md`).
- Transcription via student BYOK Groq/OpenAI Whisper models.
- Processing status, retry processing, and failure error codes.

## 7. Image Generation APIs (Playwright Human-in-the-Loop & Fallback)

Document endpoints mounted at `/api/v1/image-jobs`:
- Create image job: `POST /api/v1/image-jobs` (body: `{ prompt, aspectRatio, style, sessionId }` -> returns HTTP 201 with `{ job: { _id, status: "preparing"|"waiting_approval", verificationScreenshot, verificationType, metadata } }`)
- Retrieve job status: `GET /api/v1/image-jobs/:id` (returns current state and verification screenshot if 2FA/CAPTCHA paused)
- Approve job: `POST /api/v1/image-jobs/:id/approve` (body: `{ action: "approve"|"fallback_dalle"|"fallback_mermaid" }` -> resumes execution)
- Cancel job: `POST /api/v1/image-jobs/:id/cancel` (aborts execution cleanly)

Image Job Status States:
- `preparing`: Intent classified as image generation or edit; prompt enhanced via BYOK LLM; queued for Google Flow worker execution.
- `waiting_approval`: Paused due to 2FA challenge / CAPTCHA; requires student interaction.
- `completed`: Image generated and ready.
- `failed`: Generation failed or cancelled.

Metadata fields:
- `originalPrompt`: Exact raw text entered by the student.
- `enhancedPrompt`: Detail-expanded prompt including lighting, composition, style, and textures.
- `intent`: `IMAGE_GENERATION` | `IMAGE_EDITING_OR_FOLLOW_UP`.
- `enhancerProvider`: BYOK provider used for prompt expansion.
- `enhancerModel`: BYOK model ID used.

Security policy: Never stores Google passwords or cookies. Pauses automation safely upon challenge detection.

## 8. Academic Conversation APIs (User Interaction Workspace)

Document endpoints mounted at `/api/v1/conversations`:
- List conversations: `GET /api/v1/conversations` (returns recent conversations for authenticated student)
- Create conversation: `POST /api/v1/conversations` (body: `{ title, contextType: "general"|"subject"|"session", subjectId, sessionId }`)
- Get conversation: `GET /api/v1/conversations/:id` (returns conversation with message history and sources)
- Update conversation title: `PATCH /api/v1/conversations/:id` (body: `{ title }`)
- Send message: `POST /api/v1/conversations/:id/messages` (body: `{ message }` -> evaluates intent via multi-tier classifier; if `NORMAL_CHAT`, retrieves grounded context and invokes student BYOK LLM; if `IMAGE_GENERATION` or `IMAGE_EDITING_OR_FOLLOW_UP`, enhances prompt and creates `ImageJob` in `preparing` status; returns `{ message: { role: "assistant", content, sources, imageJobId }, activeImageJob }`)
- Provide message feedback: `POST /api/v1/conversations/:id/messages/:messageIndex/feedback` (body: `{ feedback: "helpful"|"unhelpful", feedbackNotes }`)
- Clear conversation messages: `POST /api/v1/conversations/:id/clear`
- Delete conversation: `DELETE /api/v1/conversations/:id`

## 8.1 Google Flow Settings & Authentication APIs (Phase 3)

Document endpoints mounted at `/api/v1/google-flow`:
- **Get Connection Status**: `GET /api/v1/google-flow/status`
  - Authentication: Required (Student JWT)
  - Purpose: Returns the student's safe Google Flow connection state without exposing secrets or session data.
  - Success Response:
    ```json
    {
      "success": true,
      "data": {
        "status": "connected",
        "connected": true,
        "accountEmail": "student@gmail.com",
        "connectedAt": "2026-11-15T06:00:00.000Z",
        "lastVerifiedAt": "2026-11-15T06:25:00.000Z",
        "expiresAt": null,
        "lastErrorCode": null
      }
    }
    ```
- **Initiate Connection**: `POST /api/v1/google-flow/connect`
  - Authentication: Required (Student JWT)
  - Purpose: Spawns visible browser window on student's desktop (`google_flow_auth.py`) for manual sign-in and 2FA.
  - Success Response:
    ```json
    {
      "success": true,
      "data": {
        "status": "connecting",
        "connected": false
      },
      "message": "Google Flow connection initiated. Complete sign-in in the opened browser window."
    }
    ```
- **Disconnect Session**: `POST /api/v1/google-flow/disconnect`
  - Authentication: Required (Student JWT)
  - Purpose: Cancels any active process and permanently wipes encrypted session credentials and metadata from storage.
  - Success Response:
    ```json
    {
      "success": true,
      "data": {
        "status": "disconnected",
        "connected": false
      },
      "message": "Google Flow account disconnected successfully."
    }
    ```
- **Cancel Authentication**: `POST /api/v1/google-flow/cancel`
  - Authentication: Required (Student JWT)
  - Purpose: Terminates active browser process and resets session status to `disconnected`.

## 9. Google Flow Image Generation APIs (/api/v1/image-jobs)

All endpoints require student JWT authentication and enforce strict tenant isolation.

- **Create Image Job**: `POST /api/v1/image-jobs`
  - Authentication: Required
  - Request Body:
    ```json
    {
      "prompt": "Diagram of neural network convolution",
      "model": "Nano Banana Pro",
      "aspectRatio": "16:9",
      "imageCount": 1
    }
    ```
  - Response (201 Created):
    ```json
    {
      "success": true,
      "data": {
        "_id": "6af96b79e67b0d6dde912f02",
        "prompt": "Diagram of neural network convolution",
        "status": "preparing",
        "model": "Nano Banana Pro",
        "aspectRatio": "16:9",
        "imageCount": 1
      },
      "message": "Image generation job created."
    }
    ```

- **List Image Jobs**: `GET /api/v1/image-jobs`
  - Authentication: Required
  - Query Parameters: `limit` (default 20, max 50), `skip` (default 0)
  - Purpose: Lists past image generation jobs for the authenticated student.

- **Get Image Job**: `GET /api/v1/image-jobs/:id`
  - Authentication: Required
  - Purpose: Returns status, logs, parameters, and generated images for a specific job.

- **Cancel Image Job**: `POST /api/v1/image-jobs/:id/cancel`
  - Authentication: Required
  - Purpose: Safely terminates the background runner process and transitions status to `cancelled`.

- **Stream Authenticated Image**: `GET /api/v1/image-jobs/:id/image/:index?`
  - Authentication: Required
  - Purpose: Streams verified binary image (PNG, JPEG, WebP) directly with inline headers and caching. Strictly validates student ownership.

## 10. Student Data APIs

Specify endpoints for:
- Subjects.
- Study materials.
- Learning history.
- Study progress.
- User-specific generated content.

Every endpoint must enforce user ownership.

## 9. Standard Error Format

Define a consistent error response containing:
- Error code.
- Human-readable message.
- Optional field validation details.
- Request or correlation ID.

Never include secrets, API keys, stack traces or sensitive internal data.

## 10. API Security

Document:
- Authentication middleware.
- Authorization.
- User-level ownership checks.
- Request validation.
- Upload validation.
- Rate limiting.
- Secret protection.
- CORS policy.

## 11. API Examples

Provide realistic request and response examples for:
- Login.
- Saving a BYOK configuration.
- Testing a provider connection.
- Starting an Exam Rescue analysis.
- Creating a Lecture-to-Learning session.
- Generating Smart Notes.

Use placeholder values only. Never include real credentials.

Create only `API_DOCUMENTATION.md`. Do not implement the endpoints.