# UNIPILOT AI — COMPLETE UI/UX QUALITY TRANSFORMATION
## PRE-TASK-03 VISUAL CORRECTION AND ACCEPTANCE

This is a critical UI quality improvement task.

The previous UI migration work changed many colour tokens but did not sufficiently transform the actual user experience.

The latest browser screenshots show that several pages still look like basic forms and rectangular cards with limited visual hierarchy, minimal interaction and inconsistent typography.

I want you to substantially improve the complete frontend experience.

IMPORTANT: I supplied an HTML file called "AURORA — A Living Field of Light" earlier.

That file is NOT the design or theme I want for UniPilot AI.

It is provided ONLY as a reference for the level of frontend implementation and interactivity Claude Code can achieve.

Study its implementation techniques, such as:
- Advanced typography.
- Animated headings.
- Interactive buttons.
- Magnetic hover effects.
- Pointer-responsive effects.
- 3D card interactions.
- Scroll-triggered animations.
- Smooth section transitions.
- Interactive visualizations.
- Responsive navigation.
- Animated modals.
- Canvas-based effects.
- Reduced-motion support.

Do not copy AURORA's dark purple theme, content, layout, particle organism or landing-page structure.

UniPilot AI must retain its own academic AI product identity.

# PART 1 — ESTABLISH THE DESIGN IDENTITY

Use the approved UniPilot AI brand:

Cobalt Blue × Tangerine × Cloud White.

Core colours:
- Cobalt Ink: #17233F
- Cobalt Blue: #356AE6
- Tangerine: #F08A4B
- Cloud White: #F3F5F8
- White surfaces: #FFFFFF
- Primary text: #202938
- Secondary text: #687386
- Borders: #E1E6EF

Typography:
- Manrope for headings.
- Inter for body text and interface elements.
- JetBrains Mono for technical metadata and code.

You may improve the palette with appropriate shades, subtle gradients, transparent surfaces and depth.

Do not make every component orange or blue. Use a balanced visual system.

Create a cohesive design language with:
- Display typography.
- Heading hierarchy.
- Body typography.
- Label typography.
- Consistent spacing.
- Border-radius scale.
- Elevation and shadow scale.
- Focus and interaction states.
- Surface hierarchy.
- Animation timing and easing tokens.

# PART 2 — TYPOGRAPHY TRANSFORMATION

Typography must be visibly different and substantially better.

Implement:
- Distinctive large page headings.
- Strong section headings.
- Clear card titles.
- Better body text readability.
- Consistent font weights.
- Appropriate letter spacing.
- Responsive font sizes using clamp() where useful.
- Improved line heights.
- Consistent technical metadata styling.

Use Manrope and Inter consistently.

Do not simply add font classes to a few headings.

Audit all major pages and shared components.

# PART 3 — COMPLETE COMPONENT REDESIGN

Redesign the appearance and behaviour of:

1. Sidebar.
2. Top navigation.
3. Page headers.
4. Cards and panels.
5. Buttons.
6. Inputs and textareas.
7. Dropdowns and selectors.
8. Tabs.
9. Badges.
10. Alerts.
11. Modals.
12. Tooltips.
13. Tables.
14. Progress indicators.
15. Loading skeletons.
16. Empty states.
17. Error states.
18. Success states.
19. File upload areas.
20. AI message bubbles.
21. Chat composer.
22. Generated-content viewers.

Do not leave major components using inconsistent legacy styles.

Create reusable components and variants where useful.

# PART 4 — ADVANCED INTERACTIVITY

Build a coherent interaction system inspired by the implementation quality of the AURORA reference.

## A. Buttons
- Smooth hover transitions.
- Subtle scale and lift.
- Press feedback.
- Appropriate magnetic movement for selected primary actions.
- Animated loading state.
- Clear disabled state.
- Accessible focus ring.

## B. Cards
- Smooth hover elevation.
- Subtle 3D tilt on selected interactive cards.
- Pointer-following light or highlight effects where appropriate.
- Animated borders.
- Smooth transitions between states.

## C. Navigation
- Animated active indicator.
- Smooth tab transitions.
- Collapsible responsive sidebar.
- Polished dropdown transitions.
- Clear active and hover states.

## D. Scroll and entrance animations
- Section reveal.
- Staggered card entrances.
- Heading reveal.
- Subtle content transitions.
- Avoid excessive animation.

## E. Forms
- Smooth focus transitions.
- Animated validation feedback.
- Accessible error messages.
- Clear selected and filled states.

## F. AI-specific interactions
- Thinking indicators.
- Processing animations.
- Animated agent states.
- Response appearance.
- Citation interaction.
- Generated image reveal.
- Progress transitions.

Only use real application states. Never fabricate AI activity.

# PART 5 — PAGE-BY-PAGE TRANSFORMATION

## 1. Dashboard

Create a premium academic command centre.

Redesign:
- Welcome section.
- Academic overview.
- AI module shortcuts.
- Recent activity.
- Study progress.
- Quick actions.
- Empty states.

Use real API data only.

## 2. Exam Rescue

Transform it into a complete exam preparation workspace.

Redesign:
- Page header and subject selector.
- Exam overview.
- Uploaded syllabus and papers.
- Topic breakdown.
- Analysis action.
- Study timetable.
- Practice quizzes.
- Results and evaluation.
- Loading and empty states.

Improve screen-space utilisation and visual hierarchy.

## 3. Lecture-to-Learning

