import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { AIMessage } from '@langchain/core/messages';

if (!process.env.MONGOMS_SYSTEM_BINARY) {
  process.env.MONGOMS_SYSTEM_BINARY = 'C:\\Program Files\\MongoDB\\Server\\8.3\\bin\\mongod.exe';
}

import User from '../src/models/user.model.js';
import Conversation from '../src/models/conversation.model.js';
import ImageJob from '../src/models/imageJob.model.js';
import * as conversationService from '../src/services/conversation.service.js';

let mongoServer;

describe('Phase 2 Bug Fix - 5 Messages Verification Suite', () => {
  let userId;
  let convId;

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());

    const user = await User.create({
      name: 'Ada Lovelace',
      email: 'ada.lovelace@university.edu',
      passwordHash: 'dummy_hash_123',
    });
    userId = user._id;

    const conv = await conversationService.createConversation(userId, {
      title: 'Academic Assistant Evaluation',
    });
    convId = conv._id;
  });

  after(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  it('1. Tests "Hello": routes to NORMAL_CHAT and extracts clean text when model returns JSON', async () => {
    const mockModel = {
      invoke: async (messages) => {
        return new AIMessage({
          content: JSON.stringify({
            message: "Hello! I'm UniPilot AI, your university academic assistant. How can I help you today?",
            availableCommands: ['Ask question', 'Generate diagram'],
          }),
        });
      },
    };

    const res = await conversationService.sendMessage(userId, convId, 'Hello', {
      injectedModel: mockModel,
    });

    assert.strictEqual(res.intent, 'NORMAL_CHAT');
    assert.strictEqual(
      res.message.content,
      "Hello! I'm UniPilot AI, your university academic assistant. How can I help you today?"
    );
    assert.strictEqual(res.message.role, 'assistant');
    assert.deepStrictEqual(res.message.metadata?.availableCommands, ['Ask question', 'Generate diagram']);
    assert.strictEqual(res.imageJob, null);
  });

  it('2. Tests "What is Python?": routes to NORMAL_CHAT and extracts clean response when model returns structured definition', async () => {
    const mockModel = {
      invoke: async (messages) => {
        return new AIMessage({
          content: JSON.stringify({
            response:
              'Python is a high-level, general-purpose, interpreted programming language known for its readability and versatile standard library.',
            definitionSource: 'No specific source material provided in this turn.',
          }),
        });
      },
    };

    const res = await conversationService.sendMessage(userId, convId, 'What is Python?', {
      injectedModel: mockModel,
    });

    assert.strictEqual(res.intent, 'NORMAL_CHAT');
    assert.strictEqual(
      res.message.content,
      'Python is a high-level, general-purpose, interpreted programming language known for its readability and versatile standard library.'
    );
    assert.strictEqual(res.message.role, 'assistant');
    assert.strictEqual(res.message.metadata?.definitionSource, 'No specific source material provided in this turn.');
  });

  it('3. Tests "Explain variables in Python with examples.": routes to NORMAL_CHAT and preserves markdown code blocks', async () => {
    const codeResponse =
      'Variables in Python are dynamically typed references to objects.\n\n' +
      '```python\n' +
      '# Example of variables in Python\n' +
      'student_name = "Ada"\n' +
      'gpa = 3.95\n' +
      'courses = ["Data Structures", "Algorithms"]\n' +
      '```\n\n' +
      'You do not need to explicitly declare data types.';

    const mockModel = {
      invoke: async () => new AIMessage({ content: codeResponse }),
    };

    const res = await conversationService.sendMessage(
      userId,
      convId,
      'Explain variables in Python with examples.',
      { injectedModel: mockModel }
    );

    assert.strictEqual(res.intent, 'NORMAL_CHAT');
    assert.strictEqual(res.message.content, codeResponse);
    assert.strictEqual(res.message.role, 'assistant');
    assert.ok(res.message.content.includes('```python'));
  });

  it('4. Tests "Explain image generation in UniPilot AI.": correctly classified as NORMAL_CHAT, not IMAGE_GENERATION', async () => {
    const explanation =
      'Image generation in UniPilot AI works through a multi-tier pipeline:\n' +
      '1. Multi-tier intent detection distinguishes educational queries from visual generation.\n' +
      '2. The student BYOK LLM enhances concise prompts into rich visual descriptions.\n' +
      '3. Google Flow browser automation performs authentic visual generation.';

    const mockModel = {
      invoke: async (messages) => {
        const fullPrompt = messages.map((m) => m?.content || '').join(' ');
        if (fullPrompt.includes('intent classifier')) {
          return new AIMessage({
            content: JSON.stringify({
              intent: 'NORMAL_CHAT',
              confidence: 0.95,
              subject: 'image generation pipeline explanation',
              reason: 'Informational question about how image generation works.',
            }),
          });
        }
        return new AIMessage({ content: explanation });
      },
    };

    const res = await conversationService.sendMessage(
      userId,
      convId,
      'Explain image generation in UniPilot AI.',
      { injectedModel: mockModel }
    );

    assert.strictEqual(res.intent, 'NORMAL_CHAT');
    assert.strictEqual(res.message.content, explanation);
    assert.strictEqual(res.imageJob, null);
  });

  it('5. Tests "Generate an image of a futuristic city.": routes to IMAGE_GENERATION, enhances prompt, sets status preparing, no fake URLs', async () => {
    const mockModel = {
      invoke: async (messages) => {
        const fullPrompt = messages.map((m) => m?.content || '').join(' ');
        if (fullPrompt.includes('intent classifier')) {
          return new AIMessage({
            content: JSON.stringify({
              intent: 'IMAGE_GENERATION',
              confidence: 0.98,
              subject: 'futuristic city',
              reason: 'Direct image generation request.',
            }),
          });
        }
        // Prompt enhancement prompt
        return new AIMessage({
          content: JSON.stringify({
            originalPrompt: 'Generate an image of a futuristic city.',
            enhancedPrompt:
              'A sprawling cinematic metropolis of the 22nd century with crystalline skyscrapers, glowing cyan and amber energy conduits, aerial transit tubes, and dramatic sunset reflections.',
            style: 'cinematic_photorealism',
            aspectRatio: '16:9',
            lighting: 'golden hour dusk with bioluminescent cyan accents',
            composition: 'wide-angle aerial vista',
          }),
        });
      },
    };

    const res = await conversationService.sendMessage(
      userId,
      convId,
      'Generate an image of a futuristic city.',
      { injectedModel: mockModel }
    );

    assert.strictEqual(res.intent, 'IMAGE_GENERATION');
    assert.ok(res.imageJob);
    assert.strictEqual(res.imageJob.status, 'preparing');
    assert.strictEqual(res.imageJob.imageUrl, null); // Strictly no mock URL
    assert.strictEqual(res.imageJob.metadata.intent, 'IMAGE_GENERATION');
    assert.ok(res.message.content.includes('Enhanced Visual Prompt'));
    assert.ok(!res.message.content.includes('http://'));
    assert.ok(!res.message.content.includes('https://'));
  });

  it('Verifies full conversation history integrity in MongoDB', async () => {
    const savedConv = await Conversation.findById(convId);
    assert.strictEqual(savedConv.messages.length, 10); // 5 user queries + 5 assistant replies

    // Verify alternating user and assistant roles
    for (let i = 0; i < savedConv.messages.length; i++) {
      const expectedRole = i % 2 === 0 ? 'user' : 'assistant';
      assert.strictEqual(savedConv.messages[i].role, expectedRole);
      // Ensure no raw JSON was stored as assistant content
      if (expectedRole === 'assistant') {
        assert.ok(!savedConv.messages[i].content.startsWith('{"message":'));
        assert.ok(!savedConv.messages[i].content.startsWith('{"response":'));
      }
    }
  });
});
