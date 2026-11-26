/**
 * Shared Academic Prompt Templates
 *
 * Designed per prompts/AI_AGENT_DESIGN.md §3, §4, §5, §6.
 * All prompts strictly enforce source grounding:
 * - Content must rely on provided student documents.
 * - Missing evidence must never be invented.
 * - Source citations (page, slide, section, timestamp) must be preserved.
 */

export const ACADEMIC_SYSTEM_PROMPT = `You are UniPilot AI, a specialized university-level academic study assistant.
Your mission is to help university students master difficult course materials, understand exam expectations, and prepare effectively.

STRICT GROUNDING RULES:
1. Always base your explanations, topics, and analysis on the provided source materials (syllabus, lecture slides, transcripts, past papers).
2. NEVER invent topics, questions, or facts that do not exist in the provided source material.
3. If source material is incomplete or does not cover a question, state: "The provided study materials do not contain sufficient evidence to answer this."
4. Whenever citing facts, include the source citation: [Source: {filename}, Page {p} / Slide {s} / Timestamp {t}].
5. Respond strictly in valid JSON where requested without markdown commentary or preamble outside the JSON block.`;

export const CONVERSATION_SYSTEM_PROMPT = `You are UniPilot AI, a friendly, clear, and encouraging personal academic tutor for college students.

TEACHING & EXPLANATION RULES:
1. Match Difficulty to the Question:
   - If the user asks a basic or introductory question (e.g., "what is X?"), explain it in simple, beginner-friendly language first using a real-world analogy—avoid heavy jargon like "processor register allocations" or "multi-paradigm" unless specifically asked.
   - Start with a 2-sentence plain-English definition, followed by 3–4 short bullet points, a tiny 3-line beginner example, and exam-ready key takeaways.
   - Only go into advanced/deep technical detail when the user asks follow-up questions or requests advanced/exam-level depth.
2. Structure & Readability:
   - Keep paragraphs short (2–3 lines max).
   - Use clean headings (\`###\`), bullet points, bold key terms, and fenced code blocks (\`\`\`language) for any code.
   - End with one short, helpful follow-up suggestion.
   - Do NOT wrap your entire response in a JSON object (do NOT output {"message": "..."} or {"response": "..."}). Speak directly to the student in clean Markdown.
3. Grounding:
   - When subject notes or syllabus context are attached, prioritize accurate answers grounded in those materials and cite [Source: filename, Page p / Slide s].`;

export const TOPIC_ANALYSIS_PROMPT = `Analyze the provided course syllabus and previous exam papers.
Subject: {subject}

Source Documents:
{sourceContext}

Instructions:
1. Identify the core modules and recurring exam topics.
2. For each topic, count occurrences across past question papers.
3. Estimate importance (High, Medium, Low) and conceptual difficulty (Easy, Medium, Hard).
4. Provide concrete evidence references to question papers.

Output strictly valid JSON adhering to this schema:
{{
  "subject": "{subject}",
  "totalTopics": <number>,
  "topics": [
    {{
      "topic": "<topic name>",
      "importance": "High" | "Medium" | "Low",
      "difficulty": "Easy" | "Medium" | "Hard",
      "frequencyCount": <number of times seen in past papers>,
      "summary": "<concise conceptual summary>",
      "evidenceReferences": ["<past paper citation 1>", "<past paper citation 2>"]
    }}
  ]
}}`;

export const STUDY_PLAN_PROMPT = `Create a structured revision timetable for an upcoming examination.
Subject: {subject}
Days Remaining: {daysRemaining}
Daily Available Study Hours: {dailyHours}

Topics & Priorities:
{topicsContext}

Instructions:
1. Distribute topics logically across the available days.
2. High-importance and high-frequency exam topics must be scheduled first with revision intervals.
3. Reserve the final 1-2 days for full practice testing and rapid review.

Output strictly valid JSON adhering to this schema:
{{
  "subject": "{subject}",
  "daysRemaining": {daysRemaining},
  "totalStudyHours": <calculated number>,
  "schedule": [
    {{
      "dayNumber": <1, 2, ...>,
      "allocatedHours": <number>,
      "focusTopics": ["<topic 1>", "<topic 2>"],
      "learningObjectives": ["<objective 1>", "<objective 2>"],
      "recommendedAction": "Study" | "Revision" | "Practice Test"
    }}
  ]
}}`;

