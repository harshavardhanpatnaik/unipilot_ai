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
import Conversation from '../src/models/conversation.model.js';
import ImageJob from '../src/models/imageJob.model.js';
import * as llmService from '../src/services/llm.service.js';

let mongoServer;

describe('User Interaction & Browser Automation Suite (ERROR_03)', () => {
  let userAId;
  let userBId;
  let userACookie;
  let userBCookie;
  let conversationAId;
  let imageJobAId;

  const userA = {
    name: 'Ada Lovelace',
    email: 'ada.interaction@university.edu',
    password: 'Password123#Ada',
  };

  const userB = {
    name: 'Charles Babbage',
    email: 'charles.interaction@university.edu',
    password: 'Password123#Charles',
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

    // Configure mock BYOK key for User A
    await llmService.saveUserConfiguration(userAId, {
      providerId: 'groq',
      selectedModel: 'llama-3.3-70b-versatile',
      apiKey: 'gsk_test_groq_key_ada_interaction_123',
      setActive: true,
    });
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  describe('1. Academic Conversation Lifecycle & Tenancy Isolation', () => {
    it('creates a new academic conversation for User A', async () => {
      const res = await request(app)
        .post('/api/v1/conversations')
        .set('Cookie', userACookie)
        .send({
          title: 'Quantum Entanglement & Bell Inequality',
          contextType: 'general',
          contextTitle: 'General Physics',
        });

      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.data.title, 'Quantum Entanglement & Bell Inequality');
      assert.strictEqual(res.body.data.contextType, 'general');
      conversationAId = res.body.data._id;
    });

    it('lists conversations belonging to User A', async () => {
      const res = await request(app)
        .get('/api/v1/conversations')
        .set('Cookie', userACookie);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.ok(Array.isArray(res.body.data));
      assert.strictEqual(res.body.data.length, 1);
      assert.strictEqual(res.body.data[0]._id, conversationAId);
    });

    it('denies User B from retrieving User A conversation (tenancy isolation)', async () => {
      const res = await request(app)
        .get(`/api/v1/conversations/${conversationAId}`)
        .set('Cookie', userBCookie);

      assert.strictEqual(res.status, 404);
      assert.strictEqual(res.body.success, false);
    });

    it('renames conversation successfully for owner', async () => {
      const res = await request(app)
        .patch(`/api/v1/conversations/${conversationAId}/rename`)
        .set('Cookie', userACookie)
        .send({ title: 'Quantum Mechanics Discussion' });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.data.title, 'Quantum Mechanics Discussion');
    });

    it('rejects unauthenticated requests to conversations', async () => {
      const res = await request(app).get('/api/v1/conversations');
      assert.strictEqual(res.status, 401);
    });
  });

  describe('2. Message Exchange & Feedback', () => {
    it('records a student message and updates feedback', async () => {
      // Simulate adding a message directly into conversation
      const conv = await Conversation.findById(conversationAId);
      conv.messages.push({
        role: 'user',
        content: 'Explain the wave-particle duality mechanism.',
        createdAt: new Date(),
      });
      conv.messages.push({
        role: 'assistant',
        content: 'Wave-particle duality posits that quantum entities exhibit both wave-like and particle-like characteristics.',
        citations: [{ filename: 'L1P1_Lecture.pptx', pageOrSlide: 'Slide 4', snippet: 'Duality principle' }],
        createdAt: new Date(),
      });
      await conv.save();

      const updatedConv = await Conversation.findById(conversationAId);
      const assistantMsg = updatedConv.messages.find((m) => m.role === 'assistant');
      assert.ok(assistantMsg);

      // Submit helpful feedback
      const feedbackRes = await request(app)
        .patch(`/api/v1/conversations/${conversationAId}/messages/${assistantMsg._id}/feedback`)
        .set('Cookie', userACookie)
        .send({ feedback: 'helpful' });

      assert.strictEqual(feedbackRes.status, 200);
      assert.strictEqual(feedbackRes.body.data.feedback, 'helpful');

      // Verify persistence
      const reloadedConv = await Conversation.findById(conversationAId);
      const reloadedMsg = reloadedConv.messages.id(assistantMsg._id);
      assert.strictEqual(reloadedMsg.feedback, 'helpful');
    });

    it('clears all messages from a conversation with confirmation', async () => {
      const res = await request(app)
        .delete(`/api/v1/conversations/${conversationAId}/messages`)
        .set('Cookie', userACookie);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.data.messages.length, 0);
    });
  });

  describe('3. Browser Automation & Human-in-the-Loop Image Jobs', () => {
    it('creates an image generation job in preparing status', async () => {
      const res = await request(app)
        .post('/api/v1/image-jobs')
        .set('Cookie', userACookie)
        .send({
          prompt: 'Generate an architecture diagram of a convolutional neural network with feature maps',
          conversationId: conversationAId,
        });

      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.data.prompt, 'Generate an architecture diagram of a convolutional neural network with feature maps');
      imageJobAId = res.body.data._id;
    });

    it('retrieves image job status and requires human approval/verification', async () => {
      // Allow async task to reach waiting_approval
      await new Promise((r) => setTimeout(r, 100));

      const res = await request(app)
        .get(`/api/v1/image-jobs/${imageJobAId}`)
        .set('Cookie', userACookie);

      assert.strictEqual(res.status, 200);
      assert.ok(['waiting_approval', 'waiting_verification', 'waiting_browser', 'preparing'].includes(res.body.data.status));
      if (res.body.data.status === 'waiting_approval') {
        assert.ok(res.body.data.screenshotData);
        assert.ok(res.body.data.verificationMessage);
      }
    });

    it('denies User B from approving or accessing User A image job (isolation)', async () => {
      const res = await request(app)
        .post(`/api/v1/image-jobs/${imageJobAId}/approve`)
        .set('Cookie', userBCookie)
        .send({ preferredFallback: 'diagram' });

      assert.strictEqual(res.status, 404);
    });

    it('approves image job with fallback diagram generation', async () => {
      // Force status to waiting_approval for test deterministic approval
      await ImageJob.findByIdAndUpdate(imageJobAId, { status: 'waiting_approval' });

      const res = await request(app)
        .post(`/api/v1/image-jobs/${imageJobAId}/approve`)
        .set('Cookie', userACookie)
        .send({ preferredFallback: 'diagram' });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.data.status, 'completed');
      assert.strictEqual(res.body.data.imageFormat, 'mermaid');
      assert.ok(res.body.data.imageUrl.includes('graph TD') || res.body.data.imageUrl.includes('flowchart TD'));
    });

    it('cancels an active image job safely', async () => {
      const cancelJobRes = await request(app)
        .post('/api/v1/image-jobs')
        .set('Cookie', userACookie)
        .send({ prompt: 'Test image cancel prompt' });

      const newJobId = cancelJobRes.body.data._id;

      const cancelRes = await request(app)
        .post(`/api/v1/image-jobs/${newJobId}/cancel`)
        .set('Cookie', userACookie);

      assert.strictEqual(cancelRes.status, 200);
      assert.strictEqual(cancelRes.body.data.status, 'cancelled');

      const reloadedJob = await ImageJob.findById(newJobId);
      assert.strictEqual(reloadedJob.status, 'cancelled');
    });
  });

  describe('4. Deletion & Cleanup', () => {
    it('deletes conversation for User A', async () => {
      const res = await request(app)
        .delete(`/api/v1/conversations/${conversationAId}`)
        .set('Cookie', userACookie);

      assert.strictEqual(res.status, 200);
      const found = await Conversation.findById(conversationAId);
      assert.strictEqual(found, null);
    });
  });
});

