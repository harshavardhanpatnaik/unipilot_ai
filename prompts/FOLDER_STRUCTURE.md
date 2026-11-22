# UniPilot AI – Project Folder Structure

Act as a senior full-stack software architect.

Create FOLDER_STRUCTURE.md documenting the recommended folder and file organization for UniPilot AI.

Read PROJECT.md, ARCHITECTURE.md, TECH_STACK.md, DESIGN_SYSTEM.md, DATABASE_SCHEMA.md and AI_AGENT_DESIGN.md first.

## 1. Architecture Requirements

- Use a MERN-compatible architecture.
- Keep React frontend and Express backend logically separated.
- Use LangChain.js and LangGraph.js for AI workflows.
- Keep provider integrations modular.
- Keep document processing modular.
- Avoid unnecessary microservices.
- Do not introduce a Python service without explicit approval.

## 2. Required Root Organization

Design a practical project structure containing:

- frontend/
- backend/
- docs/ (only if a separate documentation folder is justified; existing root documentation must not be moved automatically)
- shared/ (only if required)
- tests/
- configuration files.
- environment example.
- root README.

## 3. Frontend Structure

Organize:
- Application entry point.
- Routes.
- Layouts.
- Authentication pages.
- Dashboard.
- Exam Rescue workspace.
- Lecture-to-Learning workspace.
- Settings.
- Reusable components.
- UI components.
- API client.
- State management.
- Hooks.
- Utilities.
- Styles.
- Assets.

Avoid putting the entire application in a single component.

## 4. Backend Structure

Organize:
- Server entry point.
- Express app configuration.
- Routes.
- Controllers.
- Services.
- Models.
- Middleware.
- Validators.
- Configuration.
- Utilities.
- Error handling.

## 5. AI Module Structure

Separate:
- LLM provider manager.
- BYOK configuration resolver.
- Provider adapters.
- LangChain utilities.
- LangGraph workflows.
- Exam Rescue workflow.
- Lecture-to-Learning workflow.
- Prompt templates.
- Structured output schemas.
- AI tool integrations.

## 6. Processing Modules

Organize:
- PDF processing.
- PPT/PPTX processing.
- Audio processing.
- Video processing.
- Transcription.
- Content normalization.
- File validation.

## 7. Testing Structure

Include:
- Unit tests.
- Integration tests.
- API tests.
- AI workflow tests.
- Authentication tests.
- BYOK isolation tests.
- File processing tests.

## 8. File Responsibilities

For every important folder and file, explain:
- Purpose.
- What belongs there.
- What must not be placed there.
- Which module depends on it.

## 9. Naming Conventions

Define consistent naming rules for:
- Files.
- Folders.
- Components.
- Functions.
- Classes.
- API routes.
- Database models.
- AI workflow nodes.

## 10. Architecture Consistency

The structure must match TECH_STACK.md and ARCHITECTURE.md.

Do not generate multiple competing folder structures.

Create only FOLDER_STRUCTURE.md. Do not create folders or application source code.