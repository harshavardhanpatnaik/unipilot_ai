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
import conversationService from '../src/services/conversation.service.js';

let mongoServer;

describe('Phase 4 Conversational Image Agent & Preference Memory Suite', () => {
  let userCookie;
  let userId;
  let convId;
  let imageMessageId;
  let imageJobId;

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());

    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Maya Visuals',
      email: 'maya.phase4@university.edu',
      password: 'Password123#M',
    });
    assert.strictEqual(res.status, 201);
    userId = res.body.data.user.id;
    userCookie = res.headers['set-cookie'];
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it('1. GET & PUT /api/v1/images/instructions reads and updates persistent imageInstructions', async () => {
    const getRes1 = await request(app).get('/api/v1/images/instructions').set('Cookie', userCookie);
    assert.strictEqual(getRes1.status, 200);
    assert.strictEqual(getRes1.body.data.imageInstructions, '');

    const putRes = await request(app)
      .put('/api/v1/images/instructions')
      .set('Cookie', userCookie)
      .send({ imageInstructions: 'Clean academic vector style' });
    assert.strictEqual(putRes.status, 200);
    assert.strictEqual(putRes.body.data.imageInstructions, 'Clean academic vector style');
  });

  it('2. POST /api/v1/images/feedback learns negative feedback into persistent imageInstructions', async () => {
    const fbRes = await request(app)
      .post('/api/v1/images/feedback')
      .set('Cookie', userCookie)
      .send({
        satisfied: false,
        feedbackText: 'Always use clean minimal vector diagrams with dark labels',
        polishedPrompt: 'Diagram of Python functions',
      });

    assert.strictEqual(fbRes.status, 200);
    assert.ok(fbRes.body.data.imageInstructions.includes('dark labels'));

    const userDoc = await User.findById(userId);
    assert.ok(userDoc.imageInstructions.includes('dark labels'));
  });

  it('3. New conversation automatically applies saved imageInstructions to polishedPrompt & links ImageJob', async () => {
    const conv = await conversationService.createConversation(userId, {
      title: 'Python Functions',
    });
    convId = conv._id.toString();

    const result = await conversationService.sendMessage(
      userId,
      convId,
      'generate a visual diagram for Python functions'
    );

    assert.strictEqual(result.intent, 'IMAGE_GENERATION');
    assert.ok(result.imageJob?._id);
    assert.ok(result.message.metadata?.polishedPrompt);
    assert.ok(result.message.metadata.polishedPrompt.includes('dark labels'));
    assert.ok(result.message.metadata.appliedInstructions.includes('dark labels'));

    imageMessageId = result.message._id.toString();
    imageJobId = result.imageJob._id.toString();
  });

  it('4. POST /api/v1/images/feedback with satisfied: true persists feedbackState on conversation message', async () => {
    const fbRes = await request(app)
      .post('/api/v1/images/feedback')
      .set('Cookie', userCookie)
      .send({
        jobId: imageJobId,
        messageId: imageMessageId,
        conversationId: convId,
        satisfied: true,
        polishedPrompt: 'Python functions diagram',
      });

    assert.strictEqual(fbRes.status, 200);
    assert.strictEqual(fbRes.body.data.satisfied, true);

    const conv = await conversationService.getConversationById(userId, convId);
    const msg = conv.messages.id(imageMessageId);
    assert.strictEqual(msg.metadata.feedbackState, 'satisfied');
  });
});
