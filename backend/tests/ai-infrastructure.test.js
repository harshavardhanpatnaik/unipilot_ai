import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

if (!process.env.MONGOMS_SYSTEM_BINARY) {
  process.env.MONGOMS_SYSTEM_BINARY = 'C:\\Program Files\\MongoDB\\Server\\8.3\\bin\\mongod.exe';
}

import app from '../src/app.js';
import User from '../src/models/user.model.js';
import LLMConfiguration from '../src/models/llmConfiguration.model.js';
import * as llmService from '../src/services/llm.service.js';
import { encryptApiKey } from '../src/utils/encryption.js';
import { createChatModel } from '../src/ai/llm/llmFactory.js';
import { BYOKChatModel } from '../src/ai/llm/byokChatModel.js';
import {
  formatPrompt,
  createPromptMessages,
  ACADEMIC_SYSTEM_PROMPT,
  TOPIC_ANALYSIS_PROMPT,
  STUDY_PLAN_PROMPT,
  SMART_NOTES_PROMPT,
  FLASHCARDS_PROMPT,
  MCQ_ASSESSMENT_PROMPT,
  VIVA_PROMPT,
} from '../src/ai/prompts/index.js';
import {
  extractJson,
  parseAndValidateOutput,
  validateTopicAnalysis,
  validateStudyPlan,
  validateSmartNotes,
  validateFlashcards,
  validateMcqQuestions,
  validateVivaQuestions,
} from '../src/ai/parsers/structuredParser.js';
import {
  estimateTokens,
  getModelContextLimit,
  truncateToTokenLimit,
  fitsInContextWindow,
} from '../src/ai/utils/contextManager.js';
import {
  buildSourceContext,
  extractCitations,
  verifyCitations,
} from '../src/ai/utils/sourceAttribution.js';
import { normalizeAIError } from '../src/ai/utils/aiErrorHandler.js';
import { BaseWorkflow } from '../src/ai/graph/baseWorkflow.js';
import { executionTracker } from '../src/ai/graph/executionTracker.js';
import { generateEducationalImage, generateDiagramFallback } from '../src/ai/image/imageService.js';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';

let mongoServer;

