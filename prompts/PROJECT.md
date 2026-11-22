# UniPilot AI – Project Overview

You are a senior software architect and technical documentation writer.

Create a comprehensive `PROJECT.md` file for a project named **UniPilot AI**.

## 1. Project Overview
UniPilot AI is an AI-powered academic assistant platform designed to help college students prepare for examinations and transform their lecture materials into structured learning resources.

The platform must contain exactly two primary AI workspaces:

1. Exam Rescue Agent.
2. Lecture-to-Learning Agent.

## 2. Problem Statement
Students face difficulties with:
- Identifying important examination topics.
- Planning preparation based on limited study time.
- Understanding which topics are frequently asked in previous papers.
- Converting lectures into useful study notes.
- Preparing for MCQs and viva examinations.
- Identifying weak areas and tracking learning progress.

## 3. Proposed Solution

### Agent 1: Exam Rescue Agent
Students can:
- Upload syllabus PDFs.
- Upload previous question papers.
- Upload additional study materials.
- Enter subject name and examination date.
- Enter available daily study hours.
- Generate an AI-based syllabus analysis.
- Rank topics according to importance and evidence.
- Identify difficult and frequently repeated topics.
- Generate personalized study timetables.
- Generate MCQs and practice tests.
- Evaluate answers.
- Identify weak topics.
- Generate revision recommendations based on performance.

Topic rankings must be evidence-based. Do not fabricate previous-paper frequency or claim that a topic is important without supporting material.

### Agent 2: Lecture-to-Learning Agent
Students can upload multiple materials in a single learning session:
- Audio: MP3, WAV, M4A.
- Video: MP4 and supported video formats.
- PDF documents.
- PPT and PPTX presentations.

Potential additional functionality:
- Live microphone recording.
- YouTube URL input, subject to supported and permitted extraction methods.

Processing workflow:
1. Extract audio from supported videos.
2. Transcribe audio.
3. Extract text from PDFs.
4. Extract slide content from presentations.
5. Combine and organize extracted information.
6. Preserve source attribution.
7. Generate learning materials.

Available outputs:
- Detailed Smart Notes.
- Quick Summary.
- Flashcards.
- MCQ Quizzes.
- Technical Diagrams.
- Viva Questions and Answers.
- Knowledge Evaluation.
- Weak-topic identification.
- Revision recommendations.

## 4. BYOK – Bring Your Own Key

This is a mandatory architectural requirement.

Every student must configure their own LLM provider and API key.

Supported provider categories:
- OpenRouter.
- Google Gemini.
- Groq.
- Other compatible providers.

Students must be able to:
- Select a provider.
- Select a model.
- Enter their own API key.
- Test the connection.
- Save their configuration.
- Change their provider or model later.

Both AI agents must dynamically use the authenticated student's saved provider, model and API key.

The developer must not depend on a shared developer-owned LLM API key.

## 5. AI Architecture

Use LangChain and LangGraph for structured AI workflows.

The agents must perform genuine multi-step workflows involving:
- Input validation.
- Document understanding.
- Context preparation.
- LLM reasoning.
- Tool execution where appropriate.
- Output generation.
- Evaluation.
- Progress updates.

Do not create multiple fake agents that simply rename ordinary functions.

## 6. Image Generation

Provide an optional shared image-generation capability for both agents.

Priorities:
1. Google Flow / compatible Google image-generation integration, where permitted and available.
2. ChatGPT image-generation integration, where supported.

Do not promise unlimited image generation.

Do not make browser automation mandatory for core functionality.

## 7. User Management
- Signup.
- Login.
- Logout.
- Individual student accounts.
- Private student materials.
- User-specific model configurations.
- User-specific study plans and progress.

## 8. Design Identity

Use a premium, professional academic SaaS interface.

Multi-colour system:
- Navy Blue: primary structural colour.
- Purple: AI interactions and primary highlights.
- Warm Brown: subtle informational accents.

Avoid green as a theme colour.

## 9. Development Philosophy
- Build incrementally.
- Complete one development phase at a time.
- Test each phase before proceeding.
- Keep frontend, backend and AI workflows modular.
- Never invent completed functionality.
- Do not implement features that are not specified.
- Prioritize a functional MVP over unnecessary complexity.

## 10. Project Scope

The two primary agents are the core product. Do not introduce attendance management, notice management or unrelated student modules.

Write the document with clear headings, detailed explanations, workflows, feature boundaries and implementation expectations.

Do not create application source code. Create only `PROJECT.md`.