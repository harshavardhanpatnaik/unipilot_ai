# UNIPILOT AI — PHASE 4: CONTEXT-AWARE CONVERSATIONAL IMAGE AGENT & SELF-IMPROVING PREFERENCE MEMORY

## 1. OBJECTIVE
Build an end-to-end **Conversational Image Generation & Preference-Learning Loop** inside the AI Academic Assistant (`/user-interaction`) that connects seamlessly to the existing **Image Studio** backend service:
1. **Intent Detection & Context-Aware Prompt Polishing:** When a user asks to generate, draw, illustrate, or visualize an image in chat—even with a short, vague, or unstructured request (e.g., *"generate an image for this"*, *"make a diagram of how functions work"*)—the agent uses:
   - The recent conversation history & active topic
   - The user's persistent **Image Style Instructions** (stored in DB per user)
   to synthesize a detailed, structured, high-clarity image generation prompt via the user's active BYOK LLM.
2. **Real Image Studio Pipeline Execution & Inline Chat Card:** Trigger the existing real Image Studio generation pipeline (no mock images), stream/poll job progress inline inside the chat bubble, and display the completed generated image directly in the conversation inside a sculpted Claymorphism card.
3. **Interactive Satisfaction Check & Persistent Image Instructions Memory:** Below every generated image in chat, render tactile feedback controls (**Satisfied ✓** / **Improve / Give Feedback ✕**). Any feedback or style preference is summarized and persisted into the user's `imageInstructions` profile so **all future conversations** automatically apply those learned preferences when polishing image prompts.

---

## 2. DATABASE & USER PREFERENCE SCHEMA (`backend/`)
Inspect `backend/src/models/User.js` (or user preferences/settings model):
1. Add a persistent `imageInstructions` field (String, default `""`, max ~1500 chars) and optional `imagePreferencesHistory` array (last 10 feedback notes) to the User / UserSettings schema.
2. Add clean REST endpoints (e.g., under `backend/src/routes/user.routes.js` or `image.routes.js`):
   - `GET /api/v1/images/instructions` — Fetch the user's saved `imageInstructions`.
   - `PUT /api/v1/images/instructions` — Update/overwrite or clear `imageInstructions` directly (so users can also view/edit their saved style rules in Settings or Chat).
   - `POST /api/v1/images/feedback` — Accepts `{ jobId, messageId, satisfied: boolean, feedbackText?: string, polishedPrompt: string }`:
     - If `satisfied: true`, records positive reinforcement.
     - If `satisfied: false` with `feedbackText` (or quick tags like *"Simpler layout"*, *"Clearer labels"*, *"Brighter palette"*, *"More detailed"*), uses the active BYOK LLM to merge the new preference cleanly into `user.imageInstructions` without losing prior rules, saves it to MongoDB, and returns the updated `imageInstructions` (plus an optional `regeneratedJob` if the user clicks "Regenerate with this feedback").

---

## 3. BACKEND: CONVERSATIONAL IMAGE INTENT, PROMPT POLISHER & JOB LINKING
Inspect `backend/src/services/conversation.service.js`, `backend/src/controllers/chat.controller.js`, and the existing Image Generation service (`backend/src/services/imageGeneration.service.js` / `image.controller.js`):

1. **Image Generation Intent Detection:**
   - Detect when a user message in AI Academic Assistant requests an image/diagram/illustration/visual (via lightweight intent classification or structured tool/action detection in the chat pipeline—ensuring normal text Q&A remains unaffected).
2. **Two-Stage Prompt Polishing Pipeline:**
   - Gather:
     a) `userMessage` (raw unstructured request)
     b) `recentMessages` (last 6 messages of the current conversation for topic context)
     c) `user.imageInstructions` (persistent style preferences learned from previous sessions)
   - Use the user's active BYOK chat model with a dedicated **Prompt Polisher System Prompt** to produce:
     - `polishedPrompt`: Rich, descriptive, well-structured prompt combining the conversation's academic/visual subject + user's saved `imageInstructions` + clear composition/lighting/labeling guidance.
     - `aspectRatio`: Smart default (`16:9` for diagrams/landscapes, `1:1` for icons/concepts, `3:4` for infographics) unless specified by the user.