describe('Shared AI Infrastructure Suite (Phase 5)', () => {
  let userAId;
  let userBId;
  let userACookie;
  let userBCookie;

  const userA = {
    name: 'Ada Lovelace',
    email: 'ada.ai@university.edu',
    password: 'Password123#Ada',
  };

  const userB = {
    name: 'Alan Turing',
    email: 'alan.ai@university.edu',
    password: 'Password123#Alan',
  };

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);

    // Register User A
    const resA = await request(app).post('/api/v1/auth/register').send(userA);
    assert.strictEqual(resA.status, 201);
    userAId = resA.body.data.user.id;
    userACookie = resA.headers['set-cookie'];

    // Register User B
    const resB = await request(app).post('/api/v1/auth/register').send(userB);
    assert.strictEqual(resB.status, 201);
    userBId = resB.body.data.user.id;
    userBCookie = resB.headers['set-cookie'];
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  // =========================================================================
  // 1. BYOK LLM Factory & Tenant Resolution
  // =========================================================================
  describe('1. BYOK LLM Factory & Tenant Resolution', () => {
    it('should fail with CONFIGURATION_REQUIRED when user has no active BYOK key', async () => {
      await assert.rejects(
        async () => {
          await createChatModel(userAId);
        },
        (err) => {
          assert.strictEqual(err.code, 'CONFIGURATION_REQUIRED');
          assert.strictEqual(err.statusCode, 400);
          return true;
        }
      );
    });

    it('should successfully create BYOKChatModel after user configures a key', async () => {
      await llmService.saveUserConfiguration(userAId, {
        providerId: 'gemini',
        selectedModel: 'gemini-1.5-flash',
        apiKey: 'test-gemini-key-1234567890',
        setActive: true,
      });

      const model = await createChatModel(userAId);
      assert(model instanceof BYOKChatModel, 'Should be instance of BYOKChatModel');
      assert.strictEqual(model.provider, 'gemini');
      assert.strictEqual(model.modelName, 'gemini-1.5-flash');
      assert.strictEqual(model.userId, userAId);
    });

    it('should strictly isolate User B when User A has a configured key but User B does not', async () => {
      // User A has key; User B has none
      await assert.rejects(
        async () => {
          await createChatModel(userBId);
        },
        (err) => {
          assert.strictEqual(err.code, 'CONFIGURATION_REQUIRED');
          return true;
        }
      );
    });
  });

  // =========================================================================
  // 2. Prompt Templates and Manager
  // =========================================================================
  describe('2. Prompt Templates & Safe Management', () => {
    it('should format templates with parameter interpolation', () => {
      const formatted = formatPrompt(STUDY_PLAN_PROMPT, {
        subject: 'Algorithms and Data Structures',
        daysRemaining: 21,
        dailyHours: 3,
        topicsContext: 'Dynamic Programming, Graph Theory',
      });

      assert(formatted.includes('Algorithms and Data Structures'));
      assert(formatted.includes('Dynamic Programming'));
      assert(formatted.includes('21'));
    });

    it('should throw an error when required template variables are missing', () => {
      assert.throws(() => {
        formatPrompt(TOPIC_ANALYSIS_PROMPT, {}, { strict: true });
      }, /Missing required prompt parameter/);
    });

    it('should create valid LangChain SystemMessage and HumanMessage array', () => {
      const messages = createPromptMessages(
        TOPIC_ANALYSIS_PROMPT,
        {
          subject: 'Algorithms',
          sourceContext: 'Lecture 1: Linked Lists\nLecture 2: Trees',
        },
        ACADEMIC_SYSTEM_PROMPT
      );

      assert.strictEqual(messages.length, 2);
      assert(messages[0] instanceof SystemMessage);
      assert(messages[1] instanceof HumanMessage);
      assert(messages[0].content.includes('UniPilot AI'));
      assert(messages[1].content.includes('Linked Lists'));
    });
  });

  // =========================================================================
  // 3. Structured Output Parsing & Validation
  // =========================================================================
  describe('3. Structured Output Parsing & Validation', () => {
    it('should strip markdown code fences and parse JSON cleanly', () => {
      const fenced = '```json\n{\n  "status": "ok",\n  "count": 42\n}\n```';
      const parsed = extractJson(fenced);
      assert.strictEqual(parsed.status, 'ok');
      assert.strictEqual(parsed.count, 42);
    });

    it('should fix trailing commas in LLM JSON output', () => {
      const dirtyJson = '{\n  "title": "Study Guide",\n  "items": [1, 2, 3, ],\n}';
      const parsed = extractJson(dirtyJson);
      assert.strictEqual(parsed.title, 'Study Guide');
      assert.strictEqual(parsed.items.length, 3);
    });

    it('should validate topic analysis schema successfully', () => {
      const validData = {
        topics: [
          {
            id: 'top-1',
            name: 'Recursion and Backtracking',
            importance: 'high',
            estimatedHours: 4,
            subtopics: ['Base Cases', 'N-Queens'],
            pyqFrequency: 'frequent',
          },
        ],
        priorityOrder: ['top-1'],
        totalEstimatedHours: 4,
      };

      const validated = validateTopicAnalysis(validData);
      assert.strictEqual(validated.topics.length, 1);
      assert.strictEqual(validated.topics[0].importance, 'high');
    });

    it('should throw validation error on invalid topic analysis schema', () => {
      const invalidData = { topics: 'not-an-array' };
      assert.throws(() => {
        validateTopicAnalysis(invalidData);
      }, /missing "topics" array/);
    });

    it('should validate flashcards schema successfully', () => {
      const validFlashcards = {
        flashcards: [
          {
            id: 'fc-1',
            topic: 'Operating Systems',
            front: 'What is a deadlock?',
            back: 'A state where each process waits for a resource held by another.',
            difficulty: 'medium',
          },
        ],
      };

      const validated = validateFlashcards(validFlashcards);
      assert.strictEqual(validated.flashcards.length, 1);
      assert.strictEqual(validated.flashcards[0].difficulty, 'medium');
    });

    it('should validate MCQ questions schema successfully', () => {
      const validMcqs = {
        questions: [
          {
            id: 'q-1',
            question: 'What is the time complexity of binary search on sorted array?',
            options: ['O(n)', 'O(log n)', 'O(n^2)', 'O(1)'],
            correctOptionIndex: 1,
            explanation: 'Binary search halves the search space at each step.',
            difficulty: 'easy',
          },
        ],
      };

      const validated = validateMcqQuestions(validMcqs);
      assert.strictEqual(validated.questions.length, 1);
      assert.strictEqual(validated.questions[0].correctOptionIndex, 1);
    });

    it('should parse and validate using parseAndValidateOutput', () => {
      const rawOutput = '```json\n{"questions": [{"id": "v-1", "question": "Explain virtual memory.", "sampleAnswer": "Abstraction providing illusion of large memory.", "keyPoints": ["Paging", "Page Tables"]}]}\n```';
      const validated = parseAndValidateOutput(rawOutput, validateVivaQuestions);
      assert.strictEqual(validated.questions.length, 1);
      assert.strictEqual(validated.questions[0].question, 'Explain virtual memory.');
    });
  });

  // =========================================================================
  // 4. Context Window & Token Management
  // =========================================================================
  describe('4. Context Window & Token Management', () => {
    it('should estimate token count accurately', () => {
      const text = 'This is an academic study sentence.';
      const tokens = estimateTokens(text);
      assert(tokens > 0 && tokens < 20);
      assert.strictEqual(estimateTokens(''), 0);
    });

    it('should retrieve model context limits with safe fallback', () => {
      assert.strictEqual(getModelContextLimit('gemini-1.5-flash'), 1000000);
      assert.strictEqual(getModelContextLimit('llama-3.3-70b-versatile'), 128000);
      assert.strictEqual(getModelContextLimit('unknown-model'), 32000); // Safe fallback
    });

    it('should safely truncate long text without splitting mid-word', () => {
      const longText = 'Sentence one. Sentence two. Sentence three. Sentence four. Sentence five. '.repeat(20);
      const result = truncateToTokenLimit(longText, 10);
      assert.strictEqual(result.truncated, true);
      assert(result.text.length < longText.length);
    });

    it('should correctly check fitsInContextWindow', () => {
      const shortText = 'Short note.';
      assert.strictEqual(fitsInContextWindow(shortText, 'gemini-1.5-flash', 1000), true);
    });
  });

  // =========================================================================
  // 5. Source Grounding & Attribution
  // =========================================================================
  describe('5. Source Grounding & Attribution', () => {
    const sampleSources = [
      {
        fileName: 'Algorithms_Lecture_1.pdf',
        fileType: 'pdf',
        pageNumber: 14,
        content: 'Dijkstra algorithm computes shortest paths from a single source node in weighted graphs with non-negative edge weights.',
      },
      {
        fileName: 'Lecture_Slide_OS.pptx',
        fileType: 'presentation',
        slideNumber: 5,
        content: 'Semaphore is a synchronization tool introduced by Dijkstra.',
      },
    ];

    it('should build structured source context with numbered citations and headers', () => {
      const context = buildSourceContext(sampleSources);
      assert(context.includes('Source 1: Algorithms_Lecture_1.pdf'));
      assert(context.includes('Page 14'));
      assert(context.includes('Source 2: Lecture_Slide_OS.pptx'));
      assert(context.includes('Slide 5'));
      assert(context.includes('non-negative edge weights'));
    });

    it('should extract citations from generated AI text', () => {
      const aiResponse = 'As explained in [Source 1: Algorithms_Lecture_1.pdf | Page 14], Dijkstra handles non-negative weights. Later in [Source 2: Lecture_Slide_OS.pptx | Slide 5], semaphores are introduced.';
      const citations = extractCitations(aiResponse);
      assert.strictEqual(citations.length, 2);
      assert.strictEqual(citations[0].sourceNumber, 1);
      assert.strictEqual(citations[0].fileName, 'Algorithms_Lecture_1.pdf');
      assert.strictEqual(citations[0].page, 14);
      assert.strictEqual(citations[1].sourceNumber, 2);
    });

    it('should verify citations against original sources and flag ungrounded references', () => {
      const validCitations = [{ sourceNumber: 1, raw: '[Source 1]' }];
      const resultValid = verifyCitations(validCitations, sampleSources);
      assert.strictEqual(resultValid.isValid, true);
      assert.strictEqual(resultValid.invalidCitations.length, 0);

      const invalidCitations = [{ sourceNumber: 99, raw: '[Source 99]' }];
      const resultInvalid = verifyCitations(invalidCitations, sampleSources);
      assert.strictEqual(resultInvalid.isValid, false);
      assert.strictEqual(resultInvalid.invalidCitations.length, 1);
    });
  });

  // =========================================================================
  // 6. AI Error Normalization
  // =========================================================================
  describe('6. AI Error Normalization', () => {
    it('should normalize rate limit (429) errors gracefully', () => {
      const rateLimitErr = new Error('429 Too Many Requests: quota exceeded');
      rateLimitErr.status = 429;
      const normalized = normalizeAIError(rateLimitErr, { provider: 'groq' });
      assert.strictEqual(normalized.statusCode, 429);
      assert.strictEqual(normalized.code, 'RATE_LIMIT_EXCEEDED');
      assert(normalized.message.includes('Rate limit exceeded'));
    });

    it('should normalize timeout errors gracefully without secret exposure', () => {
      const timeoutErr = new Error('The operation was aborted due to timeout');
      timeoutErr.name = 'TimeoutError';
      const normalized = normalizeAIError(timeoutErr, { provider: 'gemini' });
      assert.strictEqual(normalized.statusCode, 504);
      assert.strictEqual(normalized.code, 'LLM_TIMEOUT');
      assert(normalized.message.includes('timed out'));
    });

    it('should normalize authentication errors to PROVIDER_AUTH_FAILED', () => {
      const authErr = new Error('401 Unauthorized: Invalid API key provided');
      authErr.status = 401;
      const normalized = normalizeAIError(authErr, { provider: 'openai' });
      assert.strictEqual(normalized.statusCode, 401);
      assert.strictEqual(normalized.code, 'PROVIDER_AUTH_FAILED');
      assert(normalized.message.includes('Authentication failed with openai'));
    });
  });

  // =========================================================================
  // 7. LangGraph BaseWorkflow Execution
  // =========================================================================
  describe('7. LangGraph BaseWorkflow Execution & Latency Tracking', () => {
    it('should construct, compile, and execute a multi-node workflow graph', async () => {
      const workflow = new BaseWorkflow({
        name: 'test_academic_workflow',
        timeoutMs: 15000,
      });

      // Node 1: Preprocessing
      workflow.addNode('preprocess', async (state) => {
        return {
          currentStep: 'preprocessed',
          documents: [...(state.documents || []), { processed: true }],
        };
      });

      // Node 2: Analysis
      workflow.addNode('analyze', async (state) => {
        return {
          currentStep: 'analyzed',
          structuredData: { topicsFound: 3 },
          status: 'completed',
        };
      });

      // Edges: START -> preprocess -> analyze -> END
      workflow.addEdge('__start__', 'preprocess');
      workflow.addEdge('preprocess', 'analyze');
      workflow.addEdge('analyze', '__end__');

      const compiled = workflow.compile();
      assert(compiled, 'Workflow should compile successfully');

      const result = await workflow.run({
        userId: userAId,
        sessionId: 'test-session-001',
        subject: 'Data Structures',
        status: 'pending',
      });

      assert.strictEqual(result.sessionId, 'test-session-001');
      assert.strictEqual(result.currentStep, 'analyzed');
      assert.strictEqual(result.status, 'completed');
      assert.strictEqual(result.structuredData.topicsFound, 3);
      assert.strictEqual(result.documents.length, 1);
      assert(result.executionLogs.length >= 2, 'Execution logs should record node executions');
      assert(result.executionLogs[0].durationMs >= 0);
    });

    it('should support conditional routing edges based on state', async () => {
      const workflow = new BaseWorkflow({ name: 'conditional_test' });

      workflow.addNode('check_urgency', async (state) => {
        return { currentStep: 'checked' };
      });

      workflow.addNode('fast_track', async (state) => {
        return { structuredData: { mode: 'fast' }, status: 'completed' };
      });

      workflow.addNode('thorough_plan', async (state) => {
        return { structuredData: { mode: 'thorough' }, status: 'completed' };
      });

      workflow.addEdge('__start__', 'check_urgency');
      workflow.addConditionalEdge('check_urgency', (state) => {
        return state.urgency === 'high' ? 'fast_track' : 'thorough_plan';
      }, {
        fast_track: 'fast_track',
        thorough_plan: 'thorough_plan',
      });
      workflow.addEdge('fast_track', '__end__');
      workflow.addEdge('thorough_plan', '__end__');

      workflow.compile();

      const fastResult = await workflow.run({
        userId: userAId,
        sessionId: 'session-urgent',
        urgency: 'high',
      });
      assert.strictEqual(fastResult.structuredData.mode, 'fast');

      const normalResult = await workflow.run({
        userId: userAId,
        sessionId: 'session-normal',
        urgency: 'low',
      });
      assert.strictEqual(normalResult.structuredData.mode, 'thorough');
    });
  });

  // =========================================================================
  // 8. Execution Tracker & Tenant Isolation
  // =========================================================================
  describe('8. Execution Tracker & Strict Tenant Isolation', () => {
    it('should record execution status and enforce cross-user isolation', () => {
      const sessionA = 'session-user-a-999';
      const sessionB = 'session-user-b-888';

      // Record User A execution
      executionTracker.recordStart(sessionA, userAId, 'exam_rescue');
      executionTracker.recordStep(sessionA, 'processing_files', { progress: 50 });

      // Record User B execution
      executionTracker.recordStart(sessionB, userBId, 'lecture_to_learning');

      // User A can access their own session
      const statusA = executionTracker.getExecutionStatus(sessionA, userAId);
      assert.strictEqual(statusA.sessionId, sessionA);
      assert.strictEqual(statusA.currentStep, 'processing_files');
      assert.strictEqual(statusA.metadata.progress, 50);

      // User B CANNOT access User A session (returns null)
      const unauthorizedAccess = executionTracker.getExecutionStatus(sessionA, userBId);
      assert.strictEqual(unauthorizedAccess, null, 'User B must not see User A session');

      // User A list only includes User A sessions
      const userAExecutions = executionTracker.getUserExecutions(userAId);
      assert(userAExecutions.some((e) => e.sessionId === sessionA));
      assert(!userAExecutions.some((e) => e.sessionId === sessionB));

      // Clean up User A session
      executionTracker.recordComplete(sessionA, { done: true });
      const completedStatus = executionTracker.getExecutionStatus(sessionA, userAId);
      assert.strictEqual(completedStatus.status, 'completed');
    });
  });

  // =========================================================================
  // 9. Educational Image & Diagram Fallback Service
  // =========================================================================
  describe('9. Educational Image & Diagram Fallback Service', () => {
    it('should generate Mermaid diagram fallback when direct image generation is unsupported', () => {
      const diagram = generateDiagramFallback({
        title: 'Binary Search Tree',
        concept: 'Data Structures',
      });

      assert.strictEqual(diagram.success, true);
      assert.strictEqual(diagram.isDiagramFallback, true);
      assert.strictEqual(diagram.format, 'mermaid');
      assert(diagram.diagramCode.includes('Binary Search Tree'));
    });

    it('should return diagram fallback for providers like Gemini that do not offer text-to-image API', async () => {
      const result = await generateEducationalImage(userAId, {
        prompt: 'Diagram of a linked list',
        title: 'Linked List Architecture',
      });

      assert.strictEqual(result.success, true);
      assert.strictEqual(result.isDiagramFallback, true);
      assert.strictEqual(result.format, 'mermaid');
    });

    it('should return diagram fallback gracefully when user has no BYOK key configured', async () => {
      // User B has no key configured
      const result = await generateEducationalImage(userBId, {
        prompt: 'Flowchart of CPU scheduling',
        title: 'CPU Scheduling',
      });

      assert.strictEqual(result.success, true);
      assert.strictEqual(result.isDiagramFallback, true);
      assert(result.diagramCode.includes('CPU Scheduling'));
    });
  });

  // =========================================================================
  // 10. AI HTTP Endpoints & Authorization
  // =========================================================================
  describe('10. AI HTTP Endpoints & Authorization (/api/v1/ai)', () => {
    it('should reject unauthenticated requests with 401', async () => {
      const res = await request(app).get('/api/v1/ai/status');
      assert.strictEqual(res.status, 401);
      assert.strictEqual(res.body.success, false);
    });

    it('should return AI status for authenticated student with active configuration', async () => {
      const res = await request(app)
        .get('/api/v1/ai/status')
        .set('Cookie', userACookie);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.data.isReady, true);
      assert.strictEqual(res.body.data.activeProvider, 'gemini');
      assert.strictEqual(res.body.data.activeModel, 'gemini-1.5-flash');
      assert.strictEqual(res.body.data.capabilities.diagramFallback, true);
    });

    it('should return isReady: false for authenticated student without configuration', async () => {
      const res = await request(app)
        .get('/api/v1/ai/status')
        .set('Cookie', userBCookie);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.data.isReady, false);
    });

    it('should generate visual diagram fallback via POST /api/v1/ai/generate-visual', async () => {
      const res = await request(app)
        .post('/api/v1/ai/generate-visual')
        .set('Cookie', userACookie)
        .send({
          title: 'Neural Network Architecture',
          concept: 'Deep Learning',
        });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.data.isDiagramFallback, true);
      assert(res.body.data.diagramCode.includes('Neural Network Architecture'));
    });

    it('should return user executions via GET /api/v1/ai/executions', async () => {
      const res = await request(app)
        .get('/api/v1/ai/executions')
        .set('Cookie', userACookie);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert(Array.isArray(res.body.data.executions));
    });

    it('should return 404 when querying an execution session owned by another user', async () => {
      // User B tries to query session owned by User A
      const res = await request(app)
        .get('/api/v1/ai/executions/session-user-a-999')
        .set('Cookie', userBCookie);

      assert.strictEqual(res.status, 404);
      assert.strictEqual(res.body.success, false);
    });
  });
});
