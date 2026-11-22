import AppError from '../../utils/AppError.js';

/**
 * Structured Output Parser and Validator
 *
 * Extracts and strictly validates structured JSON outputs produced by LLMs.
 * Follows schemas specified in prompts/AI_AGENT_DESIGN.md §5.
 */

/**
 * Robustly extracts and parses JSON from raw LLM text output.
 * Handles Markdown code fences, trailing commas, and leading/trailing chatter.
 * @param {string} rawText
 * @returns {any} Parsed JavaScript object/array
 */
export function extractJsonFromText(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw AppError.badRequest('LLM returned an empty or invalid response.');
  }

  let text = rawText.trim();

  // Strip Markdown code block delimiters if present
  if (text.startsWith('```')) {
    text = text.replace(/^```[a-zA-Z]*\n?/, '').replace(/\n?```$/, '').trim();
  } else {
    // If text contains a fenced block inside
    const match = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (match) {
      text = match[1].trim();
    }
  }

  // If still not pure JSON, locate the outermost { ... } or [ ... ]
  if (!text.startsWith('{') && !text.startsWith('[')) {
    const firstBrace = text.indexOf('{');
    const firstBracket = text.indexOf('[');

    let startIdx = -1;
    let endIdx = -1;

    if (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
      startIdx = firstBrace;
      endIdx = text.lastIndexOf('}');
    } else if (firstBracket !== -1) {
      startIdx = firstBracket;
      endIdx = text.lastIndexOf(']');
    }

    if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
      text = text.substring(startIdx, endIdx + 1);
    }
  }

  try {
    return JSON.parse(text);
  } catch (err) {
    // Attempt cleaning trailing commas: ,] -> ] and ,} -> }
    try {
      const sanitized = text.replace(/,\s*([}\]])/g, '$1');
      return JSON.parse(sanitized);
    } catch {
      throw AppError.badRequest(
        'OUTPUT_PARSE_FAILURE: Unable to parse structured JSON output from LLM response.'
      );
    }
  }
}

export const extractJson = extractJsonFromText;

/**
 * Schema Validators for academic deliverables
 */

export function validateTopicAnalysis(data) {
  if (!data || typeof data !== 'object') {
    throw AppError.badRequest('Invalid topic analysis payload: expected object.');
  }
  if (!Array.isArray(data.topics)) {
    throw AppError.badRequest('Invalid topic analysis: missing "topics" array.');
  }
  for (const item of data.topics) {
    const name = item.topic || item.name;
    if (!name || typeof name !== 'string') {
      throw AppError.badRequest('Topic analysis item missing required "topic" name.');
    }
    if (!item.topic) item.topic = name;
  }
  return data;
}

export function validateStudyPlan(data) {
  if (!data || typeof data !== 'object') {
    throw AppError.badRequest('Invalid study plan payload: expected object.');
  }
  const schedule = data.schedule || data.days || data.plan;
  if (!Array.isArray(schedule)) {
    throw AppError.badRequest('Invalid study plan: missing "schedule" array.');
  }
  for (const day of schedule) {
    if (typeof day.dayNumber !== 'number' && typeof day.day !== 'number') {
      throw AppError.badRequest('Study plan day missing "dayNumber".');
    }
  }
  return data;
}