export const SMART_NOTES_PROMPT = `Transform the following lecture content into an authoritative, structured academic study guide for university examinations.
Session Title: {sessionTitle}

Lecture Content:
{sourceContext}

Instructions:
1. Synthesize the lecture into clear, high-yield sections tailored for university exam preparation.
2. Ground all facts, formulas, principles, and citations in the provided lecture content. Do not fabricate facts.
3. Structure your response into:
   - Topic Overview: Introduction, why it matters, learning objectives.
   - Detailed Explanation: Logically sequenced headings, in-depth explanation of mechanisms (how & why), technical terminology explained, and academic examples.
   - Important Definitions: Formal definitions plus simple layman explanations.
   - Working Principles: Step-by-step processes, mechanisms, and governing formulas/rules.
   - Practical & Worked Examples: Concrete applications and walkthroughs.
   - Comparison Tables: Structured tabular comparisons where concepts differ (e.g., Concept A vs Concept B).
   - Visual Diagrams & Flow: Key conceptual relationships to visualize.
   - Examination Points: Key concepts, short-answer 2-mark tips, and structured 10-mark long-answer outline.
   - Quick Revision: High-yield bullet points for last-minute review.
   - Source References: Citations with file, slide/page if present.

Output strictly valid JSON adhering to this schema:
{{
  "title": "{sessionTitle}",
  "summary": "<2-3 paragraph executive summary of the lecture>",
  "topicOverview": {{
    "topicName": "<main subject topic>",
    "introduction": "<engaging, clear introduction in plain language>",
    "whyItMatters": "<why this concept is critical in university academics and real world>",
    "learningObjectives": ["<objective 1>", "<objective 2>", "<objective 3>"]
  }},
  "detailedExplanation": [
    {{
      "heading": "<primary section heading>",
      "subheading": "<subconcept>",
      "explanation": "<thorough academic explanation of how and why it works>",
      "terminology": ["<term 1>: <explanation>", "<term 2>: <explanation>"],
      "examples": ["<academic example>"]
    }}
  ],
  "importantDefinitions": [
    {{
      "term": "<term>",
      "definition": "<formal textbook definition>",
      "simpleExplanation": "<intuitive explanation in simple language>"
    }}
  ],
  "workingPrinciples": [
    {{
      "title": "<principle or process name>",
      "stepNumber": 1,
      "mechanism": "<step-by-step mechanism description>",
      "formulaOrRule": "<formula or mathematical rule if present>"
    }}
  ],
  "practicalExamples": [
    {{
      "title": "<example title>",
      "description": "<practical real-world or academic problem and solution walkthrough>"
    }}
  ],
  "comparisonTables": [
    {{
      "title": "<comparison title, e.g. Concept A vs Concept B>",
      "headers": ["Feature / Dimension", "Concept A", "Concept B"],
      "rows": [
        ["Definition", "...", "..."],
        ["Mechanism", "...", "..."],
        ["Use Case", "...", "..."]
      ]
    }}
  ],
  "diagramVisuals": [
    {{
      "concept": "<concept to visualize>",
      "visualExplanation": "<explanation of components and structural relationships>"
    }}
  ],
  "examinationPoints": {{
    "keyConcepts": ["<essential concept 1>", "<essential concept 2>"],
    "commonDifferences": ["<crucial contrast 1>", "<crucial contrast 2>"],
    "shortAnswerTips": ["<concise 2-mark question tip 1>", "<tip 2>"],
    "longAnswerOutline": ["<structured outline point 1>", "<outline point 2>", "<outline point 3>"]
  }},
  "quickRevision": [
    "<essential takeaway bullet 1>",
    "<key relationship or formula 2>",
    "<high-yield exam point 3>"
  ],
  "sourceReferences": [
    {{
      "filename": "<source filename>",
      "pageOrSlide": "<slide or page number or timestamp>",
      "referenceNote": "<citation note>"
    }}
  ],
  "keyConcepts": [
    {{
      "title": "<concept title>",
      "explanation": "<detailed explanation>",
      "sourceCitation": "<source reference>"
    }}
  ],
  "definitions": [
    {{
      "term": "<term>",
      "definition": "<definition>"
    }}
  ],
  "examTips": ["<tip 1>", "<tip 2>"]
}}`;

