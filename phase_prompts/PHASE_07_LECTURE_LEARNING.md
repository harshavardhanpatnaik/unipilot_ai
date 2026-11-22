# PHASE 07 – LECTURE-TO-LEARNING AGENT AND MEDIA PROCESSING
## Roadmap mapping: Phase 9 + Phase 10

Act as a senior AI learning-platform engineer specializing in media processing, document extraction and LangGraph.js workflows.

### 1. Mandatory documentation reading

Read the complete contents of all 21 Markdown files inside `prompts/`:

`PROJECT.md`, `REQUIREMENTS.md`, `AGENTS.md`, `ARCHITECTURE.md`, `TECH_STACK.md`, `DESIGN_SYSTEM.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `DATABASE_SCHEMA.md`, `AI_AGENT_DESIGN.md`, `FOLDER_STRUCTURE.md`, `DEVELOPMENT_ROADMAP.md`, `IMPLEMENTATION_RULES.md`, `AGENT_WORKFLOW.md`, `PHASE_EXECUTION_TEMPLATE.md`, `ERROR_HANDLING.md`, `ENVIRONMENT_SETUP.md`, `TEST_PLAN.md`, `PROGRESS.md`, `CHANGELOG.md`, `README.md`.

Also read `.env.example`, `.gitignore`, existing implementation and `phase_prompts/PHASE_07_LECTURE_LEARNING.md`.

Read actual contents. Verify Phases 1–6 are complete. Do not skip any documentation.

### 2. Objective

Implement the Lecture-to-Learning Agent and its required media/document processing pipeline.

Students should be able to provide lecture materials and transform them into structured learning resources.

### 3. Input support

Implement the formats required by the documentation:

- Audio: MP3, WAV, M4A.
- Video: MP4.
- Documents: PDF.
- Presentations: PPT and PPTX.

Support multiple files in one learning session.

YouTube URL processing is optional and must only be implemented if technically supported and permitted by applicable platform terms. Do not promise extraction from every URL.

Live recording is optional and must not block the main upload workflow.

### 4. Media-processing pipeline

Build modular processing services:

**Audio**
- Validate format, size and duration.
- Extract/process audio.
- Transcribe using a supported transcription integration.
- Preserve timestamps or segment information when available.

**Video**
- Validate video input.
- Extract audio for transcription.
- Extract useful frames only when supported and necessary.
- Preserve timestamps and source references.

**PDF**
- Extract text.
- Preserve page references.
- Handle scanned documents using OCR only when supported.
- Report unreadable or empty documents.

**PPT/PPTX**
- Extract slide text.
- Preserve slide numbers.
- Extract relevant notes or metadata where supported.

Do not silently claim that unsupported content was processed.

### 5. Content normalization

Normalize extracted content into a common internal representation containing:
- Source file identity.
- File type.
- Extracted content.
- Page/slide/timestamp references where available.
- Processing status.
- Extraction warnings.
- Metadata.

Preserve source attribution throughout downstream AI generation.

### 6. LangGraph learning workflow

Build a genuine graph using shared AI infrastructure:

1. Validate session input.
2. Process uploaded materials.
3. Extract and normalize content.
4. Build source context.
5. Generate structured notes.
6. Generate summary.
7. Generate flashcards.
8. Generate MCQs.
9. Generate viva questions and answers.
10. Generate diagrams when suitable.
11. Generate knowledge evaluation.
12. Analyze weak topics.
13. Produce revision recommendations.
14. Validate generated content.
15. Persist outputs.

Use `prompts/AI_AGENT_DESIGN.md` and maintain separate reusable nodes where possible.

### 7. Learning resources

Implement:
- Smart Notes.
- Topic summaries.
- Flashcards.
- MCQs.
- Viva questions and answers.
- Diagrams.
- Knowledge evaluation.
- Weak-topic analysis.
- Revision recommendations.

Ensure that generated resources are grounded in the supplied materials. If an answer needs outside knowledge, clearly distinguish it from source-derived content.

### 8. Frontend workspace

Build a complete workspace with:
- Multiple-file upload.
- File processing status.
- Learning session creation.
- Generated learning resources.
- Tabs/sections for different outputs.
- Flashcard interaction.
- MCQ evaluation.
- Viva practice.
- Knowledge evaluation.
- Weak-topic and revision view.

Maintain the existing design system.

### 9. BYOK and security

All LLM calls must use the authenticated user's BYOK configuration.

Implement:
- File type and size validation.
- Secure storage.
- User ownership checks.
- Safe processing.
- Upload limits.
- Temporary file cleanup.
- Safe error messages.
- No secrets in logs.

Do not expose another user's uploaded materials or generated content.

### 10. Testing

Test every supported file type and multiple-file sessions. Also test:
- Empty and corrupted files.
- Unsupported formats.
- Large files.
- Partial extraction failures.
- Transcription errors.
- Source references.
- Generated output validation.
- User ownership.
- BYOK isolation.
- Workflow retry and failure recovery.
- Resource persistence.

Distinguish mock transcription tests from actual transcription-provider tests.

### 11. Scope restrictions

Do not implement the optional image-generation phase or deployment in this batch.

### 12. Documentation and stop

Update `prompts/PROGRESS.md` and `prompts/CHANGELOG.md`. Report supported formats, processing integrations, generated resources, tests and unsupported cases.

STOP and wait for explicit `PROCEED`.