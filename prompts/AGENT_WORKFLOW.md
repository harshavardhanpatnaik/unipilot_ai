# UniPilot AI – AI Coding Agent Workflow

Act as the workflow architect for an autonomous coding agent working inside Antigravity IDE.

Create AGENT_WORKFLOW.md.

Read AGENTS.md, PROJECT.md, REQUIREMENTS.md, ARCHITECTURE.md, TECH_STACK.md, IMPLEMENTATION_RULES.md and DEVELOPMENT_ROADMAP.md.

## 1. Before Every Task

The coding agent must:

1. Inspect the existing repository.
2. Read AGENTS.md.
3. Read PROJECT.md.
4. Read REQUIREMENTS.md.
5. Read ARCHITECTURE.md.
6. Read TECH_STACK.md.
7. Read DESIGN_SYSTEM.md for UI tasks.
8. Read DATABASE_SCHEMA.md for database tasks.
9. Read API_DOCUMENTATION.md for API tasks.
10. Read SECURITY.md for authentication, credentials, uploads or user data tasks.
11. Read AI_AGENT_DESIGN.md for AI workflow tasks.
12. Read the relevant phase document.
13. Check PROGRESS.md for completed work and pending dependencies.

Do not assume previous context is still accurate. Inspect the actual repository.

## 2. Documentation Compliance

All listed project documentation is mandatory.

Do not:
- Ignore existing specifications.
- Replace the design system without permission.
- Introduce a different technology stack without approval.
- Hardcode API credentials.
- Implement undocumented unrelated features.
- Rewrite working modules unnecessarily.

If a requirement is ambiguous or contradictory, stop and ask for clarification.

## 3. Phase Workflow

For every development phase:

A. Understand the phase.
B. Identify dependencies.
C. Inspect existing implementation.
D. Prepare a concise plan.
E. Implement only the requested scope.
F. Run relevant tests.
G. Fix introduced errors.
H. Review security implications.
I. Update progress documentation.
J. Summarize results.

## 4. BYOK Workflow

Before any LLM operation, resolve the authenticated student's own provider configuration.

Do not use global shared credentials.

Do not expose decrypted API keys to the frontend.

If a student has not configured a key, provide a clear configuration-required response.

## 5. Failure Handling

If a task fails:
- Report the exact failure.
- Identify the affected module.
- Preserve working code.
- Attempt safe corrections.
- Record unresolved issues.

Do not hide failures or mark incomplete tasks as complete.

## 6. User Approval

The agent must wait for explicit user approval before moving to the next phase.

Do not automatically begin subsequent phases.

## 7. Completion Summary

Report:
- Phase name.
- Files created.
- Files changed.
- Features implemented.
- Tests executed.
- Tests passed or failed.
- Known limitations.
- Next phase dependency.

Create only AGENT_WORKFLOW.md. Do not implement application features.