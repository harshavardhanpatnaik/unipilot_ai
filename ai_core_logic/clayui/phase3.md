# UNIPILOT AI — PHASE 3: PROVIDER-AGNOSTIC STUDENT-FRIENDLY SYSTEM PROMPT & RICH MARKDOWN RENDERING

## 1. OBJECTIVE
Fix two critical UX issues in the AI Academic Assistant (`/user-interaction`):
1. **Provider-Agnostic Student-Friendly System Prompt:** Currently, responses use overly complex, textbook-heavy terminology even for simple beginner questions, and behavior varies across BYOK providers (Gemini, Groq, OpenRouter, OpenAI, Anthropic). Enforce a unified, provider-agnostic system prompt on the backend so **every** provider explains concepts simply, clearly, and adaptively.
2. **Rich Markdown & Code Block Rendering (No Raw `**` or `###` Symbols):** Currently, assistant responses display raw Markdown syntax (`**bold**`, `### headings`, `` `code` ``, `---`) as plain text. Render all assistant messages as clean, styled rich typography with proper headings, bold text, bullet lists, tables, and dark-forest clay code blocks with a copy button.

---

## 2. BACKEND: UNIFIED PROVIDER-AGNOSTIC SYSTEM PROMPT
Inspect `backend/src/ai/llm/byokChatModel.js` and the AI Academic Assistant chat controller/service (`backend/src/controllers/chat.controller.js` or `userInteraction` service):

1. **Inject a Master Academic Tutor System Prompt Across ALL Providers:**
   - Ensure the system message is prepended identically regardless of whether the active BYOK provider is Google Gemini, Groq Cloud, OpenRouter, OpenAI, or Anthropic.
   - Use these exact behavioral instructions in the system prompt:
     ```text
     You are UniPilot AI, a friendly, clear, and encouraging personal academic tutor for college students.

     TEACHING & EXPLANATION RULES:
     1. Match Difficulty to the Question:
        - If the user asks a basic or introductory question (e.g., "what is X?"), explain it in simple, beginner-friendly language first using a real-world analogy—avoid heavy jargon like "processor register allocations" or "multi-paradigm" unless specifically asked.
        - Start with a 2-sentence plain-English definition, followed by 3–4 short bullet points, a tiny 3-line beginner example, and exam-ready key takeaways.
        - Only go into advanced/deep technical detail when the user asks follow-up questions or requests advanced/exam-level depth.
     2. Structure & Readability:
        - Keep paragraphs short (2–3 lines max).
        - Use clean headings (`###`), bullet points, bold key terms, and fenced code blocks (```language) for any code.
        - End with one short, helpful follow-up suggestion.
     3. Grounding:
        - When subject notes or syllabus context are attached, prioritize accurate answers grounded in those materials.
     ```
2. **Verify Provider Compatibility:**
   - Confirm that Gemini (`SystemMessage` / `systemInstruction`), Groq, OpenRouter, OpenAI, and Anthropic all properly receive and honor this system prompt without throwing role-ordering errors.

---

## 3. FRONTEND: RICH MARKDOWN & CODE RENDERER IN `UserInteractionPage.jsx`
Inspect `frontend/src/pages/UserInteractionPage.jsx` where assistant messages are rendered:

1. **Install or Use Proper Markdown Renderer:**
   - Check `frontend/package.json` for `react-markdown` and `remark-gfm` (install them if not already present, or build a clean, XSS-safe Markdown + GFM parser).
   - Wrap assistant message content in `<ReactMarkdown remarkPlugins="{[remarkGfm]}">` with custom Claymorphism-styled components:
     - **Headings (`h1`, `h2`, `h3`):** `Baloo 2` font, `text-clay-forest` (`#16302B`), clear top/bottom spacing (`mt-4 mb-2 font-bold`).
     - **Paragraphs (`p`):** `Nunito` font, `text-clay-forest/90 leading-relaxed mb-2.5`.
     - **Bold (`strong`):** `font-bold text-clay-forest`.
     - **Lists (`ul`, `ol`, `li`):** Proper disc/decimal list styling (`pl-5 space-y-1.5 mb-3`), never raw `*` or `1.` text.
     - **Inline Code (`code`):** Soft recessed Sage/Ivory pill (`bg-clay-sage/30 text-clay-forest px-1.5 py-0.5 rounded-md font-mono text-sm`).
     - **Fenced Code Blocks (`pre`):** Styled inside a **Deep Forest Charcoal (`#16302B`)** recessed clay container (`clay-recessed-forest`) with language label header, horizontal scroll for long lines, and a working **"Copy Code"** pill button.
     - **Horizontal Rule (`hr`):** Subtle warm divider (`border-clay-forest/15 my-3`) instead of raw `--` or `---`.
     - **Blockquotes (`blockquote`):** Left Terracotta accent bar (`border-l-4 border-clay-terracotta pl-3 italic`).

---

## 4. VERIFICATION
1. Run `npm run build` and `npm test` in `frontend/` to ensure zero build or test regressions.
2. Test in the browser at `http://localhost:5173/user-interaction` by asking `"what is python"`:
   - Confirm the response uses simple, easy-to-understand language (no overwhelming jargon).
   - Confirm there are **zero** raw `**`, `###`, or `---` characters visible—all headings, bold words, bullet lists, and code blocks render cleanly.
3. Switch provider (e.g., Gemini <-> Groq/OpenRouter) and verify the same simple, structured teaching style is preserved across providers.
4. Keep the existing `New_Claymorphism` UI intact and do not run git reset/commit commands.