export function validateSmartNotes(data) {
  if (!data || typeof data !== 'object') {
    throw AppError.badRequest('Invalid smart notes payload: expected object.');
  }

  // Summary resolution
  if (!data.summary && typeof data.executiveSummary === 'string') {
    data.summary = data.executiveSummary;
  } else if (!data.summary && typeof data.overview === 'string') {
    data.summary = data.overview;
  } else if (!data.summary && data.topicOverview?.introduction) {
    data.summary = data.topicOverview.introduction;
  }
  if (!data.summary || typeof data.summary !== 'string') {
    data.summary = 'Comprehensive study notes generated from session lecture materials.';
  }

  // Normalize Detailed Explanation / Key Concepts
  if (!Array.isArray(data.keyConcepts) && Array.isArray(data.key_concepts)) {
    data.keyConcepts = data.key_concepts;
  } else if (!Array.isArray(data.keyConcepts) && Array.isArray(data.concepts)) {
    data.keyConcepts = data.concepts;
  }

  // If detailedExplanation exists, construct or enrich keyConcepts for backward compatibility
  if (Array.isArray(data.detailedExplanation) && (!Array.isArray(data.keyConcepts) || data.keyConcepts.length === 0)) {
    data.keyConcepts = data.detailedExplanation.map((item) => ({
      title: item.heading || 'Core Concept',
      explanation: item.explanation || item.subheading || '',
      sourceCitation: item.examples?.[0] || 'Session Materials',
    }));
  }

  if (!Array.isArray(data.keyConcepts)) {
    data.keyConcepts = [
      {
        title: data.title || 'Core Lecture Concepts',
        explanation: data.summary,
        sourceCitation: 'Session Materials',
      },
    ];
  }

  // Normalize Definitions
  if (!Array.isArray(data.definitions) && Array.isArray(data.importantDefinitions)) {
    data.definitions = data.importantDefinitions.map((d) => ({
      term: d.term,
      definition: d.definition || d.simpleExplanation || '',
    }));
  } else if (!Array.isArray(data.definitions)) {
    data.definitions = [];
  }

  // Normalize Exam Tips
  if (!Array.isArray(data.examTips) && data.examinationPoints) {
    data.examTips = [
      ...(data.examinationPoints.shortAnswerTips || []),
      ...(data.examinationPoints.keyConcepts || []),
    ];
  } else if (!Array.isArray(data.examTips)) {
    data.examTips = [];
  }

  // Normalize 10-section fields
  if (!data.topicOverview) {
    data.topicOverview = {
      topicName: data.title || 'Lecture Overview',
      introduction: data.summary,
      whyItMatters: 'Essential conceptual foundation for academic examination success.',
      learningObjectives: ['Master core theoretical principles', 'Apply mechanisms to exam problems'],
    };
  }

  if (!Array.isArray(data.detailedExplanation)) {
    data.detailedExplanation = data.keyConcepts.map((kc) => ({
      heading: kc.title || kc.name || 'Core Concept',
      subheading: 'Core Concept & Mechanism',
      explanation: kc.explanation || kc.details || '',
      terminology: [],
      examples: [],
    }));
  }

  if (!Array.isArray(data.importantDefinitions)) {
    data.importantDefinitions = data.definitions.map((d) => ({
      term: d.term,
      definition: d.definition,
      simpleExplanation: d.definition,
    }));
  }

  if (!Array.isArray(data.workingPrinciples)) data.workingPrinciples = [];
  if (!Array.isArray(data.practicalExamples)) data.practicalExamples = [];
  if (!Array.isArray(data.comparisonTables)) data.comparisonTables = [];
  if (!Array.isArray(data.diagramVisuals)) data.diagramVisuals = [];
  if (!data.examinationPoints) {
    data.examinationPoints = {
      keyConcepts: data.keyConcepts.map((k) => k.title || k.name || 'Core Concept'),
      commonDifferences: [],
      shortAnswerTips: data.examTips || [],
      longAnswerOutline: [],
    };
  }
  if (!Array.isArray(data.quickRevision)) {
    data.quickRevision = data.keyConcepts.map((k) => {
      const title = k.title || k.name || 'Concept';
      const expl = k.explanation || k.details || '';
      return `${title}: ${expl.slice(0, 100)}`;
    });
  }
  if (!Array.isArray(data.sourceReferences)) data.sourceReferences = [];

  return data;
}

