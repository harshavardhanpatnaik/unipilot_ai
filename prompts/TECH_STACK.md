# UniPilot AI – Technology Stack Specification

Act as a senior technology architect.

Create a detailed `TECH_STACK.md` documenting the exact technologies required to develop UniPilot AI.

## 1. Core Stack – MERN

Document the following:

Frontend:
- React.
- JavaScript or TypeScript (recommend one and justify).
- Vite.
- React Router.
- Tailwind CSS or another justified styling approach.
- Reusable component architecture.

Backend:
- Node.js.
- Express.js.
- REST API.
- Authentication middleware.
- Validation middleware.

Database:
- MongoDB.
- Mongoose.
- Proper schema validation and indexing.

## 2. AI Frameworks

Evaluate and document JavaScript-compatible options:
- LangChain.js.
- LangGraph.js.

Explain their roles in:
- LLM integration.
- Prompt management.
- Tool calling.
- Agent workflows.
- State management.
- Structured outputs.

Prefer LangChain.js and LangGraph.js to maintain the MERN-compatible architecture.

Do not automatically introduce Python or FastAPI.

## 3. BYOK Provider Integrations

Document provider adapters for:
- OpenRouter.
- Google Gemini.
- Groq.
- Other compatible OpenAI-style APIs.

Requirements:
- Dynamic provider selection.
- Dynamic model selection.
- User-specific API keys.
- Provider-specific configuration.
- Connection testing.
- Error handling.
- Model compatibility validation.

Do not hardcode provider keys.

## 4. Document Processing

Evaluate suitable libraries for:
- PDF text extraction.
- PPT/PPTX text extraction.
- DOCX processing if required.
- File validation.
- Text normalization.

## 5. Audio and Video Processing

Evaluate tools for:
- Audio transcription.
- Video audio extraction.
- Audio format handling.
- Live microphone recording.
- Processing progress.

Keep transcription provider selection configurable.

Do not promise unlimited free transcription.

## 6. Image Generation

Document optional integration approaches:
- Official supported image-generation APIs.
- Compatible external image services.
- Browser automation only as an optional, user-authorized approach.

Do not assume an API or service is available without verifying its support.

## 7. Supporting Technologies

Evaluate:
- File storage.
- Authentication.
- Password hashing.
- Encryption.
- Logging.
- Testing.
- Deployment.

## 8. Technology Decision Table

For every selected technology, provide:
- Technology name.
- Purpose.
- Why it is selected.
- Alternative options.
- Important limitations.

## 9. Compatibility Rules

Avoid:
- Unnecessary dependencies.
- Duplicate libraries.
- Unsupported packages.
- Technologies that conflict with the MERN architecture.

Prefer maintained, stable and compatible versions. Do not invent version numbers. Verify current versions during implementation.

Create only `TECH_STACK.md`. Do not install packages or generate source code.