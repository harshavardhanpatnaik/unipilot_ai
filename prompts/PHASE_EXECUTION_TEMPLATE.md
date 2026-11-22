# UniPilot AI – Phase Execution Template

Act as a technical project manager and senior coding-agent prompt designer.

Create PHASE_EXECUTION_TEMPLATE.md.

This file defines the mandatory structure that every future Phase 1, Phase 2, Phase 3 and subsequent implementation prompt must follow.

## 1. Mandatory Documentation Reading

Every phase prompt generated from this template MUST explicitly instruct Antigravity to read and follow:

- AGENTS.md
- PROJECT.md
- REQUIREMENTS.md
- ARCHITECTURE.md
- TECH_STACK.md
- DESIGN_SYSTEM.md
- DATABASE_SCHEMA.md
- API_DOCUMENTATION.md
- SECURITY.md
- AI_AGENT_DESIGN.md
- FOLDER_STRUCTURE.md
- DEVELOPMENT_ROADMAP.md
- IMPLEMENTATION_RULES.md
- AGENT_WORKFLOW.md
- ERROR_HANDLING.md
- PROGRESS.md

It must also read the relevant phase document and any additional supporting documents related to that task.

Never assume that creating documentation automatically makes the coding agent follow it. Every phase prompt must explicitly enforce documentation compliance.

## 2. Mandatory Phase Prompt Sections

Every phase implementation prompt must contain:

1. Phase number and title.
2. Objective.
3. Mandatory documentation to read.
4. Current project state inspection.
5. Dependencies.
6. Exact implementation scope.
7. Files to create.
8. Files that may be modified.
9. Files that must not be modified.
10. Functional requirements.
11. Security requirements.
12. UI/UX requirements where applicable.
13. Integration requirements.
14. Testing requirements.
15. Acceptance criteria.
16. PROGRESS.md update instructions.
17. Completion report format.
18. Explicit instruction not to start the next phase.

## 3. Mandatory BYOK Instruction

Every phase involving LLM functionality must include:

"Use the authenticated student's own configured provider, model and API key. Resolve credentials server-side. Never use a developer-owned shared API key, never expose credentials to the frontend and never silently fall back to another user's configuration."

## 4. Phase Boundaries

Each phase must implement only its approved scope.

Do not implement future phases prematurely.

Do not create placeholder functionality and report it as complete.

## 5. Testing

Each phase must define tests for its own functionality.

Tests must be executed where the required environment is available.

If a test cannot run, explain why and mark it as not executed.

## 6. Completion

A phase is complete only after:
- Implementation is finished.
- Acceptance criteria are checked.
- Tests are reported.
- Relevant documentation is updated.
- Progress is recorded.

Wait for explicit user approval before continuing.

Create only PHASE_EXECUTION_TEMPLATE.md. Do not implement the application.