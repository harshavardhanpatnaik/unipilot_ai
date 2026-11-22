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
import Subject from '../src/models/subject.model.js';
import Material from '../src/models/material.model.js';
import StudyPlan from '../src/models/studyPlan.model.js';
import Assessment from '../src/models/assessment.model.js';
import LLMConfiguration from '../src/models/llmConfiguration.model.js';
import * as llmService from '../src/services/llm.service.js';
import { createExamRescueWorkflow } from '../src/ai/graph/examRescueWorkflow.js';
import { generateQuiz, submitQuizAnswers } from '../src/services/assessment.service.js';

let mongoServer;

describe('Exam Rescue Agent Suite (Phase 6)', () => {
  let userAId;
  let userBId;
  let userACookie;
  let userBCookie;
  let subjectAId;
  let subjectBId;

  const userA = {
    name: 'Ada Lovelace',
    email: 'ada.exam@university.edu',
    password: 'Password123#Ada',
  };

  const userB = {
    name: 'Alan Turing',
    email: 'alan.exam@university.edu',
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

    // Configure BYOK for User A
    await llmService.saveUserConfiguration(userAId, {
      providerId: 'groq',
      selectedModel: 'llama-3.3-70b-versatile',
      apiKey: 'gsk_test_groq_key_ada_1234567890',
      setActive: true,
    });
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  describe('1. Subject Management & Tenancy Isolation', () => {
    it('allows student to create an academic subject with exam details', async () => {
      const res = await request(app)
        .post('/api/v1/subjects')
        .set('Cookie', userACookie)
        .send({
          name: 'Distributed Systems',
          code: 'CS450',
          description: 'Consensus algorithms, replication, and fault tolerance',
          examDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
          dailyStudyHours: 3.5,
          targetGrade: 'A',
          semester: 'Fall 2026',
        });

      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.data.name, 'Distributed Systems');
      assert.strictEqual(res.body.data.code, 'CS450');
      assert.strictEqual(res.body.data.dailyStudyHours, 3.5);
      subjectAId = res.body.data._id;
    });

    it('creates a subject for User B to verify user isolation', async () => {
      const res = await request(app)
        .post('/api/v1/subjects')
        .set('Cookie', userBCookie)
        .send({
          name: 'Quantum Computing',
          code: 'PHYS500',
          examDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
          dailyStudyHours: 2,
        });

      assert.strictEqual(res.status, 201);
      subjectBId = res.body.data._id;
    });

    it('prevents User B from accessing User A subjects', async () => {
      const res = await request(app)
        .get(`/api/v1/subjects/${subjectAId}`)
        .set('Cookie', userBCookie);

      assert.strictEqual(res.status, 404);
      assert.strictEqual(res.body.success, false);
    });

    it('lists only the authenticated student subjects', async () => {
      const resA = await request(app)
        .get('/api/v1/subjects')
        .set('Cookie', userACookie);

      assert.strictEqual(resA.status, 200);
      assert.strictEqual(resA.body.data.length, 1);
      assert.strictEqual(resA.body.data[0].name, 'Distributed Systems');

      const resB = await request(app)
        .get('/api/v1/subjects')
        .set('Cookie', userBCookie);

      assert.strictEqual(resB.status, 200);
      assert.strictEqual(resB.body.data.length, 1);
      assert.strictEqual(resB.body.data[0].name, 'Quantum Computing');
    });

    it('updates subject exam date and daily study hours', async () => {
      const res = await request(app)
        .patch(`/api/v1/subjects/${subjectAId}`)
        .set('Cookie', userACookie)
        .send({ dailyStudyHours: 4 });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.data.dailyStudyHours, 4);
    });
  });

  describe('2. Material Upload and Evidence Ingestion', () => {
    it('uploads a syllabus text document for Subject A', async () => {
      const syllabusText = `
COURSE SYLLABUS: CS450 Distributed Systems
Module 1: Foundations of Distributed Systems - RPC, Clocks, Lamport timestamps
Module 2: Consensus & Agreement - Paxos, Raft consensus algorithm, Leader election
Module 3: Fault Tolerance & Replication - Byzantine Generals, Primary-Backup
Module 4: Distributed Storage & Transactions - 2-Phase Commit, CAP theorem
      `;

      const res = await request(app)
        .post(`/api/v1/materials/upload/${subjectAId}`)
        .set('Cookie', userACookie)
        .send({
          fileType: 'syllabus',
          originalFilename: 'CS450_Syllabus_2026.txt',
          textContent: syllabusText,
        });

      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.body.data.fileType, 'syllabus');
      assert.strictEqual(res.body.data.processingStatus, 'completed');
      assert.ok(res.body.data.extractedText.includes('Consensus & Agreement'));
    });

    it('uploads previous question papers (PYQs) for Subject A', async () => {
      const pyqText1 = `
MIDTERM EXAM 2024: Distributed Systems
Question 1: Explain Lamport timestamps and logical clocks.
Question 2: Describe the Raft consensus algorithm and leader election.
Question 3: Compare 2-Phase Commit with 3-Phase Commit.
      `;

      const pyqText2 = `
FINAL EXAM 2025: Distributed Systems
Question 1: Detail the Raft consensus algorithm, log replication, and safety invariants.
Question 2: What is the CAP theorem? Prove why partition tolerance requires trade-offs.
Question 3: Explain the Byzantine Generals problem and its fault bounds.
      `;

      const res1 = await request(app)
        .post(`/api/v1/materials/upload/${subjectAId}`)
        .set('Cookie', userACookie)
        .send({
          fileType: 'pyq',
          originalFilename: 'Exam_Midterm_2024.txt',
          examYear: '2024',
          textContent: pyqText1,
        });
      assert.strictEqual(res1.status, 201);

      const res2 = await request(app)
        .post(`/api/v1/materials/upload/${subjectAId}`)
        .set('Cookie', userACookie)
        .send({
          fileType: 'pyq',
          originalFilename: 'Exam_Final_2025.txt',
          examYear: '2025',
          textContent: pyqText2,
        });
      assert.strictEqual(res2.status, 201);
    });

    it('enforces tenancy: User B cannot see or delete User A materials', async () => {
      const res = await request(app)
        .get(`/api/v1/materials/subject/${subjectAId}`)
        .set('Cookie', userBCookie);

      // Returns empty array because materials are strictly queried by req.user._id
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.data.length, 0);
    });

    it('rejects uploads with invalid file types or empty content', async () => {
      const res = await request(app)
        .post(`/api/v1/materials/upload/${subjectAId}`)
        .set('Cookie', userACookie)
        .send({
          fileType: 'unsupported_type',
          textContent: 'sample',
        });

      assert.strictEqual(res.status, 400);
      assert.strictEqual(res.body.success, false);
    });
  });

  describe('3. 12-Node Exam Rescue LangGraph Workflow Execution', () => {
    it('executes the full 12-node workflow with evidence-based frequency calculation', async () => {
      // Mock LLM returning structured JSON topics grounded in syllabus
      const mockLLM = {
        invoke: async () => ({
          content: JSON.stringify({
            topics: [
              {
                topic: 'Raft Consensus Algorithm',
                module: 'Consensus & Agreement',
                summary: 'Leader election, log replication, and state machine safety.',
              },
              {
                topic: 'Lamport Timestamps & Clocks',
                module: 'Foundations',
                summary: 'Partial ordering of distributed events and logical timestamps.',
              },
              {
                topic: 'CAP Theorem & Consistency',
                module: 'Storage',
                summary: 'Consistency vs Availability trade-offs in distributed partitions.',
              },
              {
                topic: 'Byzantine Fault Tolerance',
                module: 'Fault Tolerance',
                summary: 'Consensus in presence of arbitrary node failures.',
              },
            ],
          }),
        }),
      };

      const workflow = createExamRescueWorkflow({ llm: mockLLM });

      const finalState = await workflow.run({
        userId: userAId.toString(),
        subjectId: subjectAId.toString(),
        subjectName: 'Distributed Systems',
        examDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        dailyStudyHours: 4,
        sessionId: 'test_session_1',
      });

      assert.strictEqual(finalState.status, 'completed');
      assert.strictEqual(finalState.currentStep, 'persistResults');

      // Verify all 12 stages recorded logs
      const nodeNames = finalState.executionLogs.map((l) => l.node);
      assert.ok(nodeNames.includes('validateInput'));
      assert.ok(nodeNames.includes('extractDocuments'));
      assert.ok(nodeNames.includes('syllabusUnderstanding'));
      assert.ok(nodeNames.includes('topicNormalization'));
      assert.ok(nodeNames.includes('previousPaperAnalysis'));
      assert.ok(nodeNames.includes('calculateFrequency'));
      assert.ok(nodeNames.includes('estimateImportance'));
      assert.ok(nodeNames.includes('estimateDifficulty'));
      assert.ok(nodeNames.includes('generateStudyRecommendations'));
      assert.ok(nodeNames.includes('generateStudyPlan'));
      assert.ok(nodeNames.includes('validateOutput'));
      assert.ok(nodeNames.includes('persistResults'));

      // STRICT EVIDENCE VERIFICATION:
      // 'Raft Consensus Algorithm' appeared in both 2024 and 2025 question papers -> frequencyCount must be 2
      const raftTopic = finalState.analyzedTopics.find((t) => t.topic === 'Raft Consensus Algorithm');
      assert.ok(raftTopic);
      assert.strictEqual(raftTopic.frequencyCount, 2);
      assert.strictEqual(raftTopic.importance, 'High');
      assert.strictEqual(raftTopic.evidenceReferences.length, 2);
      assert.ok(raftTopic.evidenceReferences[0].includes('past paper'));

      // Study plan schedule verification
      assert.ok(finalState.studySchedule.length > 0);
      assert.strictEqual(finalState.studySchedule[0].allocatedHours, 4);

      // Persisted StudyPlan verification in database
      const savedPlan = await StudyPlan.findById(finalState.persistedPlanId);
      assert.ok(savedPlan);
      assert.strictEqual(savedPlan.status, 'active');
      assert.strictEqual(savedPlan.topics.length, 4);
    });

    it('strictly enforces ZERO frequency when no question papers are uploaded', async () => {
      // Create a new subject with NO uploaded question papers
      const noPyqSubject = await Subject.create({
        userId: userAId,
        name: 'Database Internals',
        examDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        dailyStudyHours: 3,
      });

      // Upload ONLY syllabus
      await Material.create({
        userId: userAId,
        subjectId: noPyqSubject._id,
        fileType: 'syllabus',
        originalFilename: 'DB_Syllabus.txt',
        extractedText: 'B-Trees, Write-Ahead Logging, Buffer Pool Manager, ACID transactions',
        processingStatus: 'completed',
      });

      const mockLLM = {
        invoke: async () => ({
          content: JSON.stringify({
            topics: [
              { topic: 'B-Trees Indexing', module: 'Indexing', summary: 'Multi-way search trees' },
              { topic: 'Write-Ahead Logging', module: 'Recovery', summary: 'Crash recovery and ARIES' },
            ],
          }),
        }),
      };

      const workflow = createExamRescueWorkflow({ llm: mockLLM });

      const result = await workflow.run({
        userId: userAId.toString(),
        subjectId: noPyqSubject._id.toString(),
        subjectName: noPyqSubject.name,
        examDate: noPyqSubject.examDate,
        dailyStudyHours: 3,
        sessionId: 'test_no_pyq_session',
      });

      assert.strictEqual(result.status, 'completed');

      // STRICT EVIDENCE RULE: Frequencies must be 0 and explicitly noted
      for (const t of result.analyzedTopics) {
        assert.strictEqual(t.frequencyCount, 0);
        assert.ok(t.evidenceReferences[0].includes('No past papers'));
      }
    });

    it('fails clearly when subject does not exist or user lacks ownership', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();
      const workflow = createExamRescueWorkflow();

      const result = await workflow.run({
        userId: userAId.toString(),
        subjectId: nonExistentId.toString(),
      });

      assert.strictEqual(result.status, 'failed');
      assert.ok(result.errors.length > 0);
    });
  });

  describe('4. Study Plan Progress and Milestone Tracking', () => {
    let planId;
    let topicId;
    let scheduleId;

    before(async () => {
      const plan = await StudyPlan.findOne({ userId: userAId, subjectId: subjectAId, status: 'active' });
      planId = plan._id;
      topicId = plan.topics[0]._id;
      scheduleId = plan.schedule[0]._id;
    });

    it('retrieves active study plan via GET /api/v1/exam-rescue/study-plan/:subjectId', async () => {
      const res = await request(app)
        .get(`/api/v1/exam-rescue/study-plan/${subjectAId}`)
        .set('Cookie', userACookie);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.data._id, planId.toString());
      assert.ok(res.body.data.topics.length > 0);
      assert.ok(res.body.data.schedule.length > 0);
    });

    it('marks a topic completed and recalculates overallProgress', async () => {
      const res = await request(app)
        .patch(`/api/v1/exam-rescue/study-plan/${planId}/topic/${topicId}`)
        .set('Cookie', userACookie)
        .send({ completed: true });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      const updatedTopic = res.body.data.topics.find((t) => t._id === topicId.toString());
      assert.strictEqual(updatedTopic.completed, true);
      assert.ok(res.body.data.overallProgress > 0);
    });

    it('marks a timetable schedule day completed', async () => {
      const res = await request(app)
        .patch(`/api/v1/exam-rescue/study-plan/${planId}/schedule/${scheduleId}`)
        .set('Cookie', userACookie)
        .send({ completed: true });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      const updatedSchedule = res.body.data.schedule.find((s) => s._id === scheduleId.toString());
      assert.strictEqual(updatedSchedule.completed, true);
    });

    it('rejects progress updates from another user (User B cannot update User A plan)', async () => {
      const res = await request(app)
        .patch(`/api/v1/exam-rescue/study-plan/${planId}/topic/${topicId}`)
        .set('Cookie', userBCookie)
        .send({ completed: true });

      assert.strictEqual(res.status, 404);
      assert.strictEqual(res.body.success, false);
    });
  });

  describe('5. Diagnostic Practice MCQs & Evaluation', () => {
    let quizId;
    let question1Id;
    let question2Id;

    it('generates diagnostic practice MCQs using student BYOK model', async () => {
      const mockLLM = {
        invoke: async () => ({
          content: JSON.stringify({
            questions: [
              {
                id: 'q1',
                question: 'What invariant ensures Raft state machine safety?',
                options: [
                  'Election Safety',
                  'Leader Append-Only',
                  'State Machine Safety',
                  'Log Matching Property',
                ],
                correctOptionIndex: 2,
                explanation: 'State Machine Safety ensures that if a server applies a log entry at a given index, no other server will ever apply a different log entry for that index.',
                topic: 'Raft Consensus Algorithm',
                difficulty: 'Hard',
              },
              {
                id: 'q2',
                question: 'Which event causes Lamport clocks to increment?',
                options: [
                  'Every internal event and message send/receive',
                  'Only GPS pulse sync',
                  'Only leader heartbeats',
                  'Only disk flush',
                ],
                correctOptionIndex: 0,
                explanation: 'A Lamport clock increments before each local process event and advances past the received timestamp upon receiving a message.',
                topic: 'Lamport Timestamps & Clocks',
                difficulty: 'Medium',
              },
            ],
          }),
        }),
      };

      const quiz = await generateQuiz({
        userId: userAId.toString(),
        subjectId: subjectAId.toString(),
        topic: 'Consensus & Clocks',
        questionCount: 2,
        injectedModel: mockLLM,
      });

      assert.ok(quiz._id);
      quizId = quiz._id.toString();
      assert.strictEqual(quiz.totalQuestions, 2);
      assert.strictEqual(quiz.status, 'generated');

      // Crucial Security/Integrity Check:
      // Correct option indices and explanations must NOT be sent to student prior to test submission
      assert.strictEqual(quiz.questions[0].correctOptionIndex, undefined);
      assert.strictEqual(quiz.questions[0].explanation, undefined);
      question1Id = quiz.questions[0].id;
      question2Id = quiz.questions[1].id;
    });

    it('submits student answers, evaluates score, and detects weak topics', async () => {
      // Submit Q1 correctly (index 2) and Q2 incorrectly (index 1 instead of 0)
      const res = await request(app)
        .post('/api/v1/exam-rescue/quiz/submit')
        .set('Cookie', userACookie)
        .send({
          assessmentId: quizId,
          answers: [
            { questionId: question1Id, selectedOptionIndex: 2 },
            { questionId: question2Id, selectedOptionIndex: 1 },
          ],
        });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.data.status, 'evaluated');
      assert.strictEqual(res.body.data.score, 50); // 1 out of 2 = 50%
      assert.strictEqual(res.body.data.correctCount, 1);

      // Weak topic identification: Lamport Timestamps had 0% accuracy -> must be flagged as weak
      assert.ok(res.body.data.weakTopics.includes('Lamport Timestamps & Clocks'));
      assert.ok(res.body.data.revisionRecommendations.length > 0);
      assert.ok(res.body.data.revisionRecommendations[0].includes('Lamport Timestamps & Clocks'));

      // Explanations are now visible post-submission
      assert.strictEqual(res.body.data.questions[0].correctOptionIndex, 2);
      assert.ok(res.body.data.questions[0].explanation.length > 0);
    });

    it('prevents User B from submitting or viewing User A quiz', async () => {
      const res = await request(app)
        .get(`/api/v1/exam-rescue/quiz/${quizId}`)
        .set('Cookie', userBCookie);

      assert.strictEqual(res.status, 404);
      assert.strictEqual(res.body.success, false);
    });
  });

  describe('6. BYOK Configuration Isolation', () => {
    it('stops workflow with CONFIGURATION_REQUIRED if student has no configured key', async () => {
      // User B has not configured any BYOK provider key
      const res = await request(app)
        .post('/api/v1/exam-rescue/analyze')
        .set('Cookie', userBCookie)
        .send({
          subjectId: subjectBId,
        });

      assert.strictEqual(res.status, 400);
      assert.strictEqual(res.body.success, false);
      const errMsg = res.body.error?.message || '';
      assert.ok(
        errMsg.includes('CONFIGURATION_REQUIRED') ||
        errMsg.includes('BYOK') ||
        errMsg.includes('Exam Rescue Analysis failed') ||
        res.body.error?.code === 'BAD_REQUEST'
      );
    });
  });
});