3. **Trigger Real Image Studio Generation:**
   - Call the existing Image Studio job creation service (`createImageGenerationJob`) using the user's active session/Google Flow configuration and `polishedPrompt`.
   - Store structured image metadata on the assistant message (`message.metadata` or `message.imageJob`: `{ jobId, rawPrompt, polishedPrompt, aspectRatio, status, imageUrl, feedbackState }`) so reloading chat history preserves the rendered image and feedback status.
   - Return immediate job tracking info to the chat frontend so it can show a live clay progress indicator while Image Studio generates the image, then render the completed `imageUrl`.

---

## 4. FRONTEND: INLINE CLAY IMAGE CARD & SATISFACTION FEEDBACK UI (`UserInteractionPage.jsx`)
Inspect `frontend/src/pages/UserInteractionPage.jsx` and `frontend/src/services/image.service.js`:

1. **Polished Prompt Transparency Pill:**
   - Inside the assistant's image response bubble, show a collapsible/subtle **"Polished Prompt & Applied Preferences"** pill (`clay-recessed-ivory`) so the user can see how their rough prompt + saved Image Instructions were combined.
2. **Live Generation State -> Completed Clay Image Card:**
   - While `status` is `queued` or `running`, render an animated Claymorphism progress card inside the chat bubble polling the existing job status endpoint until `completed` or `failed`.
   - Once `completed`, render the real generated image inside a framed **Claymorphism Image Card** (`clay-surface-ivory`, rounded-2xl, responsive aspect ratio) with quick action pills:
     - **Download Image**
     - **Open in Image Studio** (navigates to `/image-generation` with prompt pre-loaded if desired)
3. **Interactive Satisfaction & Feedback Controls (Below the Image):**
   - Render a tactile feedback bar (`clay-recessed-ivory`) asking: *"Are you satisfied with this generated image?"*
     - **Satisfied (`✓ Yes, looks great`):** Tactile Sage/Forest pill button (`clay-pill-sage`). Clicking marks `feedbackState = 'satisfied'`, shows a subtle confirmation badge (*"Style preference reinforced"*), and saves positive signal.
     - **Not Satisfied / Tweak (`✕ Needs changes`):** Tactile Terracotta outline/pill button. Clicking opens an inline compact feedback drawer right inside the card with:
       - Quick-select clay chips (e.g., `Simpler & cleaner`, `Better text labels`, `More realistic`, `Diagram / flowchart style`, `Brighter colors`)
       - A custom text input (*"Tell me what to improve for this & future images..."*)
       - Two action buttons: **"Save Preference Only"** and **"Update Instructions & Regenerate"** (which updates `imageInstructions` in DB and immediately generates an improved image in chat!).
4. **Saved Image Instructions Indicator in Chat & Settings:**
   - Add a small **"Image Memory"** pill button in the AI Assistant top bar (and a section in `SettingsPage.jsx`) where the user can view, edit, or reset their accumulated `imageInstructions` anytime.

---

## 5. PRESERVATION & VERIFICATION
- Preserve all existing `New_Claymorphism` design tokens, typography, and layout across every page.
- Do not break existing standalone `/image-generation` (Image Studio) functionality or Google Flow automation.
- Run `npm run build` and `npm test` in `frontend/` and backend test suites.
- Verify in Playwright / live browser:
  1. Ask a vague prompt in chat after discussing a topic (e.g., discuss Python functions, then say *"generate a visual diagram for this"*).
  2. Verify the prompt is polished using conversation context + any saved `imageInstructions`, triggers Image Studio generation, and displays the image inline in chat.
  3. Test clicking **Needs changes**, entering feedback (e.g., *"Always use clean minimal vector diagrams with dark labels"*), verifying `imageInstructions` updates in DB, and confirming a **brand-new conversation** automatically applies that saved instruction to its polished image prompt.
- Do not run any git reset/commit commands.