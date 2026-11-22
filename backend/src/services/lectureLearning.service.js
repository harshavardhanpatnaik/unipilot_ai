import { createLectureLearningWorkflow } from '../ai/graph/lectureLearningWorkflow.js';
import LearningSession from '../models/learningSession.model.js';
import GeneratedContent from '../models/generatedContent.model.js';
import Assessment from '../models/assessment.model.js';
import { generateQuiz, submitQuizAnswers } from './assessment.service.js';
import { createChatModel } from '../ai/llm/llmFactory.js';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import {
  ACADEMIC_SYSTEM_PROMPT,
  FLASHCARDS_PROMPT,
  VIVA_PROMPT,
  VIVA_EVALUATION_PROMPT,
  MCQ_ASSESSMENT_PROMPT,
} from '../ai/prompts/promptTemplates.js';
import {
  extractJson,
  validateFlashcards,
  validateVivaQuestions,
  validateVivaEvaluation,
  validateMcqQuestions,
} from '../ai/parsers/structuredParser.js';
import AppError from '../utils/AppError.js';
import logger from '../utils/logger.js';

/**
 * Lecture-to-Learning Orchestration Service
 *
 * Implements prompts/REQUIREMENTS.md §5 & prompts/AI_AGENT_DESIGN.md §4.
 * Coordinates the 15-node LangGraph workflow and deliverables retrieval.
 */

/**
 * Executes the complete Lecture-to-Learning workflow on a learning session.
 * @param {string} userId - Authenticated student ID
 * @param {string} sessionId - Learning session ID
 * @param {object} [options={}]
 * @param {object} [options.llm] - Optional test mock
 * @returns {Promise<object>} Generated deliverables bundle
 */
export async function runLectureLearningWorkflow(userId, sessionId, options = {}) {
  if (!userId || !sessionId) {
    throw AppError.badRequest('User ID and Session ID are required to run Lecture-to-Learning workflow.');
  }

  const session = await LearningSession.findOne({ _id: sessionId, userId });
  if (!session) {
    throw AppError.notFound('Learning session not found or access denied.');
  }

  if (!session.materials || session.materials.length === 0) {
    throw AppError.badRequest('Session must have at least one uploaded material to generate learning resources.');
  }

  // Update session status to processing
  session.status = 'processing';
  await session.save();

  const workflow = createLectureLearningWorkflow({ llm: options.llm });

  const initialState = {
    userId: userId.toString(),
    sessionId: sessionId.toString(),
    sessionTitle: session.title,
    materials: session.materials,
  };

  try {
    const finalState = await workflow.run(initialState);

    if (finalState.status === 'failed' || (finalState.errors && finalState.errors.length > 0)) {
      session.status = 'failed';
      await session.save();
      const errorMsg = Array.isArray(finalState.errors) ? finalState.errors.join('; ') : 'Workflow execution failed.';
      throw AppError.badRequest(`Lecture-to-Learning workflow failed: ${errorMsg}`);
    }

    return getSessionDeliverablesBundle(userId, sessionId);
  } catch (err) {
    session.status = 'failed';
    await session.save().catch(() => {});
    throw err;
  }
}

/**
 * Retrieves all generated deliverables for a session grouped by content type.
 */
export async function getSessionDeliverablesBundle(userId, sessionId) {
  const session = await LearningSession.findOne({ _id: sessionId, userId });
  if (!session) {
    throw AppError.notFound('Learning session not found or access denied.');
  }

  const contents = await GeneratedContent.find({ userId, sessionId });

  const bundle = {
    session: {
      _id: session._id,
      title: session.title,
      description: session.description,
      status: session.status,
      overallProgress: session.overallProgress,
      materialsCount: session.materials.length,
      createdAt: session.createdAt,
    },
    notes: null,
    summary: '',
    flashcards: [],
    mcq: [],
    viva: [],
    diagram: null,
    evaluation: null,
  };

  contents.forEach((item) => {
    if (item.contentType === 'notes') bundle.notes = item.data;
    else if (item.contentType === 'summary') bundle.summary = item.data;
    else if (item.contentType === 'flashcards') bundle.flashcards = item.data;
    else if (item.contentType === 'mcq') bundle.mcq = item.data;
    else if (item.contentType === 'viva') bundle.viva = item.data;
    else if (item.contentType === 'diagram') bundle.diagram = item.data;
    else if (item.contentType === 'evaluation') bundle.evaluation = item.data;
  });

  return bundle;
}

/**
 * Starts a diagnostic assessment on the session's generated MCQs or generates custom test.
 */