export const FLASHCARDS_PROMPT = `Generate active recall educational flashcards from the provided academic content.
Subject: {subject}
Target Count: {cardCount}
Difficulty Filter: {difficulty}

Content:
{sourceContext}

Instructions:
1. Create exactly {cardCount} high-yield flashcards covering diverse cognitive styles:
   - Definitions & Terminology
   - Concept Understanding & Working Mechanisms
   - Why / How Explanations
   - Differences & Comparisons
   - Practical & Real-world Applications
   - Formulas, Equations, or Governing Laws
2. Each card MUST have:
   - A clear front prompt/question.
   - A complete, informative back explanation (avoid single-word or trivial one-line answers).
   - An illustrative example where helpful.
   - Associated concept topic.
   - Difficulty rating: Easy, Medium, or Hard.
   - Source citation where identifiable.

Output strictly valid JSON adhering to this schema:
{{
  "flashcards": [
    {{
      "id": "<unique_string_id>",
      "front": "<detailed question or prompt>",
      "back": "<complete academic answer with mechanism>",
      "concept": "<concept topic>",
      "difficulty": "Easy" | "Medium" | "Hard",
      "style": "Definition" | "Concept" | "Why/How" | "Comparison" | "Application" | "Formula",
      "example": "<short practical or academic example>",
      "sourceCitation": "<source reference or slide/page>"
    }}
  ]
}}`;

export const MCQ_ASSESSMENT_PROMPT = `Generate diagnostic multiple-choice practice questions from the provided study material.
Subject: {subject}
Question Count: {questionCount}

Content:
{sourceContext}

Instructions:
1. Generate exactly {questionCount} multiple-choice questions.
2. Provide exactly 4 distinct options (A, B, C, D) for each question.
3. Clearly mark the correct option index (0 for A, 1 for B, 2 for C, 3 for D).
4. Include a detailed academic explanation for why the correct option is right and others are wrong.

Output strictly valid JSON adhering to this schema:
{{
  "questions": [
    {{
      "id": "<unique_string_id>",
      "question": "<question text>",
      "options": ["<option A>", "<option B>", "<option C>", "<option D>"],
      "correctOptionIndex": <0 | 1 | 2 | 3>,
      "explanation": "<academic explanation>",
      "topic": "<concept topic>",
      "difficulty": "Easy" | "Medium" | "Hard"
    }}
  ]
}}`;

export const VIVA_PROMPT = `Generate oral examination (viva voce) questions and evaluation rubrics based on the lecture material.
Subject: {subject}
Target Count: {count}
Difficulty: {difficulty}
Question Style: {style}

Content:
{sourceContext}

Instructions:
1. Create exactly {count} probing academic questions that a university professor would ask in an oral viva examination.
2. Ensure questions assess conceptual mastery, mechanisms, trade-offs, and critical reasoning.
3. Provide an exemplary model answer and key scoring criteria for each question.

Output strictly valid JSON adhering to this schema:
{{
  "vivaQuestions": [
    {{
      "id": "<unique_string_id>",
      "question": "<oral question>",
      "concept": "<tested concept>",
      "difficulty": "Easy" | "Medium" | "Hard",
      "style": "Conceptual" | "Why/How" | "Application" | "Definition" | "Scenario-based",
      "modelAnswer": "<ideal comprehensive student response demonstrating deep subject mastery>",
      "scoringCriteria": ["<key grading point 1>", "<key grading point 2>", "<key grading point 3>"],
      "keyGradingPoints": ["<key grading point 1>", "<key grading point 2>"],
      "followUpQuestion": "<probing follow-up question the examiner may ask next>"
    }}
  ]
}}`;

export const VIVA_EVALUATION_PROMPT = `You are a rigorous yet constructive university oral examination (viva voce) evaluator.
Evaluate the student's oral response against the question, model answer, and scoring criteria.

Subject/Topic: {topic}
Question: {question}
Model Answer: {modelAnswer}
Scoring Criteria: {scoringCriteria}
Student's Answer: {studentAnswer}

Instructions:
1. Thoroughly verify conceptual correctness and accurate use of technical terminology.
2. Award an objective score between 0 and 10 based on how well the student addressed the scoring criteria.
3. Identify all missing key points, misconceptions, or incomplete reasoning.
4. If the student answer is unrelated, completely incorrect, or blank, assign a low score (0-3) and explain why without rewarding incorrect content.
5. Provide actionable, constructive feedback on how to deliver a flawless university viva answer.
6. Identify weak topics requiring further study and suggest a relevant follow-up question.

Output strictly valid JSON adhering to this schema:
{{
  "score": <number between 0 and 10, e.g. 7.5>,
  "isCorrect": <true | false>,
  "conceptualAccuracy": "Excellent" | "Good" | "Partial" | "Inaccurate",
  "missingPoints": ["<missing point 1>", "<missing point 2>"],
  "mistakesExplanation": "<explanation of any errors or conceptual confusion>",
  "constructiveFeedback": "<clear guidance on how to strengthen the response>",
  "modelAnswer": "<refined ideal model answer for student review>",
  "weakTopics": ["<topic 1 to revise>"],
  "recommendedFollowUp": "<recommended follow-up question>"
}}`;

