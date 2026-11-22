# PHASE 06 – EXAM RESCUE AGENT
## Roadmap mapping: Phase 8

Act as a senior AI application engineer and academic learning-system developer.

### 1. Mandatory documentation reading

Read all 21 Markdown files in `prompts/` completely:

`PROJECT.md`, `REQUIREMENTS.md`, `AGENTS.md`, `ARCHITECTURE.md`, `TECH_STACK.md`, `DESIGN_SYSTEM.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `DATABASE_SCHEMA.md`, `AI_AGENT_DESIGN.md`, `FOLDER_STRUCTURE.md`, `DEVELOPMENT_ROADMAP.md`, `IMPLEMENTATION_RULES.md`, `AGENT_WORKFLOW.md`, `PHASE_EXECUTION_TEMPLATE.md`, `ERROR_HANDLING.md`, `ENVIRONMENT_SETUP.md`, `TEST_PLAN.md`, `PROGRESS.md`, `CHANGELOG.md`, `README.md`.

Also inspect `.env.example`, `.gitignore`, current application code and `phase_prompts/PHASE_06_EXAM_RESCUE.md`.

Read actual contents, not just filenames. Verify Phases 1–5 are completed.

### 2. Objective

Implement the complete Exam Rescue Agent using the shared LangGraph.js and BYOK infrastructure.

The agent helps students prepare for exams using their uploaded syllabus, previous question papers and additional study materials.

### 3. Student input

Provide a workspace where students can:
- Create/select a subject.
- Upload syllabus documents.
- Upload previous question papers.
- Upload additional study materials.
- Enter exam date.
- Enter available daily study hours.
- Provide other inputs required by the documented requirements.

Use the documented file-processing capability. If a required file type is not yet supported, communicate that clearly instead of pretending it was processed.

### 4. Material analysis workflow

Implement a genuine LangGraph workflow with appropriate nodes for:

1. Input validation.
2. Material processing and extraction.
3. Syllabus/topic identification.
4. Topic normalization.
5. Previous-paper question analysis.
6. Topic frequency calculation.
7. Topic importance estimation.
8. Difficulty estimation.
9. Evidence-grounded study recommendations.
10. Study-plan generation.
11. Output validation.
12. Persistence.

Use `prompts/AI_AGENT_DESIGN.md` for the graph structure.

### 5. Evidence and accuracy rules

This is critical:

- Calculate previous-paper frequency only from papers actually supplied and successfully processed.
- Do not invent past-paper questions or frequency values.
- Distinguish observed frequency from AI-estimated importance.
- Do not claim a topic is guaranteed to appear in an exam.
- Clearly identify missing or unreadable materials.
- Preserve source references/page information where available.
- Distinguish source-derived information from AI recommendations.
- Do not fabricate syllabus content.

### 6. Study timetable

Generate a personalized timetable based on:
- Exam date.
- Available daily study hours.
- Identified topics.
- Estimated difficulty.
- Evidence-based importance.
- Revision requirements.

Requirements:
- Distribute topics realistically.
- Include revision sessions.
- Include practice and assessment time.
- Avoid scheduling beyond available daily hours.
- Handle insufficient preparation time honestly.
- Allow students to review and modify the generated plan.

### 7. Practice and evaluation

Implement:
- Topic-based MCQ generation.
- Practice tests.
- Answer submission.
- Answer evaluation.
- Explanations.
- Topic-level performance analysis.
- Weak-topic identification.
- Revision recommendations.
- Progress persistence.

Generated questions must be based on available source material or clearly marked as general knowledge where applicable.

### 8. Frontend workspace

Create a complete Exam Rescue workspace consistent with `prompts/DESIGN_SYSTEM.md`.

Include:
- Subject selection.
- Material upload area.
- Exam details.
- Analysis progress.
- Topic analysis.
- Timetable view.
- Practice tests.
- Performance and weak-topic view.
- Revision recommendations.

Do not create fake analysis results or sample statistics in production.

### 9. BYOK

All AI calls must use the current authenticated user's configured provider and model. Never use shared developer credentials or another user's key.

### 10. Testing

Test:
- Upload and material ownership.
- Syllabus extraction.
- Topic identification.
- Evidence-based frequency calculations.
- Importance and difficulty estimation.
- Timetable generation.
- MCQ generation.
- Answer evaluation.
- Weak-topic identification.
- Progress persistence.
- BYOK isolation.
- Invalid or incomplete input.
- Graph failure and retry behavior.

### 11. Scope restrictions

Do not implement the Lecture-to-Learning Agent or its audio/video processing workflow in this phase. Do not start deployment.

### 12. Documentation and stop

Update `prompts/PROGRESS.md` and `prompts/CHANGELOG.md`. Report completed functionality, tests, evidence limitations and known issues.

STOP and wait for explicit `PROCEED`.