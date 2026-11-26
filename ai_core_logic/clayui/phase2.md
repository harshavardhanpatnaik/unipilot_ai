Fix the AI Academic Assistant and BYOK provider configuration so that all providers use active, working FREE-tier models (as of November 2026) and dynamically fetch live models instead of relying on outdated/deprecated static lists.

### 1. Replace Outdated Static Models with Current Free-Tier Models (Nov 2026)
Inspect both frontend (`frontend/src/pages/SettingsPage.jsx`, `frontend/src/services/llm.service.js`) and backend (`backend/src/constants/llmProviders.js`, `backend/src/ai/llm/byokChatModel.js`, `backend/src/controllers/llm.controller.js`) and update the default/fallback model lists and validation whitelists to ONLY active free-tier models:

- **Google Gemini (Free Tier):**
  1. `gemini-3.8-flash` (Default — Latest flagship Flash model, free tier)
  2. `gemini-3.6-flash` (Fast multimodal, free tier)
  3. `gemini-3.5-flash-lite` (Ultra-fast, high free quota limits)
  4. `gemma-4-27b-it` (Open-weights free tier)
  *(Remove deprecated `gemini-1.5-flash`, `gemini-1.5-pro`, `gemini-2.0-flash-exp`, and `gemini-2.5-flash` from default lists, and auto-migrate any saved `gemini-2.5-flash` or `gemini-1.5-flash` config in DB/runtime to `gemini-3.8-flash` so existing users don't hit "Model not found" errors.)*

- **Groq Cloud (Free Tier):**
  1. `llama-3.3-70b-versatile` (High-reasoning free tier)
  2. `llama-3.1-8b-instant` (14,400 RPD high-volume free tier)
  3. `meta-llama/llama-4-scout-17b-16e-instruct` (Latest Llama 4 free tier)
  *(Remove deprecated `mixtral-8x7b-32768`.)*

- **OpenRouter (Strictly `$0` `:free` Models Only):**
  1. `google/gemma-4-26b-a4b-it:free` (Multimodal free)
  2. `nvidia/nemotron-3.5-super-vl:free` (1M context reasoning free)
  3. `nvidia/nemotron-3.5-lightning:free` (High-speed agentic free)
  4. `inclusionai/ling-3.2-flash:free` (Hybrid reasoning free)
  *(Ensure OpenRouter defaults ONLY to `:free` slug models so students never hit billing/402 errors.)*

### 2. Fix Dynamic Live Model Fetching ("Refresh Available Models")
- When the user clicks **Refresh Available Models** in Settings (or saves an API key), query the provider's live `/models` endpoint on the backend:
  - **Gemini:** `GET https://generativelanguage.googleapis.com/v1beta/models?key=API_KEY` (filter models supporting `generateContent` and exclude deprecated `1.0`/`1.5`/`2.5` entries).
  - **Groq:** `GET https://api.groq.com/openai/v1/models` (exclude `whisper` audio models from chat dropdown).
  - **OpenRouter:** `GET https://openrouter.ai/api/v1/models` (filter or prioritize models where `pricing.prompt === "0"` and `pricing.completion === "0"` / `:free` tag).
- Also allow a **"Custom Model ID"** input field in Settings so any new model ID can be entered manually if needed.

### 3. Fix Backend Model Execution in AI Academic Assistant & Exam Rescue
- Verify `backend/src/ai/llm/byokChatModel.js` passes the clean model ID properly (stripping any duplicate `models/` prefix for Gemini) and reads the user's active saved `selectedModel` from the database instead of any hardcoded fallback.
- Test end-to-end that selecting `gemini-3.8-flash` (or Groq/OpenRouter free models) in Settings immediately allows AI Academic Assistant (`/user-interaction`) and Exam Rescue (`/exam-rescue`) to respond without `"Model not found"` errors.
- Keep the existing `New_Claymorphism` UI intact and do not run git reset/commit commands.