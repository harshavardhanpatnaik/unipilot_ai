# UniPilot AI – AI Agent Design and Workflow Specification

Act as a senior Agentic AI architect specializing in LangChain.js and LangGraph.js.

Create a detailed AI_AGENT_DESIGN.md.

Before writing, read PROJECT.md, REQUIREMENTS.md, ARCHITECTURE.md, TECH_STACK.md, API_DOCUMENTATION.md, SECURITY.md and DATABASE_SCHEMA.md.

## 1. Overall AI Architecture

UniPilot AI has exactly two primary academic AI agents:

1. Exam Rescue Agent.
2. Lecture-to-Learning Agent.

Use LangChain.js and LangGraph.js according to the documented technology architecture.

Do not introduce unnecessary agents or artificial agent hierarchies.

## 2. BYOK Integration – Mandatory

Every AI workflow must use the authenticated student's own provider configuration.

Workflow:
1. Receive an authenticated user request.
2. Resolve the user's LLM configuration from the backend.
3. Retrieve the user's selected provider and model.
4. Securely obtain the encrypted key and decrypt it server-side when required.
5. Initialize the provider-specific model adapter.
6. Execute the LangChain/LangGraph workflow.
7. Validate the generated result.
8. Return the result without exposing the key.

Never use a developer-owned shared key.

If the user's configuration is missing or invalid, stop the LLM workflow and request configuration.

## 3. Exam Rescue Agent

Design the complete workflow.

### Inputs
- Subject.
- Exam date.
- Daily available study hours.
- Syllabus PDFs.
- Previous question papers.
- Additional study materials.

### Workflow stages

Node 1 – Validate Exam Input
- Validate required details.
- Check supported files.
- Verify user ownership.

Node 2 – Document Extraction
- Extract syllabus content.
- Extract previous question paper text.
- Normalize extracted content.

Node 3 – Syllabus Understanding
- Identify modules and topics.
- Organize concepts hierarchically.
- Preserve source references.

Node 4 – Previous Paper Analysis
- Identify recurring topics.
- Count supported occurrences.
- Associate findings with source documents.
- Distinguish missing evidence from zero frequency.

Node 5 – Topic Prioritization
- Evaluate importance.
- Estimate difficulty.
- Assign priority.
- Explain the reasoning.
- Avoid unsupported claims.

Node 6 – Study Plan Generation
- Consider exam date.
- Consider available hours.
- Allocate time across topics.
- Include revision and practice.

Node 7 – Assessment
- Generate MCQs.
- Evaluate answers.
- Provide explanations.

Node 8 – Weak Topic Analysis
- Identify low-performing topics.
- Recommend additional study.

Node 9 – Revision Plan
- Update recommendations based on progress.

Define the LangGraph state, node inputs, outputs, transitions and failure paths.

## 4. Lecture-to-Learning Agent

### Inputs
- Multiple audio files.
- Multiple video files.
- PDFs.
- PPT/PPTX files.
- Supported live recordings.
- Optional supported video URLs.

### Workflow stages

Node 1 – Validate Session and Files.

Node 2 – Extract Audio and Transcribe.

Node 3 – Extract PDF Content.

Node 4 – Extract Presentation Content.

Node 5 – Normalize and Combine Content.

Node 6 – Preserve Source Attribution.

Node 7 – Understand Lecture Topics.

Node 8 – Generate Selected Learning Materials.

Node 9 – Evaluate Student Responses.

Node 10 – Identify Weak Topics and Recommend Revision.

Define each node, state fields, inputs, outputs, transitions and error handling.

## 5. Generated Content Types

Define structured output schemas for:
- **10-Section Academic Smart Notes**:
  1. `topicOverview`: Title, subject context, why it matters, 3-5 learning objectives.
  2. `detailedExplanations`: Array of `{ heading, explanation, technicalTerms: [{ term, definition }], examples: [string] }`.
  3. `importantDefinitions`: Array of `{ term, formalDefinition, simpleExplanation }`.
  4. `workingPrinciples`: Array of `{ principleName, mechanism, formulasOrRules: [string] }`.
  5. `practicalExamples`: Array of `{ title, problemStatement, stepByStepSolution: [string] }`.
  6. `comparisonTables`: Array of `{ title, columns: [string], rows: [[string]] }`.
  7. `visualFlow`: Array of `{ flowName, steps: [string], description }`.
  8. `examPoints`: `{ highYieldConcepts: [string], shortAnswerTips: [string], longAnswerOutlines: [{ question, outline: [string] }] }`.
  9. `quickRevision`: Array of bulleted high-yield summary points.
  10. `sourceReferences`: Array of `{ title, filename, pageOrSlide, snippet }`.
