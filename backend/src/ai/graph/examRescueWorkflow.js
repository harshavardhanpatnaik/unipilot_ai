import { Annotation } from '@langchain/langgraph';
import { BaseWorkflow, START, END } from './baseWorkflow.js';
import { createChatModel } from '../llm/llmFactory.js';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { ACADEMIC_SYSTEM_PROMPT, TOPIC_ANALYSIS_PROMPT, STUDY_PLAN_PROMPT } from '../prompts/promptTemplates.js';
import { extractJson, validateTopicAnalysis, validateStudyPlan } from '../parsers/structuredParser.js';
import { buildSubjectMaterialContext } from '../../services/material.service.js';
import Subject from '../../models/subject.model.js';
import StudyPlan from '../../models/studyPlan.model.js';
import AppError from '../../utils/AppError.js';
import logger from '../../utils/logger.js';

/**
 * Exam Rescue State Annotation
 *
 * Implements prompts/AI_AGENT_DESIGN.md §3
 * Manages full lifecycle state across all 12 stages.
 */
export const ExamRescueAnnotation = Annotation.Root({
  // Tenancy and request parameters
  userId: Annotation({ reducer: (p, n) => n || p || '', default: () => '' }),
  subjectId: Annotation({ reducer: (p, n) => n || p || '', default: () => '' }),
  subjectName: Annotation({ reducer: (p, n) => n || p || '', default: () => '' }),
  examDate: Annotation({ reducer: (p, n) => n || p, default: () => null }),
  dailyStudyHours: Annotation({ reducer: (p, n) => (typeof n === 'number' ? n : p), default: () => 3 }),
  daysRemaining: Annotation({ reducer: (p, n) => (typeof n === 'number' ? n : p), default: () => 0 }),
  totalAvailableHours: Annotation({ reducer: (p, n) => (typeof n === 'number' ? n : p), default: () => 0 }),
  urgency: Annotation({ reducer: (p, n) => n || p || 'normal', default: () => 'normal' }),

  // Document extraction channels
  syllabusText: Annotation({ reducer: (p, n) => (n !== undefined ? n : p), default: () => '' }),
  pyqTexts: Annotation({ reducer: (p, n) => (n !== undefined ? n : p), default: () => [] }),
  notesText: Annotation({ reducer: (p, n) => (n !== undefined ? n : p), default: () => '' }),
  uploadedMaterialIds: Annotation({ reducer: (p, n) => (n !== undefined ? n : p), default: () => [] }),
  missingMaterials: Annotation({ reducer: (p, n) => (n !== undefined ? n : p), default: () => [] }),

  // Topic & Paper Analysis channels
  rawTopics: Annotation({ reducer: (p, n) => (n !== undefined ? n : p), default: () => [] }),
  normalizedTopics: Annotation({ reducer: (p, n) => (n !== undefined ? n : p), default: () => [] }),
  pyqOccurrences: Annotation({ reducer: (p, n) => (n !== undefined ? n : p), default: () => ({}) }),
  analyzedTopics: Annotation({ reducer: (p, n) => (n !== undefined ? n : p), default: () => [] }),
  studyRecommendations: Annotation({ reducer: (p, n) => (n !== undefined ? n : p), default: () => [] }),

  // Study Plan & Schedule channels
  studySchedule: Annotation({ reducer: (p, n) => (n !== undefined ? n : p), default: () => [] }),
  analysisSummary: Annotation({ reducer: (p, n) => (n !== undefined ? n : p), default: () => '' }),
  persistedPlanId: Annotation({ reducer: (p, n) => n || p || '', default: () => '' }),

  // Execution tracking & errors
  currentStep: Annotation({ reducer: (p, n) => n || p || 'INIT', default: () => 'INIT' }),
  status: Annotation({ reducer: (p, n) => n || p || 'idle', default: () => 'idle' }),
  errors: Annotation({
    reducer: (p, n) => {
      if (!n) return p;
      return Array.isArray(n) ? p.concat(n) : p.concat([n]);
    },
    default: () => [],
  }),
  executionLogs: Annotation({
    reducer: (p, n) => {
      if (!n) return p;
      return Array.isArray(n) ? p.concat(n) : p.concat([n]);
    },
    default: () => [],
  }),
});

