UI TASK 03.1 — BOT AVATARS INTEGRATION

Integrate the Libraries.dev Bot Avatars package into UniPilot AI.

Documentation: https://libraries.dev/bots.html

1. Inspect first

Read AGENTS.md and DESIGN_SYSTEM.md.

Inspect the current React version.

Inspect existing AI agent architecture and LangGraph workflows.

Identify real agent execution states and loading states.

Identify existing avatar and status components.

Inspect package compatibility before installation.

2. Install

Install:

npm install bot-avatars

Use the documented React API:

import { BotAvatar } from 'bot-avatars';

Verify actual package exports and ensure the installed version supports the documented props.

3. Integration locations

Use avatars where they provide meaningful value:

A. User Interaction

Assistant identity avatar.

Assistant processing state.

Working state during actual response generation.

B. Exam Rescue

Relevant AI agent identities, if the architecture exposes separate agents.

Actual working states.

C. Lecture-to-Learning

Agent identities for actual processing stages, where supported.

Processing state indicators.

D. Other agent-related interfaces

Use different avatar shapes for distinct agents only when they represent real agents.

4. Animation states

Use:

default: idle.

working: actual agent execution.

sleeping: inactive agents, only where meaningful.

Do not show an agent as working when no operation is running.

Use suitable avatar types:

clover

star

flower

droid

ghost

cloud

alien

Choose shapes consistently with agent identity.

Use face="eyes" or face="mouth" appropriately.

5. Design requirements

Keep avatar sizes consistent.

Use colours compatible with Cobalt Blue × Tangerine × Cloud White.

Avoid excessive animations.

Use unique seeds when multiple avatars appear together.

Respect prefers-reduced-motion.

Ensure the existing UI remains visually consistent.

6. Technical requirements

Preserve all existing AI workflows and business logic.

Do not modify backend APIs.

Do not introduce mock agents.

Do not create fake execution states.

Avoid unnecessary component duplication.

Ensure avatars have accessible labels.

Ensure fallback behaviour if package rendering fails.

Verify performance with multiple avatars.

7. Validation

Run production build.

Run all existing frontend tests.

Verify default and working states.

Verify responsive layouts.

Inspect actual rendered avatars if browser access is available.

Confirm existing AI features still function.

8. Documentation

Update:

UI_TASK_03_PROGRESS.md

UI_TASK_03_REPORT.md

CHANGELOG.md

Report:

Package version.

Components modified.

Actual integration locations.

Avatar state mappings.

Test and build results.

Known limitations.

STRICT RULE:
Complete only UI Task 03.1.

Do not install metal-fx, voice-ring or voice-glow in this task.

Stop and wait for approval.

