import Assessment from '../models/assessment.model.js';
import Subject from '../models/subject.model.js';
import StudyPlan from '../models/studyPlan.model.js';
import Material from '../models/material.model.js';
import { createChatModel } from '../ai/llm/llmFactory.js';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { ACADEMIC_SYSTEM_PROMPT, MCQ_ASSESSMENT_PROMPT } from '../ai/prompts/promptTemplates.js';
import { extractJson, validateMcqQuestions } from '../ai/parsers/structuredParser.js';
import AppError from '../utils/AppError.js';
import logger from '../utils/logger.js';

/**
 * Diagnostic Practice and Evaluation Service
 *
 * Implements prompts/AI_AGENT_DESIGN.md §3 Nodes 7 & 8
 * and prompts/REQUIREMENTS.md §4.E
 * Enforces strict BYOK model resolution and user tenancy.
 */

/**
 * Generates topic-grounded diagnostic MCQs for student practice.
 * @param {object} params
 * @param {string} params.userId
 * @param {string} params.subjectId
 * @param {string} [params.topic]
 * @param {number} [params.questionCount=5]
 * @param {string} [params.studyPlanId]
 * @param {object} [params.injectedModel] - Optional test mock
 * @returns {Promise<object>} Generated assessment with hidden answer keys
 */
export async function generateQuiz({
  userId,
  subjectId,
  topic = '',
  questionCount = 5,
  studyPlanId = null,
  injectedModel = null,
}) {
  if (!userId || !subjectId) {
    throw AppError.badRequest('User ID and Subject ID are required to generate practice quiz.');
  }

  const subject = await Subject.findOne({ _id: subjectId, userId });
  if (!subject) {
    throw AppError.notFound('Subject not found or access denied.');
  }

  const count = Math.max(1, Math.min(Number(questionCount) || 5, 20));

  // Gather context from materials or active study plan
  let contextText = '';
  const materials = await Material.find({ userId, subjectId, processingStatus: 'completed' });
  for (const m of materials) {
    if (m.extractedText) {
      contextText += `\n[Document: ${m.originalFilename} (${m.fileType})]\n${m.extractedText.slice(0, 3000)}\n`;
    }
  }

  if (!contextText) {
    // Check study plan topics
    const activePlan = await StudyPlan.findOne({ userId, subjectId, status: 'active' });
    if (activePlan && activePlan.topics?.length > 0) {
      contextText = `Course Topics:\n${activePlan.topics.map((t) => `- ${t.topic}: ${t.summary || 'Core concept'}`).join('\n')}`;
    } else {
      contextText = `Subject: ${subject.name}. Standard academic curriculum questions.`;
    }
  }

  const focusTopic = topic || `${subject.name} Comprehensive Diagnostic`;

  const promptText = MCQ_ASSESSMENT_PROMPT.replace('{subject}', subject.name)
    .replace('{questionCount}', String(count))
    .replace('{sourceContext}', `Target Topic: ${focusTopic}\n\nAvailable Material:\n${contextText}`);

  const model = injectedModel || (await createChatModel(userId, { temperature: 0.3 }));

  const response = await model.invoke([
    new SystemMessage(ACADEMIC_SYSTEM_PROMPT),
    new HumanMessage(promptText),
  ]);

  const rawText = typeof response === 'string' ? response : response?.content || '';
  const parsed = extractJson(rawText);
  validateMcqQuestions(parsed);

  const questions = parsed.questions.slice(0, count).map((q, idx) => ({
    id: q.id || `q_${Date.now()}_${idx + 1}`,
    question: q.question,
    options: q.options,
    correctOptionIndex: Number(q.correctOptionIndex) || 0,
    explanation: q.explanation || 'Detailed concept explanation.',
    topic: q.topic || focusTopic,
    difficulty: q.difficulty || 'Medium',
  }));

  const assessment = await Assessment.create({
    userId,
    subjectId,
    studyPlanId,
    title: `${subject.name} - ${focusTopic}`,
    topic: focusTopic,
    questions,
    totalQuestions: questions.length,
    status: 'generated',
  });

  // Sanitize questions so correct answers/explanations aren't revealed prior to submission
  const clientQuestions = questions.map((q) => ({
    id: q.id,
    question: q.question,
    options: q.options,
    topic: q.topic,
    difficulty: q.difficulty,
  }));

  return {
    _id: assessment._id,
    subjectId: assessment.subjectId,
    title: assessment.title,
    topic: assessment.topic,
    totalQuestions: assessment.totalQuestions,
    questions: clientQuestions,
    status: assessment.status,
    createdAt: assessment.createdAt,
  };
}