/**
 * Creates the Exam Rescue 12-Node LangGraph Workflow
 *
 * Implements prompts/AI_AGENT_DESIGN.md §3 and PHASE_06_EXAM_RESCUE.md §4 & §5.
 * @param {object} [options={}]
 * @param {object} [options.llm] - Optional injected LLM model (for unit testing)
 * @returns {BaseWorkflow}
 */
export function createExamRescueWorkflow(options = {}) {
  const workflow = new BaseWorkflow({ name: 'exam_rescue_workflow' }, ExamRescueAnnotation);
  const injectedModel = options.llm || null;

  // Helper to resolve student BYOK model
  const resolveModel = async (userId) => {
    if (injectedModel) return injectedModel;
    return createChatModel(userId, { temperature: 0.2 });
  };

  // Node 1: Input Validation
  workflow.addNode('validateInput', async (state) => {
    const { userId, subjectId } = state;
    if (!userId || !subjectId) {
      throw AppError.badRequest('Workflow requires authenticated userId and subjectId.');
    }

    // MANDATORY BYOK VERIFICATION: Ensure student has an active LLM provider configured
    await resolveModel(userId);

    const subject = await Subject.findOne({ _id: subjectId, userId });
    if (!subject) {
      throw AppError.notFound('Subject not found or does not belong to the authenticated user.');
    }

    const examDate = state.examDate ? new Date(state.examDate) : subject.examDate ? new Date(subject.examDate) : null;
    const dailyStudyHours = state.dailyStudyHours || subject.dailyStudyHours || 3;

    let daysRemaining = 7; // default fallback
    let urgency = 'normal';

    if (examDate && !isNaN(examDate.getTime())) {
      const now = new Date();
      const diffMs = examDate.getTime() - now.getTime();
      daysRemaining = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
      if (daysRemaining <= 3) {
        urgency = 'critical';
      } else if (daysRemaining <= 7) {
        urgency = 'urgent';
      }
    }

    const totalAvailableHours = daysRemaining * dailyStudyHours;

    return {
      subjectName: subject.name,
      examDate,
      dailyStudyHours,
      daysRemaining,
      totalAvailableHours,
      urgency,
      currentStep: 'validateInput',
      status: 'running',
    };
  });

  // Node 2: Document Extraction
  workflow.addNode('extractDocuments', async (state) => {
    const { userId, subjectId } = state;
    const context = await buildSubjectMaterialContext(userId, subjectId);

    const missingMaterials = [];
    if (!context.hasSyllabus) {
      missingMaterials.push('No syllabus document uploaded. Using course curriculum outline.');
    }
    if (!context.hasPyq) {
      missingMaterials.push('No previous question papers (PYQs) uploaded. Past-paper frequency cannot be calculated.');
    }

    const uploadedMaterialIds = context.allMaterials.map((m) => m._id);

    return {
      syllabusText: context.syllabusText,
      pyqTexts: context.pyqTexts,
      notesText: context.notesText,
      uploadedMaterialIds,
      missingMaterials,
      currentStep: 'extractDocuments',
    };
  });

  // Node 3: Syllabus Understanding (LLM topic identification)
  workflow.addNode('syllabusUnderstanding', async (state) => {
    const { userId, subjectName, syllabusText, notesText } = state;
    const model = await resolveModel(userId);

    const sourceContext = syllabusText
      ? syllabusText
      : notesText
      ? notesText
      : `Subject: ${subjectName}. Note: No specific syllabus document uploaded.`;

    const promptText = `Extract the fundamental modules and topics for this university course.
Subject: ${subjectName}

Course Material:
${sourceContext}

Instructions:
1. Identify 4 to 8 primary academic topics/modules for this subject.
2. For each topic, give a clean topic name, the module it belongs to, and a 1-sentence conceptual summary.
3. If source material is provided, quote exact headings where possible.

Respond strictly in valid JSON format:
{
  "topics": [
    {
      "topic": "<Topic Name>",
      "module": "<Module Name>",
      "summary": "<Conceptual summary>"
    }
  ]
}`;

    const response = await model.invoke([
      new SystemMessage(ACADEMIC_SYSTEM_PROMPT),
      new HumanMessage(promptText),
    ]);

    const content = typeof response === 'string' ? response : response?.content || '';
    let parsed;
    try {
      parsed = extractJson(content);
    } catch {
      parsed = { topics: [] };
    }

    let rawTopics = Array.isArray(parsed?.topics) && parsed.topics.length > 0
      ? parsed.topics
      : [
          { topic: `${subjectName} Fundamentals`, module: 'Module 1', summary: 'Core principles and definitions.' },
          { topic: `${subjectName} Core Methods`, module: 'Module 2', summary: 'Primary techniques and methodologies.' },
          { topic: `${subjectName} Advanced Concepts`, module: 'Module 3', summary: 'Applied problems and advanced theory.' },
          { topic: `${subjectName} Review & Applications`, module: 'Module 4', summary: 'Practical applications and exam synthesis.' },
        ];

    return {
      rawTopics,
      currentStep: 'syllabusUnderstanding',
    };
  });

  // Node 4: Topic Normalization
  workflow.addNode('topicNormalization', async (state) => {
    const { rawTopics } = state;
    const seen = new Set();
    const normalizedTopics = [];

    for (const item of rawTopics) {
      const name = (item.topic || item.name || '').trim();
      if (!name) continue;
      const key = name.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!seen.has(key)) {
        seen.add(key);
        normalizedTopics.push({
          topic: name,
          module: item.module || 'General',
          summary: item.summary || '',
        });
      }
    }

    return {
      normalizedTopics,
      currentStep: 'topicNormalization',
    };
  });

  // Node 5: Previous Paper Analysis (Strict evidence grounding)
  workflow.addNode('previousPaperAnalysis', async (state) => {
    const { normalizedTopics, pyqTexts } = state;
    const pyqOccurrences = {};

    // Initialize mapping
    for (const t of normalizedTopics) {
      pyqOccurrences[t.topic] = {
        count: 0,
        evidenceReferences: [],
      };
    }

    // STRICT EVIDENCE RULE: Calculate occurrences ONLY from provided question papers
    if (Array.isArray(pyqTexts) && pyqTexts.length > 0) {
      for (const pyq of pyqTexts) {
        const textLower = pyq.text.toLowerCase();
        const paperLabel = pyq.filename + (pyq.examYear ? ` (${pyq.examYear})` : '');

        for (const t of normalizedTopics) {
          const topicWords = t.topic.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
          let matched = false;

          // Check for exact topic title match or keyword co-occurrence
          if (textLower.includes(t.topic.toLowerCase())) {
            matched = true;
          } else if (topicWords.length > 0) {
            const matches = topicWords.filter((w) => textLower.includes(w));
            if (matches.length >= Math.ceil(topicWords.length * 0.7)) {
              matched = true;
            }
          }

          if (matched) {
            pyqOccurrences[t.topic].count += 1;
            pyqOccurrences[t.topic].evidenceReferences.push(
              `Cited in past paper: ${paperLabel}`
            );
          }
        }
      }
    }

    return {
      pyqOccurrences,
      currentStep: 'previousPaperAnalysis',
    };
  });

  // Node 6: Topic Frequency Calculation
  workflow.addNode('calculateFrequency', async (state) => {
    const { normalizedTopics, pyqOccurrences, pyqTexts } = state;
    const hasPyqs = Array.isArray(pyqTexts) && pyqTexts.length > 0;

    const topicsWithFreq = normalizedTopics.map((item) => {
      const occurrenceData = pyqOccurrences[item.topic] || { count: 0, evidenceReferences: [] };
      return {
        ...item,
        frequencyCount: hasPyqs ? occurrenceData.count : 0,
        evidenceReferences: hasPyqs && occurrenceData.evidenceReferences.length > 0
          ? occurrenceData.evidenceReferences
          : hasPyqs
          ? ['Not observed in supplied previous question papers.']
          : ['No past papers supplied; frequency not observed.'],
      };
    });

    return {
      analyzedTopics: topicsWithFreq,
      currentStep: 'calculateFrequency',
    };
  });

  // Node 7: Topic Importance Estimation
  workflow.addNode('estimateImportance', async (state) => {
    const { analyzedTopics, pyqTexts } = state;
    const hasPyqs = Array.isArray(pyqTexts) && pyqTexts.length > 0;

    const updated = analyzedTopics.map((item, index) => {
      let importance = 'Medium';
      if (hasPyqs) {
        if (item.frequencyCount >= 2) {
          importance = 'High';
        } else if (item.frequencyCount === 1) {
          importance = 'Medium';
        } else {
          importance = index < 2 ? 'Medium' : 'Low';
        }
      } else {
        // Fallback: Module 1 / first topics are foundational (High/Medium)
        importance = index === 0 ? 'High' : index < 3 ? 'Medium' : 'Low';
      }

      return {
        ...item,
        importance,
      };
    });

    return {
      analyzedTopics: updated,
      currentStep: 'estimateImportance',
    };
  });

  // Node 8: Difficulty Estimation
  workflow.addNode('estimateDifficulty', async (state) => {
    const { analyzedTopics } = state;

    const updated = analyzedTopics.map((item, index) => {
      let difficulty = 'Medium';
      const name = item.topic.toLowerCase();
      if (name.includes('advanced') || name.includes('complex') || name.includes('proof') || name.includes('dynamic') || index >= 3) {
        difficulty = 'Hard';
      } else if (name.includes('introduction') || name.includes('basic') || name.includes('fundamentals') || index === 0) {
        difficulty = 'Easy';
      }

      return {
        ...item,
        difficulty,
      };
    });

    return {
      analyzedTopics: updated,
      currentStep: 'estimateDifficulty',
    };
  });

  // Node 9: Evidence-Grounded Study Recommendations
  workflow.addNode('generateStudyRecommendations', async (state) => {
    const { analyzedTopics, daysRemaining, dailyStudyHours, missingMaterials, urgency } = state;
    const recs = [];

    if (urgency === 'critical') {
      recs.push(`CRITICAL TIMELINE: Exam is in ${daysRemaining} day(s). Prioritize only High-importance and High-frequency topics.`);
    } else if (urgency === 'urgent') {
      recs.push(`URGENT TIMELINE: ${daysRemaining} days remaining. Focus on core exam-tested concepts before attempting optional details.`);
    } else {
      recs.push(`Standard study pace with ${daysRemaining} days remaining at ${dailyStudyHours} hours/day.`);
    }

    const highYield = analyzedTopics.filter((t) => t.importance === 'High');
    if (highYield.length > 0) {
      recs.push(`High Yield Topics: Allocate 60% of available study hours to ${highYield.map((t) => t.topic).join(', ')}.`);
    }

    recs.push('Practice Retrieval: Run at least one diagnostic practice test every 2 days to verify concept retention.');

    if (missingMaterials.length > 0) {
      for (const m of missingMaterials) {
        recs.push(`Material note: ${m}`);
      }
    }

    const updatedTopics = analyzedTopics.map((t) => ({
      ...t,
      recommendations: t.importance === 'High'
        ? 'High exam yield: master definitions, derivations, and practice questions.'
        : t.difficulty === 'Hard'
        ? 'Complex conceptual depth: break into smaller subtopics and review examples.'
        : 'Foundational topic: review summaries and confirm recall.',
    }));

    return {
      analyzedTopics: updatedTopics,
      studyRecommendations: recs,
      currentStep: 'studyRecommendations',
    };
  });

  // Node 10: Study Plan Generation (Day-by-day timetable)
  workflow.addNode('generateStudyPlan', async (state) => {
    const { analyzedTopics, daysRemaining, dailyStudyHours, subjectName, studyRecommendations } = state;

    const totalDays = Math.max(1, Math.min(daysRemaining, 30));
    const schedule = [];
    const topicsToSchedule = [...analyzedTopics].sort((a, b) => {
      const weight = { High: 3, Medium: 2, Low: 1 };
      return (weight[b.importance] || 2) - (weight[a.importance] || 2);
    });

    const now = new Date();

    for (let day = 1; day <= totalDays; day++) {
      const scheduledDate = new Date(now.getTime() + (day - 1) * 24 * 60 * 60 * 1000);
      let action = 'Study';
      let focusTopics = [];
      let objectives = [];

      // Final day is mock exam / rapid review
      if (day === totalDays) {
        action = totalDays > 1 ? 'Mock Exam' : 'Revision';
        focusTopics = topicsToSchedule.map((t) => t.topic).slice(0, 4);
        objectives = ['Comprehensive timed practice quiz', 'Review formula sheet and high-yield notes'];
      }
      // Day before exam or every 4th day is dedicated revision
      else if (day === totalDays - 1 || day % 4 === 0) {
        action = 'Revision';
        focusTopics = topicsToSchedule.filter((t) => t.importance === 'High').map((t) => t.topic);
        if (focusTopics.length === 0) focusTopics = [topicsToSchedule[0]?.topic || 'Core Topics'];
        objectives = ['Active recall and self-testing on high-importance concepts', 'Review weak areas from practice questions'];
      } else {
        // Regular study days: rotate through topics
        action = 'Study';
        const topicIndex = (day - 1) % Math.max(1, topicsToSchedule.length);
        const assignedTopic = topicsToSchedule[topicIndex];
        focusTopics = assignedTopic ? [assignedTopic.topic] : [`${subjectName} Core Review`];
        objectives = [
          `Master core concepts and definitions of ${focusTopics[0]}`,
          `Solve example problems and complete practice MCQs`,
        ];
      }

      schedule.push({
        dayNumber: day,
        date: scheduledDate,
        allocatedHours: dailyStudyHours,
        focusTopics,
        learningObjectives: objectives,
        recommendedAction: action,
        completed: false,
      });
    }

    const summary = `Personalized ${totalDays}-day study timetable generated for ${subjectName}. Allocated ${dailyStudyHours} hours/day (${totalDays * dailyStudyHours} total study hours) across ${analyzedTopics.length} identified course topics.`;

    return {
      studySchedule: schedule,
      analysisSummary: summary,
      currentStep: 'generateStudyPlan',
    };
  });

  // Node 11: Output Validation
  workflow.addNode('validateOutput', async (state) => {
    const { analyzedTopics, studySchedule, subjectName } = state;

    validateTopicAnalysis({
      subject: subjectName,
      topics: analyzedTopics,
    });

    validateStudyPlan({
      subject: subjectName,
      schedule: studySchedule,
    });

    return {
      currentStep: 'validateOutput',
    };
  });

  // Node 12: Persistence
  workflow.addNode('persistResults', async (state) => {
    if (state.status === 'failed' || (state.errors && state.errors.length > 0)) {
      return {
        status: 'failed',
        currentStep: 'persistResults',
      };
    }

    const {
      userId,
      subjectId,
      examDate,
      dailyStudyHours,
      daysRemaining,
      totalAvailableHours,
      urgency,
      analyzedTopics,
      studySchedule,
      uploadedMaterialIds,
      analysisSummary,
    } = state;

    // Archive any prior active plan for this subject
    await StudyPlan.updateMany(
      { userId, subjectId, status: 'active' },
      { $set: { status: 'archived' } }
    );

    const plan = await StudyPlan.create({
      userId,
      subjectId,
      examDate: examDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      dailyStudyHours,
      daysRemaining,
      totalStudyHours: totalAvailableHours,
      urgency,
      topics: analyzedTopics,
      schedule: studySchedule,
      uploadedMaterialReferences: uploadedMaterialIds,
      analysisSummary,
      overallProgress: 0,
      status: 'active',
    });

    return {
      persistedPlanId: plan._id.toString(),
      currentStep: 'persistResults',
      status: 'completed',
    };
  });

  // Connect 12 functional nodes sequentially
  workflow
    .addEdge(START, 'validateInput')
    .addEdge('validateInput', 'extractDocuments')
    .addEdge('extractDocuments', 'syllabusUnderstanding')
    .addEdge('syllabusUnderstanding', 'topicNormalization')
    .addEdge('topicNormalization', 'previousPaperAnalysis')
    .addEdge('previousPaperAnalysis', 'calculateFrequency')
    .addEdge('calculateFrequency', 'estimateImportance')
    .addEdge('estimateImportance', 'estimateDifficulty')
    .addEdge('estimateDifficulty', 'generateStudyRecommendations')
    .addEdge('generateStudyRecommendations', 'generateStudyPlan')
    .addEdge('generateStudyPlan', 'validateOutput')
    .addEdge('validateOutput', 'persistResults')
    .addEdge('persistResults', END);

  return workflow;
}

export default {
  createExamRescueWorkflow,
  ExamRescueAnnotation,
};