Transform it into a premium AI Learning Studio.

Redesign:
- Session selector.
- Session header.
- Upload workspace.
- Attached materials.
- Generate Study Materials action.
- Six tabs.
- Smart Notes.
- Flashcards.
- Viva Simulator.
- MCQ assessment.
- Architecture Diagram.
- Processing states.
- Generated resource presentation.

Make the upload and learning workflow visually clear.

## 4. User Interaction

Transform it into a polished academic AI workspace.

Redesign:
- Conversation sidebar.
- Main chat panel.
- Welcome screen.
- Assistant header.
- Message bubbles.
- Assistant identity.
- Citations.
- Image generation.
- Context selection.
- Chat composer.
- Attachment controls.
- Processing and streaming states.

Pay special attention to text/background contrast. No dark text on dark backgrounds.

## 5. Settings

Redesign:
- Student profile.
- AI provider cards.
- BYOK configuration.
- Model selection.
- API key controls.
- Security and sessions.
- Image generation settings when implemented.

## 6. Authentication and global pages

Redesign:
- Login.
- Register.
- Not Found.
- Global loading indicators.
- Root layout.
- Sidebar and topbar.

Already-compliant pages should be improved only when genuine visual deficiencies exist.

# PART 6 — RESPONSIVE DESIGN

Implement intentional responsive layouts.

Desktop:
- Full sidebar.
- Balanced content width.
- Proper grid layouts.
- Consistent spacing.

Tablet:
- Adapted sidebar.
- Reflowed cards.
- Proper navigation.

Mobile:
- Compact navigation.
- Touch-friendly buttons.
- Stacked layouts.
- Appropriate typography.
- No horizontal overflow.

Test actual viewport sizes.

# PART 7 — ANIMATION ENGINEERING

Build reusable animation primitives instead of writing unrelated effects repeatedly.

Possible techniques:
- CSS transitions and keyframes.
- IntersectionObserver.
- requestAnimationFrame.
- Pointer events.
- CSS custom properties.
- Canvas only when it materially improves the experience.

Avoid:
- Excessive continuous animations.
- Unnecessary Three.js scenes.
- Heavy effects on every card.
- Animations that interfere with reading.
- Effects that make low-end devices slow.

Respect prefers-reduced-motion.

# PART 8 — PRESERVE EXISTING FUNCTIONALITY

This task is a frontend visual and interaction improvement.

Do not break:
- Authentication.
- Backend APIs.
- BYOK security.
- LangGraph workflows.
- File uploads.
- Lecture processing.
- Exam analysis.
- Conversation history.
- Image generation.
- Database operations.
- Existing routes.
- User isolation.
- Existing state management.

Do not replace real functionality with mock interfaces.

Do not introduce fake data or fake AI agents.

# PART 9 — IMPLEMENTATION ORDER

Work in this exact sequence:

TASK A — Global foundation
- Design tokens.
- Fonts.
- Typography scale.
- Shared components.
- Sidebar.
- Header.
- Buttons.
- Cards.
- Inputs.
- Tabs.
- Modal system.
- Reusable animation primitives.

TASK B — Exam Rescue complete visual redesign.

TASK C — Lecture-to-Learning complete visual redesign.

TASK D — User Interaction complete visual redesign.

TASK E — Dashboard, Settings, authentication and remaining pages audit and refinement.

TASK F — Global interaction polish, animation refinement, responsiveness and accessibility.

Do not attempt a blind one-shot rewrite.

Complete one task at a time.

# PART 10 — STRICT VISUAL ACCEPTANCE CRITERIA

A task is not complete just because:
- Colours changed.
- Font classes were added.
- Build passes.
- Tests pass.
- Components still render.

A task is complete only when:

1. Actual page layout is meaningfully improved.
2. Typography hierarchy is visibly improved.
3. Major components are redesigned.
4. Hover interactions work.
5. Animations work smoothly.
6. Active and focus states are polished.
7. Responsive layouts are checked.
8. Text contrast is correct.
9. Existing functionality remains intact.
10. Actual browser screenshots demonstrate the improvements.

For each page, capture:
- Initial page view.
- Main interaction states.
- At least one hover/active state where relevant.
- Mobile layout.

Compare screenshots with the previous version.

Report actual changes, not intended changes.

# PART 11 — FINAL VERIFICATION

Run:
- Production build.
- All existing frontend tests.
- Relevant interaction tests.
- Browser console checks.
- Responsive checks.
- Regression checks for existing features.

Record:
- Modified files.
- Components created or reused.
- Visual improvements.
- Interactions implemented.
- Animation behaviour.
- Test results.
- Build results.
- Screenshots.
- Remaining limitations.

Update the existing UI task reports and CHANGELOG.

# EXECUTION RULE

This is the final visual quality correction before continuing UI Task 03 animations.

Start with TASK A — Global foundation.

Inspect the actual application first. Create a plan, then implement.

Do not install bot-avatars, metal-fx, voice-ring or voice-glow again if they are already installed.

Do not remove the completed BotAvatar integration.

Complete TASK A, run verification, inspect the browser, provide a report and STOP for approval.

After approval, continue with TASK B.

Do not automatically proceed through all tasks.

FINAL GOAL:

UniPilot AI must look and feel like a professionally designed, premium academic AI SaaS platform.

Every important section, font, card, button, navigation element, hover state, transition and interaction must receive proper attention.

This is a genuine UI/UX transformation, not a colour migration.