# UI TASK 01 — UNIPILOT AI DESIGN SYSTEM & GLOBAL FOUNDATION

You are working on the existing UniPilot AI MERN application.

Your task is to establish a complete, production-ready global design system that will become the foundation for the upcoming UI redesign.

## 1. First inspect the existing project

Before making changes:

- Read `AGENTS.md`, `PROJECT.md`, `TECH_STACK.md`, `DESIGN_SYSTEM.md`, `FOLDER_STRUCTURE.md` and relevant implementation rules.
- Inspect the existing frontend architecture, CSS strategy, component library, global styles, themes, fonts and reusable components.
- Identify all existing design tokens and duplicated or conflicting styling rules.
- Check the React version and existing dependencies.
- Identify the pages and components that consume global design tokens.

Do not assume the existing architecture. Work with the actual codebase.

## 2. Design direction

Establish the following visual identity:

**UniPilot AI — Cobalt Blue × Tangerine × Cloud White**

### Colour palette

- Cobalt Ink: `#17233F`
- Deep Navy: `#243B64`
- Royal Blue: `#356AE6`
- Secondary Blue: `#527FEA`
- Light Blue: `#DCE8FF`
- Tangerine: `#F08A4B`
- Deep Tangerine: `#E47738`
- Light Tangerine: `#FFF0E5`
- Application Background: `#F3F5F8`
- Surface: `#FFFFFF`
- Primary Text: `#202938`
- Secondary Text: `#687386`
- Muted Text: `#8993A3`
- Borders: `#E1E6EF`

Define semantic tokens for primary, secondary, success, warning, error, information, surface, background, border and focus states. Ensure readable contrast.

## 3. Typography

Use:

- Manrope — headings and display text.
- Inter — body text, labels, buttons and general UI.
- JetBrains Mono — code, technical metadata and developer-oriented content.

Establish a consistent typography scale:

- Display
- H1
- H2
- H3
- H4
- Body large
- Body
- Body small
- Caption
- Overline
- Technical/monospace

Define font weights, line heights and responsive font sizing.

Use locally available fonts or a reliable font-loading approach. Avoid unnecessary external dependencies.

## 4. Spacing and component foundations

Create reusable design tokens for:

- Spacing scale
- Border radius
- Border widths
- Shadows
- Elevation
- Z-index layers
- Transitions
- Animation durations
- Container widths
- Responsive breakpoints
- Focus rings

Establish consistent base styles for:

- Buttons
- Inputs
- Textareas
- Selects
- Cards
- Badges
- Tooltips
- Dialogs
- Dropdowns
- Tabs
- Alerts
- Toasts
- Loading indicators

Do not rebuild every component unnecessarily. Reuse existing components and preserve their functionality.

## 5. Theme support

Inspect the current theme implementation.

If light/dark theme support already exists, update it using the new semantic tokens without breaking theme persistence.

If dark mode does not exist, do not introduce a large new theme architecture without necessity. Create a clean light theme foundation and prepare semantic tokens for future dark mode.

## 6. Animation foundation

Define reusable motion tokens and guidelines:

- Fast interaction: 120–160ms
- Standard transition: 180–240ms
- Larger transitions: 250–350ms

Use subtle motion. Respect `prefers-reduced-motion`.

Do not install or integrate Metal FX, Bot Avatars, Voice Ring or Voice Glow in this task. They belong to later tasks.

## 7. Implementation rules

- Keep the existing application architecture.
- Do not change backend code, APIs, database schemas or authentication.
- Do not modify business logic.
- Do not redesign individual pages yet.
- Do not remove existing features.
- Do not introduce unnecessary dependencies.
- Do not replace the existing component library without justification.
- Avoid excessive gradients, glassmorphism, purple/indigo styling, excessive glow and nested rounded cards.
- Avoid global CSS changes that unintentionally break existing layouts.
- Ensure the new tokens are backward-compatible where reasonably possible.

## 8. Validation

After implementation:

1. Run the frontend production build.
2. Run relevant existing frontend tests.
3. Check for CSS conflicts and broken component styles.
4. Check light/dark theme behaviour if supported.
5. Check keyboard focus and accessibility basics.
6. Inspect at desktop, tablet and mobile widths.
7. Identify any existing components that still use old hardcoded colours.

Do not claim visual verification unless you actually inspected the rendered application.

## 9. Documentation

Update:

- `prompts/DESIGN_SYSTEM.md`
- `prompts/PROGRESS.md`
- `prompts/CHANGELOG.md`

Document the new tokens, typography, component foundations, theme behaviour and validation results.

## 10. Final report

Create:

`phase_prompts/UI_TASK_01_REPORT.md`

Include:

- Existing design architecture discovered.
- Files created and modified.
- Final colour and typography tokens.
- Reusable components updated.
- Dependencies added or avoided.
- Theme support status.
- Build and test results.
- Known limitations.
- Screenshots or visual verification evidence, if available.
- Recommendations for UI Task 02.

**STRICT EXECUTION RULE:**

Complete only UI Task 01.

Do not start UI Task 02 or redesign individual pages.

After completing the task, stop and wait for my approval.