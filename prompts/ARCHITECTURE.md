# UniPilot AI – System Architecture

Act as a senior full-stack and AI systems architect.

Create a detailed `ARCHITECTURE.md` for UniPilot AI.

## 1. Architecture Goals

Design a modular, secure and maintainable architecture for:
- Student authentication.
- BYOK-based LLM access.
- Exam Rescue Agent.
- Lecture-to-Learning Agent.
- Document and media processing.
- Learning evaluation.
- Progress tracking.
- Optional image generation.

## 2. Primary Application Architecture

Document the MERN-compatible application architecture:

- MongoDB: persistent application data.
- Express.js: backend API framework.
- React: frontend.
- Node.js: application runtime.

Keep frontend, backend, AI orchestration and processing modules logically separated.

## 3. LangChain and LangGraph

Document the JavaScript-compatible integration strategy as the default architecture to preserve a single JavaScript stack.

Explain:
- LLM provider adapters.
- Model configuration resolution.
- LangChain integrations.
- LangGraph state management.
- Workflow nodes.
- Tool invocation.
- Structured output validation.
- Error handling.

Do not assume Python services are allowed.

If Python is considered necessary for a specialized processing capability, document it as an optional architecture decision requiring explicit approval. Do not introduce it automatically.

## 4. High-Level System Components

Describe:
1. React frontend.
2. Authentication module.
3. User configuration module.
4. BYOK provider manager.
5. API routing layer.
6. Exam Rescue workflow.
7. Lecture-to-Learning workflow.
8. Document processing module.
9. Media transcription module.
10. Learning evaluation module.
11. Image generation integration.
12. Database and file storage.
13. Logging and monitoring.

## 5. BYOK Request Lifecycle

Document the exact sequence:

1. Student logs in.
2. Student selects provider and model.
3. Student configures their API key.
4. Backend validates and securely stores the key.
5. Student starts an AI task.
6. Backend identifies the authenticated user.
7. Backend loads only that user's provider configuration.
8. Backend securely retrieves the API key.
9. Provider adapter initializes the selected model.
10. LangChain/LangGraph executes the requested workflow.
11. Backend validates the output.
12. Frontend receives the result without receiving the secret.

Never use a global shared developer key.

## 6. Exam Rescue Architecture

Document the workflow:
- Exam input.
- File upload.
- Document extraction.
- Syllabus understanding.
- Previous paper analysis.
- Evidence-based topic ranking.
- Timetable generation.
- Practice assessment.
- Performance analysis.
- Revision planning.

## 7. Lecture-to-Learning Architecture

Document:
- Multi-file upload.
- Audio transcription.
- Video audio extraction.
- PDF extraction.
- PPT extraction.
- Content normalization.
- Source attribution.
- Combined context creation.
- Learning material generation.
- Evaluation and feedback.

## 8. Storage Architecture

Separate:
- User information.
- Encrypted provider configuration.
- Uploaded file metadata.
- File storage references.
- Study plans.
- Learning sessions.
- Generated content.
- Assessment results.
- Progress records.

Document ownership and access boundaries.

## 9. Architecture Diagrams

Include Mermaid diagrams for:
- Overall system architecture.
- BYOK request lifecycle.
- Exam Rescue workflow.
- Lecture-to-Learning workflow.
- Authentication and authorization.

## 10. Design Constraints

Do not introduce unrelated agents.

Do not make image generation a dependency of core workflows.

Do not make browser automation the only integration method for AI services.

Create only `ARCHITECTURE.md`. Do not generate application source code.