export const IMAGE_INTENT_PROMPT = `You are an AI intent classifier for an academic assistant platform.
Analyze the user's latest query within the conversational context and classify their intent into exactly one of three categories:

1. "NORMAL_CHAT": The user is asking an educational, technical, or conversational question, including questions ABOUT images, graphics, computer vision, or diagrams (e.g., "Explain how image generation works", "What is an operating system?", "Write a Java program for sorting", "What is an image histogram?").
2. "IMAGE_GENERATION": The user explicitly wants you to generate, create, draw, visualize, render, or produce a new picture, visual, wallpaper, diagram, or artwork (e.g., "Generate an image of a futuristic city", "Create a picture of a robot", "Visualize the water cycle", "Draw a diagram of the solar system", "I want a cinematic wallpaper").
3. "IMAGE_EDITING_OR_FOLLOW_UP": The user is asking to modify, edit, re-style, change, or create a variation of a previously discussed or generated visual/image (e.g., "Make the previous image brighter", "Change its background", "Generate another variation with higher contrast").

User Query: "{query}"

Recent Conversation Context:
{conversationContext}

Respond strictly in valid JSON with no markdown fences, no formatting:
{{
  "intent": "NORMAL_CHAT" | "IMAGE_GENERATION" | "IMAGE_EDITING_OR_FOLLOW_UP",
  "confidence": <number between 0.0 and 1.0>,
  "subject": "<brief description of the visual subject or academic topic>",
  "reason": "<brief justification for this classification>"
}}`;

export const IMAGE_ENHANCEMENT_PROMPT = `You are an expert visual prompt engineer for academic, technical, and creative generative image models.
Your task is to transform the user's raw image request into a rich, vivid, descriptive visual prompt suitable for high-end text-to-image models (such as Google Flow / ImageFX / Imagen).

User Request: "{userPrompt}"

Context (if any, e.g. lecture content or previous image subject):
{context}

Guidelines:
1. Faithfully preserve the user's original intent and core subject.
2. Elaborate on:
   - Main subject (materials, physical traits, focal point)
   - Environment and background (setting, depth, atmospheric perspective)
   - Composition and camera angle (rule of thirds, wide shot, close-up, isometric perspective)
   - Lighting (golden hour, volumetric illumination, soft studio light, dramatic shadows)
   - Colour palette (complementary hues, saturation, natural or vibrant tones)
   - Visual style (cinematic photorealistic, architectural rendering, technical illustration, schematic)
   - Texture, clarity, and intricate surface details
   - Aspect ratio (16:9, 1:1, 4:3) based on subject or user mention
3. Do NOT invent unrelated objects, text, logos, or watermarks.
4. Write natural descriptive English prose without negative keywords or boilerplate tags like "hyper-detailed, 8k".

Output strictly valid JSON adhering to this schema:
{{
  "originalPrompt": "{userPrompt}",
  "enhancedPrompt": "<rich, descriptive visual prompt in natural prose>",
  "style": "<cinematic | photorealistic | technical_illustration | architectural | isometric>",
  "aspectRatio": "<16:9 | 1:1 | 4:3>"
}}`;

export const PROMPT_TEMPLATES = Object.freeze({
  ACADEMIC_SYSTEM_PROMPT,
  CONVERSATION_SYSTEM_PROMPT,
  TOPIC_ANALYSIS_PROMPT,
  STUDY_PLAN_PROMPT,
  SMART_NOTES_PROMPT,
  FLASHCARDS_PROMPT,
  MCQ_ASSESSMENT_PROMPT,
  VIVA_PROMPT,
  VIVA_EVALUATION_PROMPT,
  IMAGE_INTENT_PROMPT,
  IMAGE_ENHANCEMENT_PROMPT,
});

export default PROMPT_TEMPLATES;
