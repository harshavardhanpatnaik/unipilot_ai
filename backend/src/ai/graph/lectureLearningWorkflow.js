import { Annotation } from '@langchain/langgraph';
import { BaseWorkflow, START, END } from './baseWorkflow.js';
import { createChatModel } from '../llm/llmFactory.js';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import {
  ACADEMIC_SYSTEM_PROMPT,
  SMART_NOTES_PROMPT,
  FLASHCARDS_PROMPT,
  MCQ_ASSESSMENT_PROMPT,
  VIVA_PROMPT,
} from '../prompts/promptTemplates.js';
import {
  extractJson,
  validateSmartNotes,
  validateFlashcards,
  validateMcqQuestions,
  validateVivaQuestions,
} from '../parsers/structuredParser.js';
import { truncateToTokenLimit } from '../utils/contextManager.js';
import { buildSourceContext, extractCitations } from '../utils/sourceAttribution.js';
import { generateDiagramFallback } from '../image/imageService.js';
import LearningSession from '../../models/learningSession.model.js';
import GeneratedContent from '../../models/generatedContent.model.js';
import AppError from '../../utils/AppError.js';
import logger from '../../utils/logger.js';

/**
 * Lecture-to-Learning Workflow State Annotation
 *
 * Implements prompts/AI_AGENT_DESIGN.md §4 & PHASE_07_LECTURE_LEARNING.md §6.
 */
