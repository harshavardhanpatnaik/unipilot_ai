# UniPilot AI – Implementation Rules and Coding Standards

Act as a senior software engineering lead.

Create IMPLEMENTATION_RULES.md defining mandatory coding and implementation standards.

Read PROJECT.md, REQUIREMENTS.md, AGENTS.md, ARCHITECTURE.md, TECH_STACK.md, DESIGN_SYSTEM.md, DATABASE_SCHEMA.md, API_DOCUMENTATION.md and SECURITY.md.

## 1. Documentation Authority

All implementation must follow the approved project documentation.

If two documents conflict:
1. Identify the conflict.
2. Do not silently choose an interpretation.
3. Report the conflicting requirements.
4. Propose a resolution.
5. Wait for approval if the change affects architecture, security or scope.

## 2. Coding Standards

Define standards for:
- JavaScript or TypeScript based on TECH_STACK.md.
- React components.
- Express controllers.
- Backend services.
- Database models.
- API routes.
- AI workflows.
- Utility functions.

Prefer readable, modular and maintainable code.

## 3. Frontend Standards

- Reusable components.
- Clear separation of UI and business logic.
- Consistent design tokens.
- Proper loading, empty and error states.
- Form validation.
- Responsive layouts.
- Accessible controls.

Follow DESIGN_SYSTEM.md exactly.

## 4. Backend Standards

- Thin controllers.
- Business logic in services.
- Centralized error handling.
- Input validation.
- Authentication and authorization middleware.
- Consistent API response structures.
- Ownership checks.

## 5. BYOK Standards

- Resolve provider configuration using authenticated user context.
- Keep API keys server-side.
- Encrypt keys at rest.
- Never expose secrets in logs or frontend.
- Never share configuration across users.
- Do not add shared developer-key fallbacks.

## 6. AI Standards

- Use documented LangChain.js and LangGraph.js workflows.
- Validate inputs and outputs.
- Preserve source attribution.
- Handle provider errors.
- Avoid unsupported factual claims.
- Use structured output schemas.
- Keep prompts modular and versionable.

## 7. Testing Standards

Require:
- Unit tests for core functions.
- Integration tests for API workflows.
- Authentication and authorization tests.
- BYOK isolation tests.
- AI workflow tests.
- File processing tests.

## 8. Change Management

- Avoid unnecessary rewrites.
- Preserve working code.
- Explain important architectural changes.
- Update related documentation.
- Record meaningful changes in CHANGELOG.md.

## 9. Completion Reporting

Every implementation task must report:
- Files created.
- Files modified.
- Features completed.
- Tests executed.
- Test results.
- Known limitations.
- Remaining work.

Create only IMPLEMENTATION_RULES.md. Do not generate application source code.