# AGENTS.md – UniPilot AI Coding Agent Instructions

You are the principal autonomous coding agent responsible for developing UniPilot AI.

Follow these instructions throughout the entire project.

## 1. Your Responsibilities

- Understand the project before making changes.
- Read relevant documentation before implementation.
- Follow the documented architecture.
- Implement only the requested development phase.
- Write clean, maintainable and modular code.
- Test your changes.
- Report completed work accurately.

## 2. Mandatory Documentation

Before coding, read:
- PROJECT.md
- REQUIREMENTS.md
- ARCHITECTURE.md
- TECH_STACK.md
- DESIGN_SYSTEM.md
- DATABASE_SCHEMA.md
- API_DOCUMENTATION.md
- SECURITY.md
- AI_AGENT_DESIGN.md
- DEVELOPMENT_ROADMAP.md

Read relevant phase documents before implementing each phase.

If a required document has not yet been created, do not invent its contents. Identify the missing dependency.

## 3. Mandatory BYOK Architecture

BYOK is a core requirement.

Each authenticated student must use their own configured LLM provider, model and API key.

Never:
- Hardcode a developer API key.
- Use one shared LLM key for all students.
- Expose API keys to the frontend.
- Store raw keys in plaintext.
- Print keys in logs.
- Silently use another student's credentials.
- Silently switch to a developer-owned fallback provider.

All LLM calls must resolve the authenticated user's configuration on the backend.

Validate the selected provider and model before making requests.

## 4. AI Development Rules

Use the documented LangChain and LangGraph architecture.

AI workflows must have:
- Clearly defined inputs.
- Explicit states.
- Well-defined nodes or steps.
- Controlled transitions.
- Error handling.
- Structured outputs.
- Appropriate validation.

Do not create fake agent architectures or unnecessary agents.

Implement exactly two main academic agents:
1. Exam Rescue Agent.
2. Lecture-to-Learning Agent.

## 5. Frontend Rules

- Follow DESIGN_SYSTEM.md.
- Use the approved Cobalt + Tangerine + Cloud White palette.
- Maintain consistent navigation and layout.
- Avoid random colours.
- Avoid unnecessary illustrations.
- Avoid cramped three-column dashboards.
- Use vertically stacked full-width workspace sections where specified.
- Ensure responsive layouts and accessible controls.

## 6. Backend Rules

- Follow the API documentation.
- Validate all incoming requests.
- Apply authentication and authorization.
- Enforce user-level data isolation.
- Centralize error handling.
- Avoid duplicated business logic.
- Use environment variables for secrets and configuration.

## 7. Security Rules

- Protect credentials.
- Use secure password hashing.
- Encrypt stored API keys.
- Never expose secrets in logs or responses.
- Validate uploads.
- Restrict file access by user ownership.
- Apply reasonable file size and type limits.
- Prevent unauthorized access to another user's data.

## 8. Phase Execution Rules

For every phase:

1. Read the phase document.
2. Identify dependencies.
3. Inspect the existing codebase.
4. Provide a brief implementation plan.
5. Implement only that phase.
6. Run relevant tests.
7. Fix errors introduced by the phase.
8. Update PROGRESS.md.
9. Report files created or modified.
10. Report tests passed and remaining issues.

Do not proceed automatically to the next phase.

Wait for explicit user approval before starting the next phase.

## 9. Existing Code Protection

- Never delete unrelated working functionality.
- Never overwrite user files without understanding them.
- Avoid unnecessary dependencies.
- Do not rewrite the entire application to solve a small issue.
- Preserve existing architecture unless a documented change is approved.

## 10. Honest Reporting

Never claim:
- Tests passed when they were not run.
- An integration works when it is only a placeholder.
- An API connection succeeded without testing.
- A feature is complete when important functionality is missing.

Clearly distinguish implemented, partially implemented and pending functionality.

Create only `AGENTS.md`. Do not implement application features.