# UNIPILOT AI — PHASE 2: AI CHAT IMPROVEMENT & INTELLIGENT IMAGE INTENT ROUTING

## OBJECTIVE

Implement Phase 2 of UniPilot AI using the existing, verified MERN architecture.

Phase 1 audit report:
CORE_AI_BACKEND_AUDIT.md

The existing AI chat already supports real inference using user-configured BYOK credentials.

Do not rebuild the chat system.

Your task is to improve the existing chat backend, fix conversation history handling, implement intelligent image-generation intent detection, and create an AI-powered image prompt enhancement service.

Google Flow authentication and browser automation are explicitly reserved for Phase 3 and Phase 4.

## STRICT RULES

1. Inspect the actual existing implementation before modifying files.
2. Reuse existing BYOK infrastructure.
3. Do not introduce shared developer API keys.
4. Do not replace existing providers or model adapters.
5. Preserve existing API contracts wherever possible.
6. Preserve user authentication and MongoDB ownership isolation.
7. Do not implement Google Flow automation in this phase.
8. Do not install Python or Playwright dependencies in this phase.
9. Do not generate mock images or placeholder image URLs.
10. Do not silently fall back to DALL-E, Mermaid or another image provider.
11. Do not claim image generation is complete.
12. Implement only the tasks described below.

---

## TASK 1 — FIX CONVERSATION HISTORY MESSAGE ROLES

Inspect:

backend/src/services/conversation.service.js

Current audit finding:

Assistant messages are incorrectly constructed as SystemMessage instead of AIMessage.

Required:

- Import AIMessage from the existing LangChain Core package.
- Convert historical assistant messages into AIMessage.
- Keep user messages as HumanMessage.
- Keep system instructions as SystemMessage.
- Preserve message ordering.
- Preserve the existing context window limit.
- Preserve citations and academic context.
- Ensure current user messages are not duplicated in history.

Add or update tests to verify correct message-role construction.

---

## TASK 2 — INTELLIGENT IMAGE INTENT DETECTION

Current implementation uses basic regex matching.

Replace or extend this with a reliable intent-detection service using the authenticated user's existing BYOK model.

Create, if appropriate:

backend/src/services/image/imageIntent.service.js

The service should distinguish:

A. NORMAL_CHAT

Examples:
- Explain machine learning.
- What is an operating system?
- Write a Java program for sorting.
- Explain this mathematical formula.

B. IMAGE_GENERATION

Examples:
- Generate an image of a futuristic city.
- Create a picture of a robot.
- I want a cinematic wallpaper.
- Visualize the water cycle.
- Draw a diagram of the solar system.

C. IMAGE_EDITING_OR_FOLLOW_UP

Examples:
- Make the previous image brighter.
- Change its background.
- Generate another variation.

Do not automatically classify every mention of an image as an image-generation request.

For example:
"Explain how image generation works" is NORMAL_CHAT.

Use structured output with a predictable schema:

{
  "intent": "NORMAL_CHAT | IMAGE_GENERATION | IMAGE_EDITING_OR_FOLLOW_UP",
  "confidence": 0.0,
  "subject": "description",
  "reason": "brief explanation"
}

Requirements:

- Validate model output.
- Handle malformed JSON.
- Use sensible conservative classification.
- Handle provider failures without losing the user's original message.
- Never execute image-generation workflows in this phase.
- Avoid unnecessary multiple LLM calls for ordinary chat.

---

## TASK 3 — IMAGE PROMPT ENHANCEMENT

Create:

backend/src/services/image/promptEnhancer.service.js

Implement:

enhanceImagePrompt(userPrompt, context, userId)

Use the user's existing BYOK-configured LLM.

Convert simple user requests into detailed visual prompts.

The enhanced prompt should consider:

- Main subject.
- Environment and background.
- Composition and camera angle.
- Lighting.
- Colour palette.
- Visual style.
- Texture and detail.
- Aspect ratio when specified or appropriate.
- Image quality.

Example:

User prompt:
"Generate a futuristic city."

Enhanced prompt:
A highly detailed cinematic futuristic metropolis with towering architectural structures, illuminated blue and cyan energy systems, atmospheric depth, advanced transportation infrastructure, realistic environmental lighting, sophisticated composition and intricate surface details.

The result must preserve the user's original intent.

Do not invent unrelated objects or details.

Do not add text, logos or watermarks unless requested.

The enhancer must return structured data containing:

{
  "originalPrompt": "...",
  "enhancedPrompt": "...",
  "provider": "...",
  "model": "..."
}

The enhanced prompt must be suitable for a future Google Flow generation worker.

---

## TASK 4 — INTEGRATE WITH EXISTING CHAT ARCHITECTURE

Inspect:

- conversation.service.js
- conversation.controller.js
- conversation.routes.js
- conversation.model.js
- imageJob.model.js
- existing image job services

Implement intelligent routing without breaking normal conversations.

Expected behaviour:

NORMAL_CHAT:
- Use existing BYOK chat service.
- Return actual AI-generated answer.
- Save messages and conversation history.

IMAGE_GENERATION:
- Detect intent.
- Enhance the image prompt.
- Prepare a structured image-generation request for future phases.
- Do not claim an image has been generated.
- Do not return mock image URLs.
- Do not trigger existing placeholder or fallback image-generation implementations.

IMAGE_EDITING_OR_FOLLOW_UP:
- Identify whether sufficient previous image context exists.
- If not, request clarification.
- Do not invent previous image details.

Keep the architecture ready for Phase 4 Google Flow integration.

---

## TASK 5 — ERROR HANDLING

Handle:

- Missing BYOK configuration.
- Invalid API keys.
- Provider timeout.
- Rate limiting.
- Invalid structured output.
- Prompt enhancement failure.
- Unsupported provider/model.
- Invalid user input.

Never expose API keys, session tokens or sensitive provider errors.

If intent detection fails, preserve normal chat behaviour rather than losing the message.

---

## TASK 6 — TESTING

Add tests for:

1. Correct HumanMessage, AIMessage and SystemMessage construction.
2. Normal questions classified correctly.
3. Image requests classified correctly.
4. Image-related educational questions not misclassified.
5. Image editing follow-ups.
6. Prompt enhancement output validation.
7. Missing BYOK configuration.
8. Provider failures.
9. User-level conversation isolation.
10. Existing chat regression tests.

Run the complete existing backend and frontend test suites.

Run the production build.

Do not modify unrelated UI pages.

---

## TASK 7 — DOCUMENTATION

Update:

- CORE_AI_BACKEND_AUDIT.md with Phase 2 implementation status.
- PROGRESS.md.
- CHANGELOG.md.
- API_DOCUMENTATION.md if API contracts change.

Create:

PHASE_2_IMPLEMENTATION_REPORT.md

Include:

- Files modified.
- Files created.
- Existing components reused.
- Intent detection behaviour.
- Prompt enhancement examples.
- API contract changes, if any.
- Tests executed and results.
- Build results.
- Remaining limitations.

## COMPLETION CONDITIONS

Phase 2 is complete only when:

- Existing chat still returns actual AI answers.
- Conversation history roles are correct.
- Image requests are intelligently identified.
- Detailed prompts are generated using the user's BYOK provider.
- Normal chat is not disrupted.
- No fake image generation or silent fallback exists.
- Tests and production build pass.

STOP AFTER PHASE 2.

Do not begin Google Flow Settings, authentication, Playwright installation or image-generation automation.

Wait for explicit approval before Phase 3.