export function validateFlashcards(data) {
  if (!data || typeof data !== 'object') {
    throw AppError.badRequest('Invalid flashcards payload: expected object.');
  }
  if (!Array.isArray(data.flashcards)) {
    if (Array.isArray(data.cards)) data.flashcards = data.cards;
    else if (Array.isArray(data.deck)) data.flashcards = data.deck;
    else if (Array.isArray(data)) data = { flashcards: data };
  }
  if (!Array.isArray(data.flashcards) || data.flashcards.length === 0) {
    throw AppError.badRequest('Flashcards output missing "flashcards" array.');
  }
  for (const card of data.flashcards) {
    if (!card.front && card.question) card.front = card.question;
    if (!card.back && card.answer) card.back = card.answer;
    if (!card.front || !card.back) {
      throw AppError.badRequest('Flashcard missing required "front" or "back" content.');
    }
    if (!card.difficulty) {
      card.difficulty = card.importance === 'High' ? 'Hard' : card.importance === 'Low' ? 'Easy' : 'Medium';
    }
    if (!card.concept) card.concept = 'Core Concepts';
  }
  return data;
}

export function validateVivaEvaluation(data) {
  if (!data || typeof data !== 'object') {
    throw AppError.badRequest('Invalid viva evaluation payload: expected object.');
  }
  let score = typeof data.score === 'number' ? data.score : 5;
  if (score < 0) score = 0;
  if (score > 10) score = 10;
  data.score = Math.round(score * 10) / 10;
  data.isCorrect = typeof data.isCorrect === 'boolean' ? data.isCorrect : data.score >= 5;
  data.conceptualAccuracy = data.conceptualAccuracy || (data.score >= 7 ? 'Good' : data.score >= 4 ? 'Partial' : 'Inaccurate');
  data.missingPoints = Array.isArray(data.missingPoints) ? data.missingPoints : [];
  data.mistakesExplanation = data.mistakesExplanation || '';
  data.constructiveFeedback = data.constructiveFeedback || 'Practice articulating core principles clearly with technical keywords.';
  data.modelAnswer = data.modelAnswer || '';
  data.weakTopics = Array.isArray(data.weakTopics) ? data.weakTopics : [];
  return data;
}

export function validateMcqQuestions(data) {
  if (!data || typeof data !== 'object') {
    throw AppError.badRequest('Invalid MCQ assessment payload: expected object.');
  }
  if (!Array.isArray(data.questions)) {
    if (Array.isArray(data.mcqs)) data.questions = data.mcqs;
    else if (Array.isArray(data)) data = { questions: data };
  }
  if (!Array.isArray(data.questions) || data.questions.length === 0) {
    throw AppError.badRequest('MCQ assessment missing "questions" array.');
  }
  for (const q of data.questions) {
    if (!q.question && q.prompt) q.question = q.prompt;
    if (!Array.isArray(q.options) && Array.isArray(q.choices)) q.options = q.choices;
    if (!q.question || !Array.isArray(q.options) || q.options.length < 2) {
      throw AppError.badRequest('MCQ item missing valid question text or options array.');
    }
    if (typeof q.correctOptionIndex !== 'number') {
      if (typeof q.correctAnswer === 'number') q.correctOptionIndex = q.correctAnswer;
      else if (typeof q.correctIndex === 'number') q.correctOptionIndex = q.correctIndex;
      else if (typeof q.correct_option_index === 'number') q.correctOptionIndex = q.correct_option_index;
      else {
        throw AppError.badRequest('MCQ item missing numeric "correctOptionIndex".');
      }
    }
  }
  return data;
}

export function validateVivaQuestions(data) {
  if (!data || typeof data !== 'object') {
    throw AppError.badRequest('Invalid viva payload: expected object.');
  }
  const questions = data.vivaQuestions || data.questions || data.viva || (Array.isArray(data) ? data : null);
  if (!Array.isArray(questions) || questions.length === 0) {
    throw AppError.badRequest('Viva simulator missing "vivaQuestions" array.');
  }
  for (const v of questions) {
    if (!v.question && v.prompt) v.question = v.prompt;
    if (!v.modelAnswer && v.sampleAnswer) v.modelAnswer = v.sampleAnswer;
    if (!v.modelAnswer && v.answer) v.modelAnswer = v.answer;
    if (!v.modelAnswer && v.idealResponse) v.modelAnswer = v.idealResponse;
    if (!v.scoringCriteria && Array.isArray(v.keyGradingPoints)) v.scoringCriteria = v.keyGradingPoints;
    if (!v.scoringCriteria && Array.isArray(v.rubric)) v.scoringCriteria = v.rubric;

    if (!v.question || !v.modelAnswer) {
      throw AppError.badRequest('Viva item missing question or modelAnswer.');
    }
  }
  data.vivaQuestions = questions;
  return data;
}

