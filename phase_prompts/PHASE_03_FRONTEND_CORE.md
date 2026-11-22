# PHASE 03 – DESIGN SYSTEM AND DASHBOARD
## Roadmap mapping: Phase 4 + Phase 5

Act as a senior React engineer and SaaS product UI/UX developer.

### 1. Mandatory documentation reading

Read the complete contents of all 21 Markdown files in `prompts/`:

`PROJECT.md`, `REQUIREMENTS.md`, `AGENTS.md`, `ARCHITECTURE.md`, `TECH_STACK.md`, `DESIGN_SYSTEM.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `DATABASE_SCHEMA.md`, `AI_AGENT_DESIGN.md`, `FOLDER_STRUCTURE.md`, `DEVELOPMENT_ROADMAP.md`, `IMPLEMENTATION_RULES.md`, `AGENT_WORKFLOW.md`, `PHASE_EXECUTION_TEMPLATE.md`, `ERROR_HANDLING.md`, `ENVIRONMENT_SETUP.md`, `TEST_PLAN.md`, `PROGRESS.md`, `CHANGELOG.md`, `README.md`.

Also read `.env.example`, `.gitignore`, inspect the current repository, and read `phase_prompts/PHASE_03_FRONTEND_CORE.md`.

Do not just inspect filenames. Read and follow the actual instructions. Verify Phase 2 is complete before proceeding.

### 2. Objective

Implement the UniPilot AI design system and main authenticated dashboard. This phase is frontend-focused, but connect screens to existing backend endpoints where available.

### 3. Design system

Follow `prompts/DESIGN_SYSTEM.md` exactly.

The chosen colour roles are:

**Cobalt – primary structure**
- `#17233F` (950)
- `#243B64` (900)
- `#356AE6` (800)
- `#527FEA` (700)
- `#DCE8FF` (300)
- `#F0F4FF` (100)

**Tangerine – AI actions and accents**
- `#2E1912` (950)
- `#3D1F17` (900)
- `#E47738` (800)
- `#F08A4B` (600)
- `#FFE8D0` (200)
- `#FFF0E5` (400)

**Cloud White – surfaces and backgrounds**
- Background: `#F3F5F8`
- Cards: `#FFFFFF`
- Main text: `#202938`
- Secondary text: `#687386`
- Borders: `#E1E6EF`

Cobalt must dominate structural elements. Tangerine is for AI-related actions and selected states. Cloud/Neutral tones are for restrained informational/category accents. Do not mix colours randomly.

### 4. Design-system implementation

Create reusable:
- Colour tokens and CSS variables.
- Typography tokens.
- Spacing scale.
- Border and radius tokens.
- Buttons.
- Form controls.
- Cards.
- Navigation elements.
- Dialogs/modals.
- Alerts and notifications.
- Loading states.
- Empty states.
- Responsive layout utilities.

Avoid inconsistent one-off styling.

### 5. Dashboard implementation

Build the authenticated main dashboard with:
- Sidebar/navigation.
- Top navigation/header.
- Welcome section.
- Exam Rescue Agent workspace entry.
- Lecture-to-Learning Agent workspace entry.
- Recent activity section if supported by backend data.
- Subject/workspace navigation.
- Account/profile access.
- Settings access.

Do not invent fake analytics, statistics, usage numbers or activity.

### 6. UX requirements

- Responsive desktop, tablet and mobile layouts.
- Clear visual hierarchy.
- Spacious, uncluttered SaaS design.
- Accessible contrast and keyboard navigation.
- Clear loading, empty, success and error states.
- Consistent reusable components.
- No unnecessary decorative illustrations.
- No fake AI output or non-functional buttons.

### 7. Integration

Connect authentication state and logout to the real authentication implementation. Use the backend API client. Handle authentication expiry and API errors correctly.

Do not duplicate backend business logic in frontend code.

### 8. Scope restrictions

Do not implement BYOK, AI workflows, either agent's internal functionality, file processing, study-plan generation, image generation or deployment.

### 9. Verification

Test:
- Design tokens and reusable components.
- Responsive navigation.
- Login-to-dashboard flow.
- Protected routes.
- Logout.
- Loading and error states.
- API integration.
- Keyboard accessibility.
- Relevant frontend build and tests.

### 10. Documentation and stop

Update `prompts/PROGRESS.md` and `prompts/CHANGELOG.md` with verified work.

Report screens, components, routes, tests, build results and outstanding issues.

STOP and wait for explicit `PROCEED`.