- **Active-Recall Flashcards**: Multi-style `{ front, back, style, difficulty, topic, hint }` where `style` is `definition`, `mechanism`, `why_how`, `comparison`, or `application`.
- **Diagnostic MCQs**: `{ question, options: [string], correctAnswer, explanation, difficulty, topic }`.
- **Oral Viva Simulator**: Question sets `{ question, style, difficulty, keyPointsExpected: [string], sampleIdealAnswer, examinerFollowUp }`.
- **Viva Answer Evaluation**: `{ score: 0-10, missingKeyPoints: [string], misconceptions: [string], feedback: string, modelAnswer: string }`.
- **Architecture Diagrams**: Valid Mermaid flowchart code (`graph TD` or `flowchart TD`) generated by BYOK LLM from lecture concepts.
- **Knowledge Evaluation & Weak Topics**: Topic mastery percentages, identified weak topics (<60%), and actionable revision suggestions.

Outputs must be validated before storage or display.

## 6. Source Grounding

All generated educational content should use the student's uploaded source material when available.

Preserve references to:
- Source file.
- Page number, when available.
- Slide number, when available.
- Timestamp, when available.

Clearly identify when an answer is inferred or when source information is insufficient.

## 7. User Interaction Agent (Academic Assistant)

UniPilot AI provides a dedicated interactive academic assistant workspace (`/user-interaction`):
- **Context Grounding Modes**:
  1. `general`: Broad academic guidance grounded in university-level best practices.
  2. `subject`: Grounded in all uploaded syllabus documents, materials, and notes under the selected Subject.
  3. `session`: Grounded strictly in the specific Learning Session's materials, transcripts, and generated deliverables.
- **Source Citation Protocol**: Every assistant response extracts and attaches source citation badges (`filename`, `page`/`slide`, `snippet`) linking student claims to course artifacts.
- **Human Feedback Loop**: Students can rate responses as helpful/unhelpful with optional qualitative notes, stored in `Conversation.messages[i].feedback`.

## 8. Shared AI Utilities

Document reusable modules:
- User-specific LLM resolver (`llmFactory.js`).
- Provider adapter (`gemini`, `groq`, `openrouter`, `openai`, `anthropic`).
- Prompt templates (`promptTemplates.js`).
- Structured output parser (`structuredParser.js`).
- Source context builder (`contextManager.js`, `sourceAttribution.js`).
- Token and context management.
- Retry and timeout handling (`BaseWorkflow.js`, `BYOKChatModel.js`).
- Safe logging (`logger.js`).
- Tenancy-isolated execution tracking (`executionTracker.js`).

## 9. Image Generation & Browser Automation (Playwright Human-in-the-Loop)

Shared image-generation tool usable across agents and user interaction:
- **Playwright Automation Manager**: Located in `backend/src/services/image/browserAutomation.service.js`.
- **Challenge Detection & Safety**: Automatically detects 2-Step Verification (2FA), CAPTCHA, or login prompt walls.
- **Non-Bypass Policy**: Under no circumstances bypasses or cracks 2FA/CAPTCHAs. Pauses automation into `waiting_approval` status, captures verification screenshot, and displays interactive approval card in UI.
- **Student Choice Controls**: Student can approve after completing challenge in visible browser, or switch seamlessly to BYOK OpenAI DALL-E 3 or Mermaid Technical Diagram fallbacks.
- **Credential Protection**: Zero storage of external Google/service passwords or session cookies in the database.

## 10. LangGraph Diagrams

Include Mermaid diagrams for:
- Exam Rescue workflow.
- Lecture-to-Learning workflow.
- BYOK model resolution.
- Shared AI utilities.

## 10. Testing

Define tests for:
- Missing user API configuration.
- Invalid API keys.
- Provider timeouts.
- Empty extracted documents.
- Unsupported file formats.
- Incorrect structured outputs.
- Failed assessment generation.
- Workflow retry and recovery.

Create only AI_AGENT_DESIGN.md. Do not write implementation code.