/**
 * Validates image intent classification schema
 * @param {object} data
 * @returns {{ intent: 'NORMAL_CHAT'|'IMAGE_GENERATION'|'IMAGE_EDITING_OR_FOLLOW_UP', confidence: number, subject: string, reason: string }}
 */
export function validateImageIntent(data) {
  if (!data || typeof data !== 'object') {
    throw AppError.badRequest('Invalid intent payload: expected object.');
  }

  const validIntents = ['NORMAL_CHAT', 'IMAGE_GENERATION', 'IMAGE_EDITING_OR_FOLLOW_UP'];
  const rawIntent = (data.intent || '').toString().trim().toUpperCase();
  const intent = validIntents.includes(rawIntent) ? rawIntent : 'NORMAL_CHAT';

  const confidence =
    typeof data.confidence === 'number' && !isNaN(data.confidence)
      ? Math.max(0, Math.min(1, data.confidence))
      : 0.8;

  const subject = typeof data.subject === 'string' ? data.subject.trim() : '';
  const reason = typeof data.reason === 'string' ? data.reason.trim() : '';

  return {
    intent,
    confidence,
    subject,
    reason,
  };
}

/**
 * Validates enhanced image prompt schema
 * @param {object} data
 * @returns {{ originalPrompt: string, enhancedPrompt: string, provider: string, model: string, style: string, aspectRatio: string }}
 */
export function validateEnhancedPrompt(data) {
  if (!data || typeof data !== 'object') {
    throw AppError.badRequest('Invalid prompt enhancement payload: expected object.');
  }

  const originalPrompt = typeof data.originalPrompt === 'string' ? data.originalPrompt.trim() : '';
  const enhancedPrompt = typeof data.enhancedPrompt === 'string' ? data.enhancedPrompt.trim() : originalPrompt;

  if (!enhancedPrompt) {
    throw AppError.badRequest('Enhanced prompt cannot be empty.');
  }

  return {
    originalPrompt,
    enhancedPrompt,
    provider: data.provider || 'byok',
    model: data.model || 'active_model',
    style: data.style || 'cinematic',
    aspectRatio: data.aspectRatio || '16:9',
  };
}

const validators = {
  topicAnalysis: validateTopicAnalysis,
  studyPlan: validateStudyPlan,
  smartNotes: validateSmartNotes,
  flashcards: validateFlashcards,
  mcqQuestions: validateMcqQuestions,
  vivaQuestions: validateVivaQuestions,
  vivaEvaluation: validateVivaEvaluation,
  imageIntent: validateImageIntent,
  enhancedPrompt: validateEnhancedPrompt,
};

/**
 * Extracts and validates structured output against a designated schema.
 * @param {string} rawText
 * @param {'topicAnalysis'|'studyPlan'|'smartNotes'|'flashcards'|'mcqQuestions'|'vivaQuestions'|'vivaEvaluation'|'imageIntent'|'enhancedPrompt'|Function} schemaOrValidator
 * @returns {any} Validated data
 */
export function parseAndValidateOutput(rawText, schemaOrValidator) {
  const parsed = extractJsonFromText(rawText);

  if (typeof schemaOrValidator === 'function') {
    return schemaOrValidator(parsed);
  }

  const validator = validators[schemaOrValidator];
  if (!validator) {
    return parsed;
  }

  return validator(parsed);
}

export default {
  extractJson,
  extractJsonFromText,
  parseAndValidateOutput,
  validateTopicAnalysis,
  validateStudyPlan,
  validateSmartNotes,
  validateFlashcards,
  validateMcqQuestions,
  validateVivaQuestions,
  validateVivaEvaluation,
  validateImageIntent,
  validateEnhancedPrompt,
};
