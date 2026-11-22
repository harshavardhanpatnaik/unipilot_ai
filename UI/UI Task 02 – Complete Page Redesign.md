# UI TASK 02 — COMPLETE UNIPILOT AI APPLICATION REDESIGN

You are redesigning the existing UniPilot AI React frontend.

UI Task 01 and UI Task 01.1 have been completed. The global design system, Tailwind configuration, semantic CSS variables and typography tokens are already implemented.

Your responsibility is to transform the actual application UI into a polished, premium, modern academic AI SaaS product.

## 1. Mandatory preparation

Before implementation:

- Read AGENTS.md and prompts/DESIGN_SYSTEM.md.
- Inspect the existing frontend architecture and routing.
- Inspect all existing pages and reusable components.
- Identify the actual features and interactions available on each page.
- Review existing screenshots if available.
- Use the existing design tokens. Do not create another colour system.

Do not invent features or remove existing functionality.

## 2. Design direction

Product: UniPilot AI — Your Academic AI Partner.

Visual identity:
- Cobalt Blue × Tangerine × Cloud White.
- Premium, clean, modern SaaS aesthetic.
- Strong visual hierarchy.
- Consistent typography and spacing.
- Professional academic productivity experience.
- Subtle borders and restrained shadows.
- Minimal unnecessary decoration.

Avoid:
- Excessive gradients.
- Purple and indigo styling.
- Glassmorphism.
- Excessive glow.
- Nested rounded cards.
- Oversized decorative illustrations.
- Fake statistics or placeholder functionality.

## 3. Global application layout

Redesign:

- Sidebar navigation.
- Top navigation bar.
- Main content container.
- Breadcrumbs.
- Page headers.
- User profile section.
- Notification area.
- Responsive navigation.
- Content spacing and alignment.

Keep navigation structure and existing routes functional.

## 4. Redesign every existing major page

Inspect the actual routes and redesign the following existing modules:

### A. Dashboard
- Clear welcome section.
- Academic overview.
- Existing module shortcuts.
- Recent activity.
- Study progress, only where supported by real data.
- Better visual hierarchy.

### B. Exam Rescue
- Clean exam preparation workspace.
- Subject and exam configuration.
- Existing learning and assessment controls.
- Clear progress and results presentation.

### C. Lecture-to-Learning
- Redesigned upload area.
- Attached materials section.
- Session cards.
- Generate Study Materials action.
- Generated learning resources workspace.
- Smart Notes, Flashcards, Viva, MCQs and diagrams presentation.

Do not change processing logic or API contracts.

### D. User Interaction
- Modern AI conversation workspace.
- Chat history/sidebar.
- Message layout.
- User and assistant message distinction.
- Input area.
- Existing attachment and context controls.
- Clear loading and processing states.

### E. Settings
- Student profile.
- AI Model Keys / BYOK.
- Provider configuration.
- Security and session settings.
- Existing model selection functionality.
- Prepare a visually consistent section for future Image Generation settings, but do not implement new provider functionality here.

### F. Authentication pages
- Login.
- Registration.
- Password recovery, if present.
- Consistent visual identity and responsive layouts.

Also inspect and redesign any other major existing routes discovered in the project.

## 5. Component consistency

Create or improve reusable components where appropriate:

- PageHeader.
- Sidebar.
- Topbar.
- StatCard.
- FeatureCard.
- ActionButton.
- EmptyState.
- LoadingState.
- SectionHeader.
- StatusBadge.
- Modal and Dialog.
- Form controls.

Reuse existing components whenever possible. Avoid duplicate implementations.

## 6. Responsive design

Test layouts at:
- Desktop: 1440px.
- Laptop: 1280px.
- Tablet: 768px.
- Mobile: 390px.

Ensure:
- No horizontal overflow.
- Sidebar behaves appropriately.
- Forms remain usable.
- Cards adapt to available space.
- Navigation remains accessible.
- Text is readable.

## 7. Preserve existing functionality

STRICT RULES:

- Do not modify backend services.
- Do not change API contracts.
- Do not modify database schemas.
- Do not break authentication.
- Do not break routing.
- Do not remove existing buttons or features.
- Preserve BYOK and user isolation.
- Preserve file uploads and AI generation integrations.
- Do not replace real functionality with mock data.
- Do not add unnecessary dependencies.
- Avoid changing business logic.

If a UI issue requires a functional change, document it separately and request approval before modifying it.

## 8. Visual verification

Do not rely only on successful compilation.

Run the application and inspect the rendered pages.

Verify:
- All major pages.
- Navigation.
- Forms.
- Dialogs.
- Responsive layouts.
- Loading, empty and error states.
- Existing interactions.

Capture screenshots where possible.

## 9. Validation and documentation

- Run frontend production build.
- Run all existing frontend tests.
- Fix regressions caused by the redesign.
- Update prompts/PROGRESS.md.
- Update prompts/CHANGELOG.md.
- Update prompts/DESIGN_SYSTEM.md if additional reusable patterns are introduced.

Create:

phase_prompts/UI_TASK_02_REPORT.md

Include:
1. Pages redesigned.
2. Components created or modified.
3. Screenshots and visual verification.
4. Responsive testing results.
5. Build and test results.
6. Existing functionality verified.
7. Remaining visual issues.

## STRICT EXECUTION RULE

Complete only UI Task 02.

Do not install metal-fx, bot-avatars, voice-ring or voice-glow yet. Those belong to UI Task 03 and UI Task 04.

Do not start UI Task 03 automatically.

After completing the redesign, generate the report and STOP. Wait for my approval.