/**
 * Submits student answers, evaluates performance, identifies weak topics, and generates revision recommendations.
 * @param {object} params
 * @param {string} params.userId
 * @param {string} params.assessmentId
 * @param {Array<{ questionId: string, selectedOptionIndex: number }>} params.answers
 * @returns {Promise<Assessment>} Complete evaluated assessment
 */
export async function submitQuizAnswers({ userId, assessmentId, answers }) {
  if (!userId || !assessmentId) {
    throw AppError.badRequest('User ID and Assessment ID are required.');
  }

  const assessment = await Assessment.findOne({ _id: assessmentId, userId });
  if (!assessment) {
    throw AppError.notFound('Assessment not found or access denied.');
  }

  if (!Array.isArray(answers) || answers.length === 0) {
    throw AppError.badRequest('Answers array is required.');
  }

  const answerMap = new Map();
  for (const a of answers) {
    if (a.questionId !== undefined) {
      answerMap.set(String(a.questionId), Number(a.selectedOptionIndex));
    }
  }

  let correctCount = 0;
  const submissions = [];
  const topicStats = {};

  for (const q of assessment.questions) {
    const selected = answerMap.has(String(q.id)) ? answerMap.get(String(q.id)) : null;
    const isCorrect = selected !== null && selected === q.correctOptionIndex;

    if (isCorrect) correctCount += 1;

    submissions.push({
      questionId: q.id,
      selectedOptionIndex: selected,
      isCorrect,
    });

    const topicName = q.topic || assessment.topic || 'General';
    if (!topicStats[topicName]) {
      topicStats[topicName] = { total: 0, correct: 0 };
    }
    topicStats[topicName].total += 1;
    if (isCorrect) topicStats[topicName].correct += 1;
  }

  const totalQuestions = assessment.questions.length;
  const score = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  // Identify weak topics (accuracy < 60%)
  const weakTopics = [];
  const revisionRecommendations = [];

  for (const [tName, stat] of Object.entries(topicStats)) {
    const accuracy = Math.round((stat.correct / stat.total) * 100);
    if (accuracy < 60) {
      weakTopics.push(tName);
      revisionRecommendations.push(
        `Focus revision on "${tName}" (scored ${stat.correct}/${stat.total}, ${accuracy}%): Review theoretical definitions and re-run practice questions.`
      );
    }
  }

  if (weakTopics.length === 0 && score >= 80) {
    revisionRecommendations.push('Excellent retention! Proceed with scheduled mock exams to maintain speed.');
  } else if (revisionRecommendations.length === 0) {
    revisionRecommendations.push('Solid baseline score. Consolidate notes on missed questions.');
  }

  assessment.submissions = submissions;
  assessment.score = score;
  assessment.correctCount = correctCount;
  assessment.weakTopics = weakTopics;
  assessment.revisionRecommendations = revisionRecommendations;
  assessment.status = 'evaluated';

  await assessment.save();

  // If connected to a study plan, update progress proportionally
  if (assessment.studyPlanId) {
    try {
      const plan = await StudyPlan.findOne({ _id: assessment.studyPlanId, userId });
      if (plan) {
        // Calculate new progress baseline
        const baseProgress = plan.overallProgress || 0;
        const newProgress = Math.min(100, Math.max(baseProgress, Math.round((baseProgress + score) / 2)));
        plan.overallProgress = newProgress;
        await plan.save();
      }
    } catch (err) {
      logger.warn(`Could not update study plan progress: ${err.message}`);
    }
  }

  return assessment;
}

/**
 * Lists assessment history for a subject.
 */
export async function getQuizHistory(userId, subjectId) {
  if (!userId || !subjectId) {
    throw AppError.badRequest('User ID and Subject ID are required.');
  }
  return Assessment.find({ userId, subjectId }).sort({ createdAt: -1 });
}

/**
 * Retrieves a single assessment with ownership check.
 */
export async function getQuizById(userId, assessmentId) {
  if (!userId || !assessmentId) {
    throw AppError.badRequest('User ID and Assessment ID are required.');
  }

  const assessment = await Assessment.findOne({ _id: assessmentId, userId });
  if (!assessment) {
    throw AppError.notFound('Assessment not found or access denied.');
  }

  // If still not submitted, hide correctOptionIndex and explanations
  if (assessment.status === 'generated') {
    const sanitized = assessment.toObject();
    sanitized.questions = sanitized.questions.map((q) => ({
      id: q.id,
      question: q.question,
      options: q.options,
      topic: q.topic,
      difficulty: q.difficulty,
    }));
    return sanitized;
  }

  return assessment;
}

export default {
  generateQuiz,
  submitQuizAnswers,
  getQuizHistory,
  getQuizById,
};