export async function startSessionQuiz(userId, sessionId, options = {}) {
  const session = await LearningSession.findOne({ _id: sessionId, userId });
  if (!session) {
    throw AppError.notFound('Learning session not found or access denied.');
  }

  const requestedCount = Math.max(1, Math.min(Number(options.questionCount) || 5, 30));
  const requestedDifficulty = options.difficulty || 'Mixed';
  const requestedTopic = options.topic || session.title;

  // Look for generated MCQs in GeneratedContent
  const mcqRecord = await GeneratedContent.findOne({
    userId,
    sessionId,
    contentType: 'mcq',
  });

  let questions = [];

  // Check if existing MCQs satisfy count and criteria
  if (
    mcqRecord &&
    Array.isArray(mcqRecord.data) &&
    mcqRecord.data.length >= requestedCount &&
    (!options.difficulty || options.difficulty === 'Mixed') &&
    (!options.topic || options.topic === session.title)
  ) {
    questions = mcqRecord.data.slice(0, requestedCount).map((q, idx) => ({
      id: q.id || `session_q_${idx + 1}`,
      question: q.question,
      options: q.options,
      correctOptionIndex: Number(q.correctOptionIndex) || 0,
      explanation: q.explanation || 'Based on session materials.',
      topic: q.topic || session.title,
      difficulty: q.difficulty || 'Medium',
    }));
  } else {
    // Generate fresh questions adhering to requested count and difficulty
    // Gather session materials context
    let contextText = '';
    if (Array.isArray(session.materials)) {
      session.materials.forEach((m) => {
        if (m.extractedText) contextText += `\n[Document: ${m.originalFilename}]\n${m.extractedText.slice(0, 2000)}\n`;
      });
    }

    if (!contextText) {
      const notesRecord = await GeneratedContent.findOne({ userId, sessionId, contentType: 'notes' });
      if (notesRecord?.data?.summary) {
        contextText = `Summary: ${notesRecord.data.summary}`;
      } else {
        contextText = `Topic: ${requestedTopic}. Standard academic curriculum questions.`;
      }
    }

    const promptText = MCQ_ASSESSMENT_PROMPT.replace('{subject}', session.title)
      .replace('{questionCount}', String(requestedCount))
      .replace('{sourceContext}', `Target Topic: ${requestedTopic}\nDifficulty: ${requestedDifficulty}\n\nContent:\n${contextText}`);

    const model = options.llm || (await createChatModel(userId, { temperature: 0.3 }));
    const response = await model.invoke([
      new SystemMessage(ACADEMIC_SYSTEM_PROMPT),
      new HumanMessage(promptText),
    ]);

    const rawText = typeof response === 'string' ? response : response?.content || '';
    const parsed = extractJson(rawText);
    validateMcqQuestions(parsed);

    questions = parsed.questions.slice(0, requestedCount).map((q, idx) => ({
      id: q.id || `session_q_${Date.now()}_${idx + 1}`,
      question: q.question,
      options: q.options,
      correctOptionIndex: Number(q.correctOptionIndex) || 0,
      explanation: q.explanation || 'Based on session materials.',
      topic: q.topic || requestedTopic,
      difficulty: q.difficulty || requestedDifficulty,
    }));
  }

  const assessment = await Assessment.create({
    userId,
    sessionId: session._id,
    subjectId: session.subjectId || null,
    title: `${session.title} (${requestedCount} Questions - ${requestedDifficulty})`,
    topic: requestedTopic,
    questions,
    totalQuestions: questions.length,
    status: 'generated',
  });

  // Conceal correct options and explanations for client
  const clientQuestions = questions.map((q) => ({
    id: q.id,
    question: q.question,
    options: q.options,
    topic: q.topic,
    difficulty: q.difficulty,
  }));

  return {
    _id: assessment._id,
    sessionId: assessment.sessionId,
    title: assessment.title,
    topic: assessment.topic,
    totalQuestions: assessment.totalQuestions,
    questions: clientQuestions,
    status: assessment.status,
    createdAt: assessment.createdAt,
  };
}

/**
 * Generates custom count or filtered flashcards for a session.
 */
