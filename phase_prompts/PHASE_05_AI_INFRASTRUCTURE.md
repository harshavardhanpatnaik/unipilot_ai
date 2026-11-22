# PHASE 05 – SHARED AI INFRASTRUCTURE
## Roadmap mapping: Phase 7

Act as a senior AI application architect specializing in LangChain.js, LangGraph.js and production MERN applications.

### 1. Mandatory documentation reading

Read every one of the 21 Markdown documentation files inside `prompts/` completely:

`PROJECT.md`, `REQUIREMENTS.md`, `AGENTS.md`, `ARCHITECTURE.md`, `TECH_STACK.md`, `DESIGN_SYSTEM.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `DATABASE_SCHEMA.md`, `AI_AGENT_DESIGN.md`, `FOLDER_STRUCTURE.md`, `DEVELOPMENT_ROADMAP.md`, `IMPLEMENTATION_RULES.md`, `AGENT_WORKFLOW.md`, `PHASE_EXECUTION_TEMPLATE.md`, `ERROR_HANDLING.md`, `ENVIRONMENT_SETUP.md`, `TEST_PLAN.md`, `PROGRESS.md`, `CHANGELOG.md`, `README.md`.

Also read `.env.example`, `.gitignore`, the existing implementation and `phase_prompts/PHASE_05_AI_INFRASTRUCTURE.md`.

Read actual contents, not just filenames. Verify Phases 1–4 are completed. Re-read current documentation even if previously read.

### 2. Objective

Build reusable AI infrastructure for both UniPilot AI workspaces. This phase creates shared services and workflow foundations, not the complete agent features.

### 3. LangChain.js and LangGraph.js

Use the JavaScript/TypeScript-compatible libraries and architecture specified in project documentation.

Implement:
- Shared LLM initialization service.
- Provider adapter integration.
- Model selection.
- Prompt template management.
- Structured output parsing and validation.
- Token/usage metadata handling where supported.
- Retry policies for transient errors.
- Timeouts and cancellation.
- Consistent AI error handling.

Do not create fake agents that are just ordinary functions with agent names.

### 4. BYOK enforcement

Every AI execution must use the authenticated user's own valid BYOK configuration from Phase 4.

Requirements:
- Resolve the authenticated user's provider configuration server-side.
- Never accept API keys from arbitrary frontend request payloads.
- Never use a developer-owned shared API key.
- Never silently switch to another provider or key.
- Fail clearly if the user has no valid configuration.
- Never log decrypted keys or sensitive prompts containing personal data.

### 5. LangGraph infrastructure

Implement reusable graph infrastructure:
- Typed workflow state definitions.
- Node registration and execution.
- Conditional edges.
- State validation.
- Error and retry handling.
- Workflow checkpoints/persistence if specified in architecture.
- Execution status and safe progress reporting.

Use the graph design in `prompts/AI_AGENT_DESIGN.md`. Keep agent-specific nodes for later phases.

### 6. Shared AI utilities

Create reusable utilities for:
- Prompt construction.
- Source context formatting.
- Structured JSON output validation.
- Citation/source metadata preservation.
- Content normalization.
- Safe truncation and context-window handling.
- AI response validation.
- Provider-independent error normalization.

AI must not invent source evidence or claim that content exists in uploaded material when it does not.

### 7. Shared image-generation interface

Prepare a reusable image-generation abstraction only if supported by the documented architecture.

Keep it independent from core text-generation services. Do not make image generation a mandatory dependency for either agent.

Do not claim unlimited image generation or invent provider capabilities.

### 8. Testing

Test:
- User-specific BYOK resolution.
- Provider adapter initialization.
- Missing/invalid configuration.
- Structured output validation.
- Workflow state transitions.
- Conditional edges.
- Retry and timeout behavior.
- Safe error handling.
- Cross-user isolation.
- Source metadata preservation.

Use mocked providers for unit tests, but distinguish mocks from actual provider integration tests.

### 9. Scope restrictions

Do not implement the complete Exam Rescue Agent, Lecture-to-Learning Agent, audio/video processing or full image-generation functionality in this phase.

### 10. Documentation and stop

Update `prompts/PROGRESS.md` and `prompts/CHANGELOG.md`. Update `prompts/AI_AGENT_DESIGN.md` only when verified implementation details require it.

Report architecture, services, graph infrastructure, provider integration, tests and limitations.

STOP and wait for explicit `PROCEED`.