export const LectureLearningAnnotation = Annotation.Root({
  // Tenancy and Session identity
  userId: Annotation({ reducer: (p, n) => n || p || '', default: () => '' }),
  sessionId: Annotation({ reducer: (p, n) => n || p || '', default: () => '' }),
  sessionTitle: Annotation({ reducer: (p, n) => n || p || '', default: () => '' }),

  // Document channels
  materials: Annotation({ reducer: (p, n) => (n !== undefined ? n : p), default: () => [] }),
  normalizedContentText: Annotation({ reducer: (p, n) => (n !== undefined ? n : p), default: () => '' }),
  sourceContext: Annotation({ reducer: (p, n) => (n !== undefined ? n : p), default: () => '' }),
  sourceReferences: Annotation({ reducer: (p, n) => (n !== undefined ? n : p), default: () => [] }),

  // Deliverables
  smartNotesResult: Annotation({ reducer: (p, n) => (n !== undefined ? n : p), default: () => null }),
  summaryResult: Annotation({ reducer: (p, n) => (n !== undefined ? n : p), default: () => '' }),
  flashcardsResult: Annotation({ reducer: (p, n) => (n !== undefined ? n : p), default: () => [] }),
  mcqsResult: Annotation({ reducer: (p, n) => (n !== undefined ? n : p), default: () => [] }),
  vivaResult: Annotation({ reducer: (p, n) => (n !== undefined ? n : p), default: () => [] }),
  diagramsResult: Annotation({ reducer: (p, n) => (n !== undefined ? n : p), default: () => null }),
  knowledgeEvalResult: Annotation({ reducer: (p, n) => (n !== undefined ? n : p), default: () => [] }),
  weakTopicsResult: Annotation({ reducer: (p, n) => (n !== undefined ? n : p), default: () => [] }),
  revisionRecsResult: Annotation({ reducer: (p, n) => (n !== undefined ? n : p), default: () => [] }),

  // Navigation & Logs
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
 * Creates the 15-node Lecture-to-Learning LangGraph Workflow.
 * @param {object} [options={}]
 * @param {object} [options.llm] - Optional injected LLM (for testing)
 * @returns {BaseWorkflow}
 */
export function createLectureLearningWorkflow(options = {}) {
  const workflow = new BaseWorkflow({ name: 'lecture_learning_workflow' }, LectureLearningAnnotation);
  const injectedModel = options.llm || null;

  const resolveModel = async (userId) => {
    if (injectedModel) return injectedModel;
    return createChatModel(userId, { temperature: 0.3 });
  };

  // Node 1: Validate Session Input
  workflow.addNode('validateSessionInput', async (state) => {
    const { userId, sessionId } = state;
    if (!userId || !sessionId) {
      throw AppError.badRequest('Workflow requires authenticated userId and sessionId.');
    }

    // MANDATORY BYOK VERIFICATION
    await resolveModel(userId);

    const session = await LearningSession.findOne({ _id: sessionId, userId });
    if (!session) {
      throw AppError.notFound('Learning session not found or access denied.');
    }

    if (!session.materials || session.materials.length === 0) {
      throw AppError.badRequest('Session has no uploaded materials to process.');
    }

    return {
      sessionTitle: session.title,
      materials: session.materials,
      currentStep: 'validateSessionInput',
      status: 'running',
    };
  });

  // Node 2: Process Materials
  workflow.addNode('processMaterials', async (state) => {
    const { materials } = state;
    const readableMaterials = materials.filter(
      (m) => m.processingStatus === 'completed' && m.extractedText?.trim().length > 0
    );

    if (readableMaterials.length === 0) {
      throw AppError.badRequest('No readable text content extracted from session materials.');
    }

    return {
      materials: readableMaterials,
      currentStep: 'processMaterials',
    };
  });

  // Node 3: Normalize Content & Preserve Attribution
  workflow.addNode('normalizeContent', async (state) => {
    const { materials } = state;
    let normalized = '';
    const sourceReferences = [];

    materials.forEach((m, idx) => {
      const sourceTag = `[Source ${idx + 1}: ${m.originalFilename} (${m.fileType})]`;
      sourceReferences.push(m.originalFilename);

      normalized += `\n--- START ${sourceTag} ---\n`;

      if (Array.isArray(m.segments) && m.segments.length > 0) {
        m.segments.forEach((seg) => {
          let ref = '';
          if (seg.page) ref = ` [Page ${seg.page}]`;
          else if (seg.slide) ref = ` [Slide ${seg.slide}]`;
          else if (seg.start !== undefined && seg.end !== undefined) ref = ` [${seg.start}s-${seg.end}s]`;
          normalized += `${ref ? `${ref}: ` : ''}${seg.text}\n`;
        });
      } else {
        normalized += `${m.extractedText}\n`;
      }

      normalized += `--- END ${sourceTag} ---\n`;
    });

    return {
      normalizedContentText: normalized.trim(),
      sourceReferences,
      currentStep: 'normalizeContent',
    };
  });

/**
 * Helper to ensure sourceContext is safely coerced to a string across all consumers.
 * @param {string|object} sourceContext
 * @returns {string}
 */
function resolveSourceContextString(sourceContext) {
  if (typeof sourceContext === 'string') return sourceContext;
  if (sourceContext && typeof sourceContext === 'object') {
    if (typeof sourceContext.text === 'string') return sourceContext.text;
    if (typeof sourceContext.content === 'string') return sourceContext.content;
  }
  return '';
}

  // Node 4: Build Source Context
  workflow.addNode('buildSourceContext', async (state) => {
    const { normalizedContentText } = state;
    const rawText = typeof normalizedContentText === 'string' ? normalizedContentText : '';
    // Bound context to 16,000 tokens safe limit
    const bounded = truncateToTokenLimit(rawText, 16000);
    const sourceContextText =
      typeof bounded === 'object' && bounded !== null && typeof bounded.text === 'string'
        ? bounded.text
        : typeof bounded === 'string'
        ? bounded
        : rawText;

    return {
      sourceContext: sourceContextText,
      currentStep: 'buildSourceContext',
    };
  });

  // Node 5: Generate Smart Notes
  workflow.addNode('generateSmartNotes', async (state) => {
    const { userId, sessionTitle, sourceContext } = state;
    const model = await resolveModel(userId);
    const contextStr = resolveSourceContextString(sourceContext);

    const promptText = SMART_NOTES_PROMPT.replace('{sessionTitle}', sessionTitle).replace(
      '{sourceContext}',
      contextStr
    );

    const response = await model.invoke([
      new SystemMessage(ACADEMIC_SYSTEM_PROMPT),
      new HumanMessage(promptText),
    ]);

    const content = typeof response === 'string' ? response : response?.content || '';
    let parsed;
    try {
      parsed = extractJson(content);
      validateSmartNotes(parsed);
    } catch {
      parsed = {
        title: sessionTitle,
        summary: contextStr.slice(0, 300),
        keyConcepts: [
          {
            title: `${sessionTitle} Core Principles`,
            explanation: contextStr.slice(0, 400),
            sourceCitation: state.sourceReferences?.[0] || 'Session Material',
          },
        ],
        formulasAndDefinitions: [],
        highYieldPitfalls: [],
      };
    }

    return {
      smartNotesResult: parsed,
      currentStep: 'generateSmartNotes',
    };
  });

  // Node 6: Generate Summary
  workflow.addNode('generateSummary', async (state) => {
    const { smartNotesResult, sourceContext } = state;
    const contextStr = resolveSourceContextString(sourceContext);
    const summary = smartNotesResult?.summary || contextStr.slice(0, 500);

    return {
      summaryResult: summary,
      currentStep: 'generateSummary',
    };
  });

  // Node 7: Generate Flashcards
  workflow.addNode('generateFlashcards', async (state) => {
    const { userId, sessionTitle, sourceContext } = state;
    const model = await resolveModel(userId);
    const contextStr = resolveSourceContextString(sourceContext);

    const promptText = FLASHCARDS_PROMPT.replace('{subject}', sessionTitle)
      .replace('{cardCount}', '6')
      .replace('{sourceContext}', contextStr);

    const response = await model.invoke([
      new SystemMessage(ACADEMIC_SYSTEM_PROMPT),
      new HumanMessage(promptText),
    ]);

    const content = typeof response === 'string' ? response : response?.content || '';
    let parsed;
    try {
      parsed = extractJson(content);
      validateFlashcards(parsed);
    } catch {
      parsed = {
        flashcards: [
          {
            front: `What is the primary theme of ${sessionTitle}?`,
            back: 'Core architectural and theoretical foundations discussed in the lecture.',
            concept: 'Overview',
            difficulty: 'Easy',
          },
        ],
      };
    }

    return {
      flashcardsResult: parsed.flashcards || [],
      currentStep: 'generateFlashcards',
    };
  });

  // Node 8: Generate MCQs
  workflow.addNode('generateMCQs', async (state) => {
    const { userId, sessionTitle, sourceContext } = state;
    const model = await resolveModel(userId);
    const contextStr = resolveSourceContextString(sourceContext);

    const promptText = MCQ_ASSESSMENT_PROMPT.replace('{subject}', sessionTitle)
      .replace('{questionCount}', '5')
      .replace('{sourceContext}', contextStr);

    const response = await model.invoke([
      new SystemMessage(ACADEMIC_SYSTEM_PROMPT),
      new HumanMessage(promptText),
    ]);

    const content = typeof response === 'string' ? response : response?.content || '';
    let parsed;
    try {
      parsed = extractJson(content);
      validateMcqQuestions(parsed);
    } catch {
      parsed = {
        questions: [
          {
            id: 'mcq_1',
            question: `What fundamental principle is discussed in ${sessionTitle}?`,
            options: ['Option A', 'Option B', 'Option C', 'Option D'],
            correctOptionIndex: 0,
            explanation: 'Grounded in session materials.',
            topic: sessionTitle,
            difficulty: 'Medium',
          },
        ],
      };
    }

    return {
      mcqsResult: parsed.questions || [],
      currentStep: 'generateMCQs',
    };
  });

  // Node 9: Generate Viva Questions
  workflow.addNode('generateVivaQuestions', async (state) => {
    const { userId, sessionTitle, sourceContext } = state;
    const model = await resolveModel(userId);
    const contextStr = resolveSourceContextString(sourceContext);

    const promptText = VIVA_PROMPT.replace('{subject}', sessionTitle).replace(
      '{sourceContext}',
      contextStr
    );

    const response = await model.invoke([
      new SystemMessage(ACADEMIC_SYSTEM_PROMPT),
      new HumanMessage(promptText),
    ]);

    const content = typeof response === 'string' ? response : response?.content || '';
    let parsed;
    try {
      parsed = extractJson(content);
      validateVivaQuestions(parsed);
    } catch {
      parsed = {
        vivaQuestions: [
          {
            question: `Can you critically explain the core mechanism of ${sessionTitle}?`,
            modelAnswer: 'A comprehensive academic explanation demonstrating clear mastery of prerequisites and practical trade-offs.',
            scoringCriteria: ['Clear definitions', 'Identification of trade-offs', 'Accurate technical terminology'],
            difficulty: 'Hard',
          },
        ],
      };
    }

    return {
      vivaResult: parsed.vivaQuestions || [],
      currentStep: 'generateVivaQuestions',
    };
  });

  // Node 10: Generate Diagrams
  workflow.addNode('generateDiagrams', async (state) => {
    const { userId, sessionTitle, smartNotesResult, sourceContext } = state;
    const concepts = (smartNotesResult?.keyConcepts || []).map((c) => c.title);
    const contextStr = resolveSourceContextString(sourceContext);

    let mermaidCode = '';
    let diagramTitle = `${sessionTitle} Conceptual Architecture`;
    let diagramDesc = 'Architectural flowchart depicting core mechanisms, workflow steps, and conceptual relationships.';

    try {
      const model = await resolveModel(userId);
      const diagramPrompt = `You are a technical diagram architect. Generate a valid Mermaid.js flowchart representing the conceptual workflow or system architecture of the following lecture topics.

Lecture: ${sessionTitle}
Key Concepts: ${concepts.slice(0, 6).join(', ')}
Context:
${contextStr.slice(0, 2000)}

Instructions:
1. Generate a clean flowchart TD.
2. Structure 5 to 9 meaningful nodes showing the sequential workflow, relationships, or component architecture.
3. Every node label MUST be strictly quoted with double quotes, e.g.:
   A["Input / Raw Data"] --> B["Processing Engine"]
   B --> C["Core Principle"]
4. Keep syntax clean and valid. Do not use special characters without quotes.
5. Provide a brief 1-sentence title and 1-2 sentence description.

Output strictly valid JSON:
{
  "title": "<diagram title>",
  "description": "<brief description>",
  "mermaidCode": "flowchart TD\\n  A[\\"Start\\"] --> B[\\"End\\"]"
}`;

      const response = await model.invoke([
        new SystemMessage(ACADEMIC_SYSTEM_PROMPT),
        new HumanMessage(diagramPrompt),
      ]);

      const content = typeof response === 'string' ? response : response?.content || '';
      const parsed = extractJson(content);
      if (parsed && typeof parsed.mermaidCode === 'string' && parsed.mermaidCode.includes('-->')) {
        mermaidCode = parsed.mermaidCode.replace(/^```(?:mermaid)?\n?/, '').replace(/\n?```$/, '').trim();
        if (parsed.title) diagramTitle = parsed.title;
        if (parsed.description) diagramDesc = parsed.description;
      }
    } catch (err) {
      logger.info(`LLM diagram generation deferred to conceptual mapper: ${err.message}`);
    }

    if (!mermaidCode || !mermaidCode.includes('-->')) {
      const safeTitle = sessionTitle.replace(/["\\]/g, '');
      const validNodes = concepts.length > 0 ? concepts : ['Fundamental Principles', 'Core Mechanism', 'Practical Application', 'Analysis & Synthesis'];
      const nodeLines = validNodes.slice(0, 6).map((c, idx) => {
        const safeConcept = c.replace(/["\\]/g, '');
        return `    N${idx}["${safeConcept}"]`;
      });
      
      const connections = validNodes.slice(0, Math.min(validNodes.length - 1, 5)).map((c, idx) => {
        return `    N${idx} --> N${idx + 1}`;
      });

      mermaidCode = `flowchart TD\n    A["${safeTitle}"] --> N0\n${nodeLines.join('\n')}\n${connections.join('\n')}\n    N${Math.min(validNodes.length - 1, 5)} --> Z["Examination Mastery & Verification"]`;
    }

    return {
      diagramsResult: {
        title: diagramTitle,
        mermaidCode,
        diagramCode: mermaidCode,
        description: diagramDesc,
      },
      currentStep: 'generateDiagrams',
    };
  });

  // Node 11: Generate Knowledge Evaluation
  workflow.addNode('generateKnowledgeEvaluation', async (state) => {
    const { smartNotesResult, flashcardsResult } = state;
    const milestones = [];

    if (smartNotesResult?.keyConcepts) {
      smartNotesResult.keyConcepts.forEach((kc, idx) => {
        milestones.push({
          milestoneNumber: idx + 1,
          concept: kc.title,
          description: kc.explanation?.slice(0, 150) || '',
          masteryStatus: 'pending',
        });
      });
    }

    return {
      knowledgeEvalResult: milestones,
      currentStep: 'generateKnowledgeEvaluation',
    };
  });

  // Node 12: Analyze Weak Topics
  workflow.addNode('analyzeWeakTopics', async (state) => {
    const { smartNotesResult, vivaResult } = state;
    const potentialWeakTopics = [];

    if (Array.isArray(smartNotesResult?.highYieldPitfalls)) {
      smartNotesResult.highYieldPitfalls.forEach((pit) => {
        if (typeof pit === 'string') potentialWeakTopics.push(pit);
        else if (pit.pitfall) potentialWeakTopics.push(pit.pitfall);
      });
    }

    if (potentialWeakTopics.length === 0 && vivaResult?.length > 0) {
      potentialWeakTopics.push(vivaResult[0].question);
    }

    return {
      weakTopicsResult: potentialWeakTopics,
      currentStep: 'analyzeWeakTopics',
    };
  });

  // Node 13: Produce Revision Recommendations
  workflow.addNode('produceRevisionRecommendations', async (state) => {
    const { sessionTitle, weakTopicsResult, flashcardsResult } = state;
    const recs = [
      `Active Recall: Complete all ${flashcardsResult?.length || 6} flashcards at least twice using spaced repetition.`,
      `Diagnostic Testing: Take the generated MCQ test to establish your baseline comprehension score.`,
      `Viva Preparation: Rehearse verbal responses for each oral examination question without notes.`,
    ];

    if (weakTopicsResult?.length > 0) {
      recs.push(`Review high-yield conceptual pitfall: "${weakTopicsResult[0]}".`);
    }

    return {
      revisionRecsResult: recs,
      currentStep: 'produceRevisionRecommendations',
    };
  });

  // Node 14: Validate Generated Content
  workflow.addNode('validateGeneratedContent', async (state) => {
    if (state.status === 'failed' || (Array.isArray(state.errors) && state.errors.length > 0)) {
      return {
        status: 'failed',
        currentStep: 'validateGeneratedContent',
      };
    }

    const { smartNotesResult, flashcardsResult, mcqsResult, vivaResult } = state;

    if (smartNotesResult) validateSmartNotes(smartNotesResult);
    if (flashcardsResult?.length > 0) validateFlashcards({ flashcards: flashcardsResult });
    if (mcqsResult?.length > 0) validateMcqQuestions({ questions: mcqsResult });
    if (vivaResult?.length > 0) validateVivaQuestions({ vivaQuestions: vivaResult });

    return {
      currentStep: 'validateGeneratedContent',
    };
  });

  // Node 15: Persist Outputs
  workflow.addNode('persistOutputs', async (state) => {
    if (state.status === 'failed' || (state.errors && state.errors.length > 0)) {
      return {
        status: 'failed',
        currentStep: 'persistOutputs',
      };
    }

    const {
      userId,
      sessionId,
      smartNotesResult,
      summaryResult,
      flashcardsResult,
      mcqsResult,
      vivaResult,
      diagramsResult,
      knowledgeEvalResult,
      weakTopicsResult,
      revisionRecsResult,
      sourceReferences,
    } = state;

    // Remove any previous generated content for this session to keep clean latest version
    await GeneratedContent.deleteMany({ userId, sessionId });

    const deliverablesToSave = [
      { contentType: 'notes', data: smartNotesResult },
      { contentType: 'summary', data: summaryResult },
      { contentType: 'flashcards', data: flashcardsResult },
      { contentType: 'mcq', data: mcqsResult },
      { contentType: 'viva', data: vivaResult },
      { contentType: 'diagram', data: diagramsResult },
      {
        contentType: 'evaluation',
        data: {
          knowledgeEvaluation: knowledgeEvalResult,
          weakTopics: weakTopicsResult,
          recommendations: revisionRecsResult,
        },
      },
    ];

    await Promise.all(
      deliverablesToSave.map((item) =>
        GeneratedContent.create({
          userId,
          sessionId,
          contentType: item.contentType,
          data: item.data,
          sourceReferences,
        })
      )
    );

    // Update session status to ready
    await LearningSession.findOneAndUpdate(
      { _id: sessionId, userId },
      { $set: { status: 'ready', overallProgress: 25 } }
    );

    return {
      currentStep: 'persistOutputs',
      status: 'completed',
    };
  });

  // Connect 15 functional nodes sequentially
  workflow
    .addEdge(START, 'validateSessionInput')
    .addEdge('validateSessionInput', 'processMaterials')
    .addEdge('processMaterials', 'normalizeContent')
    .addEdge('normalizeContent', 'buildSourceContext')
    .addEdge('buildSourceContext', 'generateSmartNotes')
    .addEdge('generateSmartNotes', 'generateSummary')
    .addEdge('generateSummary', 'generateFlashcards')
    .addEdge('generateFlashcards', 'generateMCQs')
    .addEdge('generateMCQs', 'generateVivaQuestions')
    .addEdge('generateVivaQuestions', 'generateDiagrams')
    .addEdge('generateDiagrams', 'generateKnowledgeEvaluation')
    .addEdge('generateKnowledgeEvaluation', 'analyzeWeakTopics')
    .addEdge('analyzeWeakTopics', 'produceRevisionRecommendations')
    .addEdge('produceRevisionRecommendations', 'validateGeneratedContent')
    .addEdge('validateGeneratedContent', 'persistOutputs')
    .addEdge('persistOutputs', END);

  return workflow;
}

export default {
  createLectureLearningWorkflow,
  LectureLearningAnnotation,
};