export async function generateSessionFlashcards(userId, sessionId, options = {}) {
  const session = await LearningSession.findOne({ _id: sessionId, userId });
  if (!session) {
    throw AppError.notFound('Learning session not found or access denied.');
  }

  const targetCount = Math.max(1, Math.min(Number(options.count) || 10, 30));
  const difficulty = options.difficulty || 'Mixed';

  // Build context from session materials or notes
  let contextText = '';
  if (Array.isArray(session.materials)) {
    session.materials.forEach((m) => {
      if (m.extractedText) contextText += `\n[Doc: ${m.originalFilename}]\n${m.extractedText.slice(0, 2500)}\n`;
    });
  }
  if (!contextText) {
    const notes = await GeneratedContent.findOne({ userId, sessionId, contentType: 'notes' });
    contextText = notes?.data?.summary || session.title;
  }

  const promptText = FLASHCARDS_PROMPT.replace('{subject}', session.title)
    .replace('{cardCount}', String(targetCount))
    .replace('{difficulty}', difficulty)
    .replace('{sourceContext}', contextText);

  const model = options.llm || (await createChatModel(userId, { temperature: 0.3 }));
  const response = await model.invoke([
    new SystemMessage(ACADEMIC_SYSTEM_PROMPT),
    new HumanMessage(promptText),
  ]);

  const rawText = typeof response === 'string' ? response : response?.content || '';
  const parsed = extractJson(rawText);
  validateFlashcards(parsed);

  // Update or append in GeneratedContent
  const existingRecord = await GeneratedContent.findOne({ userId, sessionId, contentType: 'flashcards' });
  let finalDeck = parsed.flashcards;

  if (existingRecord && Array.isArray(existingRecord.data) && options.append) {
    finalDeck = [...existingRecord.data, ...parsed.flashcards];
    existingRecord.data = finalDeck;
    await existingRecord.save();
  } else if (existingRecord) {
    existingRecord.data = finalDeck;
    await existingRecord.save();
  } else {
    await GeneratedContent.create({
      userId,
      sessionId,
      contentType: 'flashcards',
      data: finalDeck,
    });
  }

  return finalDeck;
}

/**
 * Generates oral viva examination questions for a session.
 */
export async function generateSessionVivaQuestions(userId, sessionId, options = {}) {
  const session = await LearningSession.findOne({ _id: sessionId, userId });
  if (!session) {
    throw AppError.notFound('Learning session not found or access denied.');
  }

  const count = Math.max(1, Math.min(Number(options.count) || 5, 20));
  const difficulty = options.difficulty || 'Mixed';
  const style = options.style || 'Conceptual';

  let contextText = '';
  if (Array.isArray(session.materials)) {
    session.materials.forEach((m) => {
      if (m.extractedText) contextText += `\n[Doc: ${m.originalFilename}]\n${m.extractedText.slice(0, 2000)}\n`;
    });
  }
  if (!contextText) {
    const notes = await GeneratedContent.findOne({ userId, sessionId, contentType: 'notes' });
    contextText = notes?.data?.summary || session.title;
  }

  const promptText = VIVA_PROMPT.replace('{subject}', session.title)
    .replace('{count}', String(count))
    .replace('{difficulty}', difficulty)
    .replace('{style}', style)
    .replace('{sourceContext}', contextText);

  const model = options.llm || (await createChatModel(userId, { temperature: 0.3 }));
  const response = await model.invoke([
    new SystemMessage(ACADEMIC_SYSTEM_PROMPT),
    new HumanMessage(promptText),
  ]);

  const rawText = typeof response === 'string' ? response : response?.content || '';
  const parsed = extractJson(rawText);
  validateVivaQuestions(parsed);

  const vivaQuestions = parsed.vivaQuestions;

  // Persist into GeneratedContent
  const existingRecord = await GeneratedContent.findOne({ userId, sessionId, contentType: 'viva' });
  if (existingRecord) {
    existingRecord.data = vivaQuestions;
    await existingRecord.save();
  } else {
    await GeneratedContent.create({
      userId,
      sessionId,
      contentType: 'viva',
      data: vivaQuestions,
    });
  }

  return vivaQuestions;
}

/**
 * Evaluates a student's answer in the Viva Voce Simulator.
 */
export async function evaluateSessionVivaAnswer(userId, sessionId, payload = {}) {
  const { question, studentAnswer, rubric = [], modelAnswer = '', topic = '' } = payload;

  if (!question || !studentAnswer) {
    throw AppError.badRequest('Question and studentAnswer are required for viva evaluation.');
  }

  const promptText = VIVA_EVALUATION_PROMPT.replace('{topic}', topic || 'Oral Viva Examination')
    .replace('{question}', question)
    .replace('{modelAnswer}', modelAnswer || 'Comprehensive explanation covering core mechanisms and principles.')
    .replace('{scoringCriteria}', Array.isArray(rubric) ? rubric.join(', ') : String(rubric))
    .replace('{studentAnswer}', studentAnswer);

  const model = payload.llm || (await createChatModel(userId, { temperature: 0.2 }));
  const response = await model.invoke([
    new SystemMessage(ACADEMIC_SYSTEM_PROMPT),
    new HumanMessage(promptText),
  ]);

  const rawText = typeof response === 'string' ? response : response?.content || '';
  const parsed = extractJson(rawText);
  const evaluation = validateVivaEvaluation(parsed);

  return evaluation;
}

export default {
  runLectureLearningWorkflow,
  getSessionDeliverablesBundle,
  startSessionQuiz,
  generateSessionFlashcards,
  generateSessionVivaQuestions,
  evaluateSessionVivaAnswer,
};

