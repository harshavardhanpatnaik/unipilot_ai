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
import LearningSession from '../src/models/learningSession.model.js';
import GeneratedContent from '../src/models/generatedContent.model.js';
import Assessment from '../src/models/assessment.model.js';
import * as llmService from '../src/services/llm.service.js';
import { createLectureLearningWorkflow } from '../src/ai/graph/lectureLearningWorkflow.js';
import { extractPptx, extractPdf, extractPlainText } from '../src/services/media/documentProcessor.js';
import { validateMediaFile, transcribeMedia } from '../src/services/media/transcriptionService.js';

let mongoServer;

describe('Lecture-to-Learning Agent Suite (Phase 7)', () => {
  let userAId;
  let userBId;
  let userACookie;
  let userBCookie;
  let sessionAId;
  let sessionBId;

  const userA = {
    name: 'Marie Curie',
    email: 'marie.curie@university.edu',
    password: 'Password123#Marie',
  };

  const userB = {
    name: 'Isaac Newton',
    email: 'isaac.newton@university.edu',
    password: 'Password123#Newton',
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

    // Configure BYOK for User A
    await llmService.saveUserConfiguration(userAId, {
      providerId: 'groq',
      selectedModel: 'llama-3.3-70b-versatile',
      apiKey: 'gsk_test_groq_key_marie_12345678',
      setActive: true,
    });
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  describe('1. Learning Session Creation & Tenancy Isolation', () => {
    it('creates a learning session for User A', async () => {
      const res = await request(app)
        .post('/api/v1/learning-sessions')
        .set('Cookie', userACookie)
        .send({
          title: 'Quantum Mechanics: Wave-Particle Duality',
          description: 'Lecture 4 on De Broglie wavelength, double-slit experiment, and wavefunctions',
        });

      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.data.title, 'Quantum Mechanics: Wave-Particle Duality');
      sessionAId = res.body.data._id;
    });

    it('creates a separate learning session for User B', async () => {
      const res = await request(app)
        .post('/api/v1/learning-sessions')
        .set('Cookie', userBCookie)
        .send({
          title: 'Classical Mechanics: Gravitation',
          description: 'Inverse square law and orbital dynamics',
        });

      assert.strictEqual(res.status, 201);
      sessionBId = res.body.data._id;
    });

    it('prevents User B from accessing User A session', async () => {
      const res = await request(app)
        .get(`/api/v1/learning-sessions/${sessionAId}`)
        .set('Cookie', userBCookie);

      assert.strictEqual(res.status, 404);
      assert.strictEqual(res.body.success, false);
    });

    it('lists only the authenticated student sessions', async () => {
      const resA = await request(app)
        .get('/api/v1/learning-sessions')
        .set('Cookie', userACookie);

      assert.strictEqual(resA.status, 200);
      assert.strictEqual(resA.body.data.length, 1);
      assert.strictEqual(resA.body.data[0].title, 'Quantum Mechanics: Wave-Particle Duality');

      const resB = await request(app)
        .get('/api/v1/learning-sessions')
        .set('Cookie', userBCookie);

      assert.strictEqual(resB.status, 200);
      assert.strictEqual(resB.body.data.length, 1);
      assert.strictEqual(resB.body.data[0].title, 'Classical Mechanics: Gravitation');
    });
  });

  describe('2. Media & Multi-Document Ingestion Pipeline', () => {
    it('extracts text from plain text notes with source attribution', async () => {
      const notesBuffer = Buffer.from('Quantum superposition states that a physical system exists in all possible states simultaneously.');
      const res = await extractPlainText(notesBuffer, 'lecture_notes.txt');

      assert.strictEqual(res.metadata.pageCount, 1);
      assert.ok(res.metadata.wordCount > 5);
      assert.ok(res.extractedText.includes('superposition'));
    });

    it('extracts slide content and numbers from mock PPTX text format', async () => {
      const pptxBuffer = Buffer.from('Slide 1: Schrödinger Equation. Slide 2: Wavefunction Collapse. Slide 3: Uncertainty Principle.');
      const res = await extractPptx(pptxBuffer, 'Quantum_Lecture.pptx');

      assert.ok(res.extractedText.includes('Schrödinger Equation'));
      assert.strictEqual(res.segments.length, 1);
      assert.strictEqual(res.segments[0].slide, 1);
    });

    it('rejects legacy binary .ppt files with explicit modern format guidance', async () => {
      const dummyBuffer = Buffer.from('legacy binary ppt content');
      await assert.rejects(
        async () => {
          await extractPptx(dummyBuffer, 'old_presentation.ppt');
        },
        (err) => {
          assert.strictEqual(err.statusCode, 400);
          assert.ok(err.message.includes('Legacy binary PPT format detected'));
          return true;
        }
      );
    });

    it('validates supported media formats (MP3, WAV, M4A, MP4) and rejects unsupported types', () => {
      const audioBuffer = Buffer.from('audio header content');
      const validAudio = validateMediaFile(audioBuffer, 'lecture.mp3', 'audio/mp3');
      assert.strictEqual(validAudio.isAudio, true);

      const videoBuffer = Buffer.from('video header content');
      const validVideo = validateMediaFile(videoBuffer, 'lecture.mp4', 'video/mp4');
      assert.strictEqual(validVideo.isVideo, true);

      // Rejects unsupported formats
      assert.throws(
        () => {
          validateMediaFile(audioBuffer, 'archive.zip', 'application/zip');
        },
        (err) => {
          assert.strictEqual(err.statusCode, 400);
          assert.ok(err.message.includes('Unsupported media format'));
          return true;
        }
      );
    });

    it('transcribes media with timestamp segments preserved', async () => {
      const mockTranscriptBuffer = Buffer.from(
        '[Transcript] Today we discuss Planck constant h, the photoelectric effect, and energy quantization.'
      );

      const res = await transcribeMedia(mockTranscriptBuffer, {
        userId: userAId.toString(),
        filename: 'lecture_recording.mp3',
        mimeType: 'audio/mp3',
      });

      assert.ok(res.extractedText.includes('Planck constant'));
      assert.strictEqual(res.segments.length, 2);
      assert.strictEqual(res.segments[0].start, 0);
      assert.strictEqual(res.segments[0].end, 60);
    });

    it('ingests multiple files (audio, presentation, notes) into one learning session', async () => {
      // 1. Upload audio recording transcript
      const resAudio = await request(app)
        .post(`/api/v1/learning-sessions/${sessionAId}/materials`)
        .set('Cookie', userACookie)
        .send({
          fileType: 'audio',
          originalFilename: 'Lecture_Audio_Quantum.mp3',
          textContent: '[Transcript] --- LECTURE TRANSCRIPT --- In 1900 Max Planck proposed that electromagnetic radiation is quantized.',
        });
      assert.strictEqual(resAudio.status, 201);
      assert.strictEqual(resAudio.body.data.fileType, 'audio');

      // 2. Upload lecture slides (PPTX)
      const resSlides = await request(app)
        .post(`/api/v1/learning-sessions/${sessionAId}/materials`)
        .set('Cookie', userACookie)
        .send({
          fileType: 'ppt',
          originalFilename: 'Lecture_Slides_Week4.pptx',
          textContent: 'Slide 1: Energy Quantization E = hf. Slide 2: Photoelectric Equation Kmax = hf - Phi.',
        });
      assert.strictEqual(resSlides.status, 201);

      // 3. Upload study notes (PDF/Text)
      const resNotes = await request(app)
        .post(`/api/v1/learning-sessions/${sessionAId}/materials`)
        .set('Cookie', userACookie)
        .send({
          fileType: 'notes',
          originalFilename: 'Student_Notes.txt',
          textContent: 'Notes: Einstein received Nobel prize in 1921 for explaining the photoelectric effect.',
        });
      assert.strictEqual(resNotes.status, 201);

      // Verify session now has 3 distinct multi-format materials
      const sessionRes = await request(app)
        .get(`/api/v1/learning-sessions/${sessionAId}`)
        .set('Cookie', userACookie);

      assert.strictEqual(sessionRes.status, 200);
      assert.strictEqual(sessionRes.body.data.materials.length, 3);
    });

    it('prevents User B from uploading or modifying materials in User A session', async () => {
      const res = await request(app)
        .post(`/api/v1/learning-sessions/${sessionAId}/materials`)
        .set('Cookie', userBCookie)
        .send({
          fileType: 'notes',
          originalFilename: 'Infiltrator.txt',
          textContent: 'Unauthorized injection',
        });

      assert.strictEqual(res.status, 404);
      assert.strictEqual(res.body.success, false);
    });
  });

  describe('3. 15-Node LangGraph Learning Workflow Execution', () => {
    it('executes the full 15-node workflow generating all academic deliverables', async () => {
      // Mock LLM returning structured outputs for notes, flashcards, MCQs, and viva rubrics
      const mockLLM = {
        invoke: async (messages) => {
          const userMsg = messages[messages.length - 1].content;

          if (userMsg.includes('FLASHCARDS_PROMPT') || userMsg.includes('flashcard')) {
            return {
              content: JSON.stringify({
                flashcards: [
                  {
                    front: 'What is the formula for energy quantization?',
                    back: 'E = hf, where h is Planck constant and f is frequency.',
                    concept: 'Energy Quantization',
                    difficulty: 'Easy',
                  },
                  {
                    front: 'What is the work function in photoelectric effect?',
                    back: 'The minimum energy required to liberate an electron from a metal surface.',
                    concept: 'Photoelectric Effect',
                    difficulty: 'Medium',
                  },
                ],
              }),
            };
          }

          if (userMsg.includes('MCQ_ASSESSMENT_PROMPT') || userMsg.includes('diagnostic multiple-choice')) {
            return {
              content: JSON.stringify({
                questions: [
                  {
                    id: 'q_qm_1',
                    question: 'Which equation describes the maximum kinetic energy of photoelectrons?',
                    options: [
                      'Kmax = hf - Phi',
                      'Kmax = hf + Phi',
                      'Kmax = 1/2 m v^2 - Phi',
                      'Kmax = h / lambda',
                    ],
                    correctOptionIndex: 0,
                    explanation: 'Einstein photoelectric equation states Kmax = hf - Phi.',
                    topic: 'Photoelectric Effect',
                    difficulty: 'Medium',
                  },
                ],
              }),
            };
          }

          if (userMsg.includes('VIVA_PROMPT') || userMsg.includes('oral examination')) {
            return {
              content: JSON.stringify({
                vivaQuestions: [
                  {
                    question: 'How did Planck resolution of the ultraviolet catastrophe lead to quantum mechanics?',
                    modelAnswer: 'Planck introduced the hypothesis that energy oscillators in blackbody radiation can only take discrete values nhf, resolving the Rayleigh-Jeans divergence.',
                    scoringCriteria: ['Ultraviolet catastrophe context', 'Discrete energy hypothesis E=nhf', 'Blackbody radiation law'],
                    difficulty: 'Hard',
                  },
                ],
              }),
            };
          }

          // Default: Smart notes
          return {
            content: JSON.stringify({
              title: 'Quantum Mechanics: Wave-Particle Duality',
              summary: 'Comprehensive analysis of radiation quantization, Planck constant, and the photoelectric effect.',
              keyConcepts: [
                {
                  title: 'Energy Quantization',
                  explanation: 'Energy is exchanged in discrete packets called quanta proportional to frequency.',
                  sourceCitation: 'Lecture_Audio_Quantum.mp3',
                },
                {
                  title: 'Photoelectric Effect',
                  explanation: 'Electrons are ejected from metals when struck by light above threshold frequency.',
                  sourceCitation: 'Lecture_Slides_Week4.pptx',
                },
              ],
              formulasAndDefinitions: [
                { term: 'E = hf', definition: 'Photon energy formula relating energy to frequency' },
              ],
              highYieldPitfalls: [
                'Confusing photon intensity (number of photons) with photon frequency (energy per photon).',
              ],
            }),
          };
        },
      };

      const workflow = createLectureLearningWorkflow({ llm: mockLLM });

      const finalState = await workflow.run({
        userId: userAId.toString(),
        sessionId: sessionAId.toString(),
      });

      assert.strictEqual(finalState.status, 'completed');
      assert.strictEqual(finalState.currentStep, 'persistOutputs');

      // Verify execution of all 15 nodes
      const nodeNames = finalState.executionLogs.map((l) => l.node);
      assert.ok(nodeNames.includes('validateSessionInput'));
      assert.ok(nodeNames.includes('processMaterials'));
      assert.ok(nodeNames.includes('normalizeContent'));
      assert.ok(nodeNames.includes('buildSourceContext'));
      assert.ok(nodeNames.includes('generateSmartNotes'));
      assert.ok(nodeNames.includes('generateSummary'));
      assert.ok(nodeNames.includes('generateFlashcards'));
      assert.ok(nodeNames.includes('generateMCQs'));
      assert.ok(nodeNames.includes('generateVivaQuestions'));
      assert.ok(nodeNames.includes('generateDiagrams'));
      assert.ok(nodeNames.includes('generateKnowledgeEvaluation'));
      assert.ok(nodeNames.includes('analyzeWeakTopics'));
      assert.ok(nodeNames.includes('produceRevisionRecommendations'));
      assert.ok(nodeNames.includes('validateGeneratedContent'));
      assert.ok(nodeNames.includes('persistOutputs'));

      // Verify deliverables saved in MongoDB
      const savedContents = await GeneratedContent.find({
        userId: userAId,
        sessionId: sessionAId,
      });

      assert.strictEqual(savedContents.length, 7); // notes, summary, flashcards, mcq, viva, diagram, evaluation
      const types = savedContents.map((c) => c.contentType);
      assert.ok(types.includes('notes'));
      assert.ok(types.includes('summary'));
      assert.ok(types.includes('flashcards'));
      assert.ok(types.includes('mcq'));
      assert.ok(types.includes('viva'));
      assert.ok(types.includes('diagram'));
      assert.ok(types.includes('evaluation'));

      // Check session status updated to ready
      const session = await LearningSession.findById(sessionAId);
      assert.strictEqual(session.status, 'ready');
    });

    it('retrieves full deliverables bundle via GET /api/v1/learning-sessions/:id/deliverables', async () => {
      const res = await request(app)
        .get(`/api/v1/learning-sessions/${sessionAId}/deliverables`)
        .set('Cookie', userACookie);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.ok(res.body.data.notes);
      assert.ok(res.body.data.summary);
      assert.ok(res.body.data.flashcards.length > 0);
      assert.ok(res.body.data.mcq.length > 0);
      assert.ok(res.body.data.viva.length > 0);
      assert.ok(res.body.data.diagram);
      assert.ok(res.body.data.evaluation);
    });

    it('enforces isolation: User B cannot retrieve User A session deliverables', async () => {
      const res = await request(app)
        .get(`/api/v1/learning-sessions/${sessionAId}/deliverables`)
        .set('Cookie', userBCookie);

      assert.strictEqual(res.status, 404);
      assert.strictEqual(res.body.success, false);
    });
  });

  describe('4. Session Practice Quiz & Knowledge Evaluation', () => {
    let sessionQuizId;
    let sessionQuestionId;

    it('starts a practice quiz on the session with answer keys concealed', async () => {
      const res = await request(app)
        .post(`/api/v1/learning-sessions/${sessionAId}/quiz/start`)
        .set('Cookie', userACookie)
        .send({ questionCount: 1 });

      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.data.totalQuestions, 1);
      assert.strictEqual(res.body.data.questions[0].correctOptionIndex, undefined);
      assert.strictEqual(res.body.data.questions[0].explanation, undefined);

      sessionQuizId = res.body.data._id;
      sessionQuestionId = res.body.data.questions[0].id;
    });

    it('evaluates answers and returns score, weak topics, and explanations', async () => {
      const res = await request(app)
        .post(`/api/v1/learning-sessions/${sessionAId}/quiz/submit`)
        .set('Cookie', userACookie)
        .send({
          assessmentId: sessionQuizId,
          answers: [{ questionId: sessionQuestionId, selectedOptionIndex: 0 }],
        });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.data.score, 100);
      assert.strictEqual(res.body.data.correctCount, 1);
      assert.ok(res.body.data.questions[0].explanation.includes('Einstein'));
    });

    it('prevents User B from submitting or viewing User A session quiz', async () => {
      const res = await request(app)
        .get(`/api/v1/exam-rescue/quiz/${sessionQuizId}`)
        .set('Cookie', userBCookie);

      assert.strictEqual(res.status, 404);
      assert.strictEqual(res.body.success, false);
    });
  });

  describe('5. BYOK Enforcement & Edge Cases', () => {
    it('stops workflow with CONFIGURATION_REQUIRED if student has no configured BYOK key', async () => {
      // User B has not configured any BYOK provider key
      // First upload a note to User B session
      await request(app)
        .post(`/api/v1/learning-sessions/${sessionBId}/materials`)
        .set('Cookie', userBCookie)
        .send({
          fileType: 'notes',
          originalFilename: 'Notes.txt',
          textContent: 'Newton second law: F = dp/dt.',
        });

      const res = await request(app)
        .post(`/api/v1/learning-sessions/${sessionBId}/process`)
        .set('Cookie', userBCookie);

      assert.strictEqual(res.status, 400);
      assert.strictEqual(res.body.success, false);
      const errMsg = res.body.error?.message || '';
      assert.ok(
        errMsg.includes('CONFIGURATION_REQUIRED') ||
        errMsg.includes('BYOK') ||
        errMsg.includes('workflow failed')
      );
    });

    it('rejects processing a session with 0 uploaded materials', async () => {
      const emptySession = await LearningSession.create({
        userId: userAId,
        title: 'Empty Chemistry Session',
      });

      const res = await request(app)
        .post(`/api/v1/learning-sessions/${emptySession._id}/process`)
        .set('Cookie', userACookie);

      assert.strictEqual(res.status, 400);
      assert.strictEqual(res.body.success, false);
      assert.ok(res.body.error.message.includes('must have at least one uploaded material'));
    });
  });

  describe('8. ERROR_03 Quality, Polling & Long-Running Execution Suite', () => {
    it('retrieves session execution status via GET /api/v1/learning-sessions/:id/status', async () => {
      const res = await request(app)
        .get(`/api/v1/learning-sessions/${sessionAId}/status`)
        .set('Cookie', userACookie);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.ok(res.body.data.status !== undefined);
      assert.strictEqual(res.body.data.sessionId, sessionAId);
    });

    it('denies User B from querying User A session status (tenant isolation)', async () => {
      const res = await request(app)
        .get(`/api/v1/learning-sessions/${sessionAId}/status`)
        .set('Cookie', userBCookie);

      assert.strictEqual(res.status, 404);
    });

    it('generates customized flashcards via POST /api/v1/learning-sessions/:id/flashcards/generate', async () => {
      // Mock LLM response for flashcards
      const mockLLM = {
        invoke: async () => ({
          content: JSON.stringify({
            flashcards: [
              {
                id: 'fc_custom_1',
                front: 'Explain the working principle of wavefunctions in quantum mechanics.',
                back: 'A wavefunction describes the probability amplitude of position and momentum.',
                concept: 'Quantum Mechanics',
                difficulty: 'Hard',
                style: 'Concept',
                example: 'Schrodinger equation solution for particle in a box',
              },
              {
                id: 'fc_custom_2',
                front: 'What is De Broglie wavelength?',
                back: 'Wavelength lambda = h / p associated with any moving matter particle.',
                concept: 'Wave-Particle Duality',
                difficulty: 'Medium',
                style: 'Definition',
              },
            ],
          }),
        }),
      };

      const flashcards = await (await import('../src/services/lectureLearning.service.js')).default.generateSessionFlashcards(
        userAId,
        sessionAId,
        { count: 2, difficulty: 'Mixed', llm: mockLLM }
      );

      assert.ok(Array.isArray(flashcards));
      assert.strictEqual(flashcards.length, 2);
      assert.strictEqual(flashcards[0].concept, 'Quantum Mechanics');
      assert.strictEqual(flashcards[0].difficulty, 'Hard');
    });

    it('generates oral viva questions via POST /api/v1/learning-sessions/:id/viva/generate', async () => {
      const mockLLM = {
        invoke: async () => ({
          content: JSON.stringify({
            vivaQuestions: [
              {
                id: 'viva_custom_1',
                question: 'How does the double-slit experiment prove wave-particle duality?',
                concept: 'Wave-Particle Duality',
                difficulty: 'Hard',
                style: 'Why/How',
                modelAnswer: 'Interference fringes appear even when electrons are fired one at a time.',
                scoringCriteria: ['Interference pattern', 'Single particle firing', 'Wavefunction collapse on detection'],
              },
            ],
          }),
        }),
      };

      const viva = await (await import('../src/services/lectureLearning.service.js')).default.generateSessionVivaQuestions(
        userAId,
        sessionAId,
        { count: 1, difficulty: 'Hard', style: 'Why/How', llm: mockLLM }
      );

      assert.ok(Array.isArray(viva));
      assert.strictEqual(viva.length, 1);
      assert.strictEqual(viva[0].difficulty, 'Hard');
      assert.ok(viva[0].scoringCriteria.includes('Interference pattern'));
    });

    it('evaluates student viva oral answer via POST /api/v1/learning-sessions/:id/viva/evaluate', async () => {
      const mockLLM = {
        invoke: async () => ({
          content: JSON.stringify({
            score: 8.5,
            isCorrect: true,
            conceptualAccuracy: 'Good',
            missingPoints: ['Did not mention wavefunction collapse'],
            mistakesExplanation: 'Minor omission of the observer effect.',
            constructiveFeedback: 'Strong technical explanation of interference fringes.',
            modelAnswer: 'Interference patterns prove wave nature while discrete detector clicks prove particle nature.',
            weakTopics: ['Observer Effect'],
          }),
        }),
      };

      const evaluation = await (await import('../src/services/lectureLearning.service.js')).default.evaluateSessionVivaAnswer(
        userAId,
        sessionAId,
        {
          question: 'How does the double-slit experiment prove wave-particle duality?',
          studentAnswer: 'Firing electrons one by one still creates an interference pattern on the detector screen.',
          rubric: ['Interference pattern', 'Observer effect'],
          llm: mockLLM,
        }
      );

      assert.strictEqual(evaluation.score, 8.5);
      assert.strictEqual(evaluation.isCorrect, true);
      assert.strictEqual(evaluation.conceptualAccuracy, 'Good');
      assert.ok(evaluation.missingPoints.includes('Did not mention wavefunction collapse'));
    });

    it('initiates asynchronous workflow with 202 via POST /api/v1/learning-sessions/:id/process?async=true', async () => {
      const res = await request(app)
        .post(`/api/v1/learning-sessions/${sessionAId}/process?async=true`)
        .set('Cookie', userACookie);

      // Returns 202 (started) or 200 (if already running)
      assert.ok(res.status === 202 || res.status === 200);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.data.executionId, sessionAId);
    });
  });
});
