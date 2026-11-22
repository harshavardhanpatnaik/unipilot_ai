import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import AdmZip from 'adm-zip';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import User from '../src/models/user.model.js';
import LearningSession from '../src/models/learningSession.model.js';
import GeneratedContent from '../src/models/generatedContent.model.js';
import * as llmService from '../src/services/llm.service.js';
import { createChatModel } from '../src/ai/llm/llmFactory.js';
import { createLectureLearningWorkflow } from '../src/ai/graph/lectureLearningWorkflow.js';
import { BaseWorkflow, START, END } from '../src/ai/graph/baseWorkflow.js';
import executionTracker from '../src/ai/graph/executionTracker.js';
import { extractPptx } from '../src/services/media/documentProcessor.js';
import { runLectureLearningWorkflow } from '../src/services/lectureLearning.service.js';
import {
  validateSmartNotes,
  validateFlashcards,
  validateMcqQuestions,
  validateVivaQuestions,
} from '../src/ai/parsers/structuredParser.js';

let mongoServer;

describe('Lecture-to-Learning Runtime & Workflow Debugging Suite', () => {
  let studentId;

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);

    const user = await User.create({
      name: 'Ada Lovelace',
      email: 'ada.lovelace@test.edu',
      passwordHash: 'hashed_pw_test',
    });
    studentId = user._id.toString();

    // Configure OpenRouter BYOK for student
    await llmService.saveUserConfiguration(studentId, {
      providerId: 'openrouter',
      selectedModel: 'meta-llama/llama-3.3-70b-instruct',
      apiKey: 'sk-or-v1-test-openrouter-key-ada-987654321',
      setActive: true,
    });
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  describe('1. PPTX Extraction & XML Parsing', () => {
    it('creates and extracts real PPTX zip archive with slide XML tags and XML entities', async () => {
      const zip = new AdmZip();

      // Add presentation XML files
      const slide1Xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:sp>
        <p:txBody>
          <a:p><a:r><a:t>Lecture 1: Introduction to AI &amp; Machine Learning</a:t></a:r></a:p>
          <a:p><a:r><a:t>Course Prerequisites: Linear Algebra &lt;Calculus&gt; &amp; Probability</a:t></a:r></a:p>
        </p:txBody>
      </p:sp>
    </p:spTree>
  </p:cSld>
</p:sld>`;

      const slide2Xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:sp>
        <p:txBody>
          <a:p><a:r><a:t>Core Mechanism: Gradient Descent Algorithm</a:t></a:r></a:p>
          <a:p><a:r><a:t>Formula: w = w - eta * grad(L)</a:t></a:r></a:p>
        </p:txBody>
      </p:sp>
    </p:spTree>
  </p:cSld>
</p:sld>`;

      zip.addFile('ppt/slides/slide1.xml', Buffer.from(slide1Xml, 'utf-8'));
      zip.addFile('ppt/slides/slide2.xml', Buffer.from(slide2Xml, 'utf-8'));

      const pptxBuffer = zip.toBuffer();
      const result = await extractPptx(pptxBuffer, 'AI_Lecture.pptx');

      assert.strictEqual(result.metadata.slideCount, 2);
      assert.strictEqual(result.segments.length, 2);
      assert.strictEqual(result.segments[0].slide, 1);
      assert.ok(result.segments[0].text.includes('Introduction to AI & Machine Learning'));
      assert.ok(result.segments[0].text.includes('Linear Algebra <Calculus> & Probability'));
      assert.strictEqual(result.segments[1].slide, 2);
      assert.ok(result.segments[1].text.includes('Gradient Descent'));
      assert.ok(result.extractedText.includes('[Slide 1]:'));
      assert.ok(result.extractedText.includes('[Slide 2]:'));
    });

    it('handles Windows backslash separators in PPTX zip entries', async () => {
      const zip = new AdmZip();
      const slideXml = `<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:p><a:t>Windows Zip Path Slide Content</a:t></a:p></p:sld>`;
      zip.addFile('ppt\\slides\\slide1.xml', Buffer.from(slideXml, 'utf-8'));

      const pptxBuffer = zip.toBuffer();
      const result = await extractPptx(pptxBuffer, 'Windows_Lecture.pptx');

      assert.strictEqual(result.segments.length, 1);
      assert.strictEqual(result.segments[0].slide, 1);
      assert.ok(result.segments[0].text.includes('Windows Zip Path Slide Content'));
    });
  });

  describe('2. sourceContext Data Contract & Workflow Node Execution', () => {
    it('verifies buildSourceContext returns a string, preventing sourceContext.slice is not a function', async () => {
      const mockLLM = {
        invoke: async () => ({
          content: JSON.stringify({
            title: 'Neural Networks 101',
            summary: 'Comprehensive review of backpropagation and loss functions.',
            keyConcepts: [{ title: 'Backprop', explanation: 'Chain rule applied to neural network weights.', sourceCitation: 'Lecture.pptx' }],
          }),
        }),
      };

      const session = await LearningSession.create({
        userId: studentId,
        title: 'Neural Networks 101',
        materials: [
          {
            originalFilename: 'Lecture.pptx',
            fileType: 'ppt',
            extractedText: '[Slide 1]: Neural Networks basics. [Slide 2]: Backpropagation and loss minimization.',
            segments: [
              { slide: 1, text: 'Neural Networks basics.' },
              { slide: 2, text: 'Backpropagation and loss minimization.' },
            ],
            metadata: { slideCount: 2, wordCount: 10 },
            processingStatus: 'completed',
          },
        ],
      });

      const workflow = createLectureLearningWorkflow({ llm: mockLLM });
      const finalState = await workflow.run({
        userId: studentId,
        sessionId: session._id.toString(),
        sessionTitle: session.title,
        materials: session.materials,
      });

      // Data contract verification
      assert.strictEqual(typeof finalState.sourceContext, 'string', 'sourceContext must be a string');
      assert.ok(!finalState.sourceContext.includes('[object Object]'), 'sourceContext must not be [object Object]');
      assert.ok(finalState.sourceContext.length > 0);
      assert.strictEqual(finalState.status, 'completed');
      assert.ok(finalState.smartNotesResult);
      assert.ok(finalState.summaryResult);
    });

    it('safely tolerates sourceContext passed as an object or string across all consumers without throwing', async () => {
      // Mock LLM that triggers the fallback catch block in generateSmartNotes
      const failingParseLLM = {
        invoke: async () => ({
          content: 'This is invalid non-JSON output from an LLM.',
        }),
      };

      const session = await LearningSession.create({
        userId: studentId,
        title: 'Fallback Slicing Test',
        materials: [
          {
            originalFilename: 'Notes.txt',
            fileType: 'notes',
            extractedText: 'Lecture notes for fallback testing. Key topic is algorithmic efficiency.',
            segments: [{ page: 1, text: 'Lecture notes for fallback testing.' }],
            processingStatus: 'completed',
          },
        ],
      });

      const workflow = createLectureLearningWorkflow({ llm: failingParseLLM });
      const finalState = await workflow.run({
        userId: studentId,
        sessionId: session._id.toString(),
        sessionTitle: session.title,
        materials: session.materials,
      });

      // Fallback parsing should execute .slice() without throwing TypeError: sourceContext.slice is not a function
      assert.strictEqual(finalState.status, 'completed');
      assert.ok(finalState.smartNotesResult);
      assert.ok(finalState.smartNotesResult.summary);
      assert.ok(finalState.summaryResult);
    });
  });

  describe('3. Workflow Failure Propagation & Execution Tracker Accuracy', () => {
    it('accurately tracks failed status in executionTracker and avoids logging completed on failure', async () => {
      // Create workflow where Node 1 fails (missing session materials)
      const emptySession = await LearningSession.create({
        userId: studentId,
        title: 'Empty Session Test',
        materials: [],
      });

      const workflow = createLectureLearningWorkflow();
      const finalState = await workflow.run({
        userId: studentId,
        sessionId: emptySession._id.toString(),
        sessionTitle: emptySession.title,
        materials: [],
      });

      assert.strictEqual(finalState.status, 'failed');
      assert.ok(finalState.errors.length > 0);

      // Verify execution tracker reports failed, not completed
      const tracked = executionTracker.getExecutionStatus(emptySession._id.toString(), studentId);
      assert.ok(tracked, 'Execution should be registered in tracker');
      assert.strictEqual(tracked.status, 'failed');
    });

    it('short-circuits downstream nodes when an earlier node fails', async () => {
      const customWorkflow = new BaseWorkflow({ name: 'short_circuit_test' });

      let node2Executed = false;
      let node3Executed = false;

      customWorkflow.addNode('node1', async () => {
        throw new Error('Node 1 critical failure');
      });

      customWorkflow.addNode('node2', async () => {
        node2Executed = true;
        return { step: 'node2' };
      });

      customWorkflow.addNode('node3', async () => {
        node3Executed = true;
        return { step: 'node3' };
      });

      customWorkflow
        .addEdge(START, 'node1')
        .addEdge('node1', 'node2')
        .addEdge('node2', 'node3')
        .addEdge('node3', END);

      const finalState = await customWorkflow.run({
        sessionId: 'short-circuit-session',
        userId: studentId,
      });

      assert.strictEqual(finalState.status, 'failed');
      assert.strictEqual(node2Executed, false, 'Node 2 must not execute after Node 1 failure');
      assert.strictEqual(node3Executed, false, 'Node 3 must not execute after Node 1 failure');
    });
  });

  describe('4. Retry Workflow Execution Support', () => {
    it('supports retry on a previously failed session, transitioning from failed -> processing -> ready', async () => {
      const session = await LearningSession.create({
        userId: studentId,
        title: 'Retryable Session',
        status: 'failed',
        materials: [
          {
            originalFilename: 'Retry_Notes.txt',
            fileType: 'notes',
            extractedText: 'Content for retrying workflow execution.',
            segments: [{ page: 1, text: 'Content for retrying workflow execution.' }],
            processingStatus: 'completed',
          },
        ],
      });

      const mockSuccessLLM = {
        invoke: async () => ({
          content: JSON.stringify({
            title: 'Retryable Session',
            summary: 'Session processed successfully after retry.',
            keyConcepts: [{ title: 'Concept A', explanation: 'Explanation A', sourceCitation: 'Retry_Notes.txt' }],
          }),
        }),
      };

      const result = await runLectureLearningWorkflow(studentId, session._id.toString(), {
        llm: mockSuccessLLM,
      });

      assert.ok(result);
      assert.strictEqual(result.session.status, 'ready');

      // Verify DB session updated to ready
      const updatedInDb = await LearningSession.findById(session._id);
      assert.strictEqual(updatedInDb.status, 'ready');

      // Verify deliverables persisted
      const persistedNotes = await GeneratedContent.findOne({
        userId: studentId,
        sessionId: session._id,
        contentType: 'notes',
      });
      assert.ok(persistedNotes);
      assert.strictEqual(persistedNotes.data.title, 'Retryable Session');
    });
  });

  describe('5. OpenRouter BYOK Model Resolution', () => {
    it('resolves authenticated student OpenRouter BYOK credentials via createChatModel', async () => {
      const model = await createChatModel(studentId);

      assert.strictEqual(model.provider, 'openrouter');
      assert.strictEqual(model.modelName, 'meta-llama/llama-3.3-70b-instruct');
      assert.strictEqual(model.apiKey, 'sk-or-v1-test-openrouter-key-ada-987654321');
    });
  });

  describe('6. Structured Output Schema Normalization', () => {
    it('normalizes common LLM output variants for smart notes (executiveSummary, concepts)', () => {
      const raw = {
        title: 'Test',
        executiveSummary: 'This is the executive summary.',
        concepts: [{ name: 'Concept 1', details: 'Details 1' }],
      };

      const validated = validateSmartNotes(raw);
      assert.strictEqual(validated.summary, 'This is the executive summary.');
      assert.strictEqual(validated.keyConcepts.length, 1);
    });

    it('normalizes common LLM output variants for flashcards (cards, question/answer)', () => {
      const raw = {
        cards: [
          { question: 'What is X?', answer: 'Y is the answer.' },
        ],
      };

      const validated = validateFlashcards(raw);
      assert.strictEqual(validated.flashcards[0].front, 'What is X?');
      assert.strictEqual(validated.flashcards[0].back, 'Y is the answer.');
    });

    it('normalizes common LLM output variants for MCQs (mcqs, choices, correctAnswer)', () => {
      const raw = {
        mcqs: [
          {
            prompt: 'Which is correct?',
            choices: ['A', 'B', 'C', 'D'],
            correctAnswer: 1,
            explanation: 'B is right',
          },
        ],
      };

      const validated = validateMcqQuestions(raw);
      assert.strictEqual(validated.questions[0].question, 'Which is correct?');
      assert.strictEqual(validated.questions[0].options.length, 4);
      assert.strictEqual(validated.questions[0].correctOptionIndex, 1);
    });

    it('normalizes common LLM output variants for viva (rubric, sampleAnswer)', () => {
      const raw = {
        viva: [
          {
            question: 'Explain Z in depth?',
            sampleAnswer: 'Comprehensive student response.',
            rubric: ['Criterion 1', 'Criterion 2'],
          },
        ],
      };

      const validated = validateVivaQuestions(raw);
      assert.strictEqual(validated.vivaQuestions[0].question, 'Explain Z in depth?');
      assert.strictEqual(validated.vivaQuestions[0].modelAnswer, 'Comprehensive student response.');
      assert.strictEqual(validated.vivaQuestions[0].scoringCriteria.length, 2);
    });
  });
});

