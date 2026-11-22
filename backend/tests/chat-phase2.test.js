import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { HumanMessage, SystemMessage, AIMessage } from '@langchain/core/messages';

if (!process.env.MONGOMS_SYSTEM_BINARY) {
  process.env.MONGOMS_SYSTEM_BINARY = 'C:\\Program Files\\MongoDB\\Server\\8.3\\bin\\mongod.exe';
}

import User from '../src/models/user.model.js';
import Conversation from '../src/models/conversation.model.js';
import ImageJob from '../src/models/imageJob.model.js';
import * as conversationService from '../src/services/conversation.service.js';
import { normalizeAssistantContent } from '../src/services/conversation.service.js';
import { detectImageIntent } from '../src/services/image/imageIntent.service.js';
import { enhanceImagePrompt } from '../src/services/image/promptEnhancer.service.js';
import { validateImageIntent, validateEnhancedPrompt } from '../src/ai/parsers/structuredParser.js';

let mongoServer;

describe('Phase 2 AI Chat & Intelligent Image Intent Routing Suite', () => {
  let userAId;
  let userBId;

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);

    // Create test users
    const userA = await User.create({
      name: 'Grace Hopper',
      email: 'grace.hopper@university.edu',
      passwordHash: 'dummy_hash_123',
    });
    userAId = userA._id;

    const userB = await User.create({
      name: 'Alan Turing',
      email: 'alan.turing@university.edu',
      passwordHash: 'dummy_hash_456',
    });
    userBId = userB._id;
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  describe('1. Conversation History Role Construction (Task 1)', () => {
    it('constructs history with SystemMessage, HumanMessage, and AIMessage', async () => {
      const conv = await conversationService.createConversation(userAId, {
        title: 'Quantum Physics History Test',
      });

      // Add pre-existing user and assistant messages
      conv.messages.push({
        role: 'user',
        content: 'What is quantum superposition?',
        createdAt: new Date(),
      });
      conv.messages.push({
        role: 'assistant',
        content: 'Superposition allows a quantum system to exist in multiple states simultaneously.',
        createdAt: new Date(),
      });
      await conv.save();

      // Spy model that captures the messages array passed to invoke
      let capturedMessages = [];
      const mockModel = {
        providerId: 'mock_provider',
        selectedModel: 'mock_model',
        invoke: async (msgs) => {
          capturedMessages = msgs;
          return 'Superposition leads directly to entanglement.';
        },
      };

      const result = await conversationService.sendMessage(
        userAId,
        conv._id,
        'How does that relate to entanglement?',
        { injectedModel: mockModel }
      );

      assert.ok(result.message);
      assert.strictEqual(result.intent, 'NORMAL_CHAT');
      assert.strictEqual(result.message.role, 'assistant');

      // Verify captured history messages structure
      assert.ok(capturedMessages.length >= 4);

      // First should be SystemMessage
      assert.ok(capturedMessages[0] instanceof SystemMessage);

      // Previous user message should be HumanMessage
      const prevUserMsg = capturedMessages.find((m) => m.content === 'What is quantum superposition?');
      assert.ok(prevUserMsg);
      assert.ok(prevUserMsg instanceof HumanMessage);

      // Previous assistant message MUST be AIMessage (not SystemMessage!)
      const prevAssistantMsg = capturedMessages.find(
        (m) => m.content === 'Superposition allows a quantum system to exist in multiple states simultaneously.'
      );
      assert.ok(prevAssistantMsg, 'Previous assistant message must exist in history');
      assert.ok(
        prevAssistantMsg instanceof AIMessage,
        `Expected AIMessage, received: ${prevAssistantMsg.constructor.name}`
      );

      // Final message should be current HumanMessage
      const currentMsg = capturedMessages[capturedMessages.length - 1];
      assert.ok(currentMsg instanceof HumanMessage);
      assert.strictEqual(currentMsg.content, 'How does that relate to entanglement?');
    });
  });

  describe('2. Intelligent Image Intent Detection (Task 2)', () => {
    it('classifies ordinary academic questions as NORMAL_CHAT via fast-path without LLM calls', async () => {
      const questions = [
        'Explain machine learning.',
        'What is an operating system?',
        'Write a Java program for sorting an array.',
        'Explain this mathematical formula: E = mc^2',
      ];

      for (const q of questions) {
        const res = await detectImageIntent(q);
        assert.strictEqual(res.intent, 'NORMAL_CHAT', `Expected NORMAL_CHAT for "${q}"`);
        assert.strictEqual(res.confidence, 1.0);
        assert.ok(res.reason.includes('Fast-path'));
      }
    });

    it('classifies educational questions ABOUT images as NORMAL_CHAT', async () => {
      const imageQuestions = [
        'Explain how image generation works.',
        'What is an image histogram in computer vision?',
        'How do convolutional neural networks process images?',
      ];

      for (const q of imageQuestions) {
        // Mock model that correctly classifies question about images
        const mockModel = {
          invoke: async () =>
            JSON.stringify({
              intent: 'NORMAL_CHAT',
              confidence: 0.95,
              subject: q,
              reason: 'Educational question inquiring about image concepts, not asking to generate.',
            }),
        };

        const res = await detectImageIntent(q, [], userAId, { injectedModel: mockModel });
        assert.strictEqual(res.intent, 'NORMAL_CHAT', `Expected NORMAL_CHAT for "${q}"`);
      }
    });

    it('classifies visual generation requests as IMAGE_GENERATION', async () => {
      const generationRequests = [
        'Generate an image of a futuristic city.',
        'Create a picture of a robot.',
        'I want a cinematic wallpaper of an alien planet.',
        'Visualize the water cycle.',
        'Draw a diagram of the solar system.',
      ];

      for (const req of generationRequests) {
        const mockModel = {
          invoke: async () =>
            JSON.stringify({
              intent: 'IMAGE_GENERATION',
              confidence: 0.98,
              subject: req,
              reason: 'Explicit request to produce a visual output.',
            }),
        };

        const res = await detectImageIntent(req, [], userAId, { injectedModel: mockModel });
        assert.strictEqual(res.intent, 'IMAGE_GENERATION', `Expected IMAGE_GENERATION for "${req}"`);
        assert.ok(res.confidence > 0.8);
      }
    });

    it('classifies image modification and follow-up requests as IMAGE_EDITING_OR_FOLLOW_UP', async () => {
      const editRequests = [
        'Make the previous image brighter.',
        'Change its background to a sunset.',
        'Generate another variation with more contrast.',
      ];

      for (const req of editRequests) {
        const mockModel = {
          invoke: async () =>
            JSON.stringify({
              intent: 'IMAGE_EDITING_OR_FOLLOW_UP',
              confidence: 0.92,
              subject: req,
              reason: 'Request to alter or produce a variant of a previous visual.',
            }),
        };

        const res = await detectImageIntent(req, [], userAId, { injectedModel: mockModel });
        assert.strictEqual(res.intent, 'IMAGE_EDITING_OR_FOLLOW_UP', `Expected IMAGE_EDITING_OR_FOLLOW_UP for "${req}"`);
      }
    });

    it('falls back conservatively to NORMAL_CHAT if intent model fails or outputs invalid JSON', async () => {
      const failingModel = {
        invoke: async () => 'Malformed non-JSON output from LLM',
      };

      const res = await detectImageIntent('Describe a visual concept', [], userAId, {
        injectedModel: failingModel,
      });

      assert.strictEqual(res.intent, 'NORMAL_CHAT');
      assert.ok(res.confidence > 0);
    });
  });

  describe('3. Image Prompt Enhancement Service (Task 3)', () => {
    it('enhances raw user prompt into rich, descriptive visual prompt using BYOK model', async () => {
      const rawPrompt = 'Generate a futuristic city.';

      const mockModel = {
        providerId: 'groq',
        selectedModel: 'llama-3.3-70b-versatile',
        invoke: async () =>
          JSON.stringify({
            originalPrompt: rawPrompt,
            enhancedPrompt:
              'A highly detailed cinematic futuristic metropolis with soaring crystalline architectural spires, illuminated cyan and amber energy grids, atmospheric volumetric haze, advanced skyward transit conduits, realistic environmental illumination, wide-angle perspective and intricate surface textures.',
            style: 'cinematic',
            aspectRatio: '16:9',
          }),
      };

      const enhanced = await enhanceImagePrompt(rawPrompt, '', userAId, { injectedModel: mockModel });

      assert.strictEqual(enhanced.originalPrompt, rawPrompt);
      assert.ok(enhanced.enhancedPrompt.includes('cinematic futuristic metropolis'));
      assert.strictEqual(enhanced.provider, 'groq');
      assert.strictEqual(enhanced.model, 'llama-3.3-70b-versatile');
      assert.strictEqual(enhanced.style, 'cinematic');
      assert.strictEqual(enhanced.aspectRatio, '16:9');
    });

    it('provides rule-based fallback when LLM is unavailable without crashing', async () => {
      const rawPrompt = 'Draw a diagram of the solar system.';

      const failingModel = {
        invoke: async () => {
          throw new Error('LLM rate limit reached');
        },
      };

      const enhanced = await enhanceImagePrompt(rawPrompt, '', userAId, { injectedModel: failingModel });

      assert.strictEqual(enhanced.originalPrompt, rawPrompt);
      assert.ok(enhanced.enhancedPrompt.length > rawPrompt.length);
      assert.strictEqual(enhanced.provider, 'rule_based_fallback');
      assert.strictEqual(enhanced.style, 'technical_illustration');
    });
  });

  describe('4. Integrated Chat & Intent Routing (Task 4)', () => {
    it('handles IMAGE_GENERATION: creates ImageJob in preparing status without mock URLs', async () => {
      const conv = await conversationService.createConversation(userAId, {
        title: 'Image Request Test',
      });

      const mockIntentModel = {
        providerId: 'mock_groq',
        selectedModel: 'llama-3.3-70b-versatile',
        invoke: async (msgs) => {
          const text = msgs[msgs.length - 1].content;
          if (text.includes('JSON-only intent classifier') || text.includes('intent classifier')) {
            return JSON.stringify({
              intent: 'IMAGE_GENERATION',
              confidence: 0.99,
              subject: 'futuristic robot',
              reason: 'User requested an image of a robot.',
            });
          }
          // Prompt enhancer call
          return JSON.stringify({
            originalPrompt: 'Generate an image of a futuristic robot',
            enhancedPrompt:
              'Intricate cinematic humanoid robot with polished titanium chassis, luminous cobalt optic sensors, refined hydraulic joints, dramatic studio rim lighting, 16:9 aspect ratio.',
            style: 'cinematic',
            aspectRatio: '16:9',
          });
        },
      };

      const res = await conversationService.sendMessage(
        userAId,
        conv._id,
        'Generate an image of a futuristic robot',
        { injectedModel: mockIntentModel }
      );

      assert.strictEqual(res.intent, 'IMAGE_GENERATION');
      assert.ok(res.imageJob);
      assert.strictEqual(res.imageJob.status, 'preparing');
      assert.strictEqual(res.imageJob.provider, 'google_flow');
      assert.strictEqual(res.imageJob.imageUrl, null, 'Must NOT contain mock image URLs');
      assert.ok(res.message.content.includes('Enhanced Visual Prompt'));
      assert.ok(res.message.content.includes('Intricate cinematic humanoid robot'));

      // Verify ImageJob was persisted in database
      const persistedJob = await ImageJob.findById(res.imageJob._id);
      assert.ok(persistedJob);
      assert.strictEqual(persistedJob.metadata.intent, 'IMAGE_GENERATION');
      assert.strictEqual(persistedJob.metadata.subject, 'futuristic robot');
    });

    it('handles IMAGE_EDITING_OR_FOLLOW_UP: requests clarification if no previous image exists', async () => {
      const conv = await conversationService.createConversation(userAId, {
        title: 'Orphan Edit Test',
      });

      const mockIntentModel = {
        invoke: async () =>
          JSON.stringify({
            intent: 'IMAGE_EDITING_OR_FOLLOW_UP',
            confidence: 0.95,
            subject: 'make it brighter',
            reason: 'User asks to modify image brightness.',
          }),
      };

      const res = await conversationService.sendMessage(userAId, conv._id, 'Make the image brighter', {
        injectedModel: mockIntentModel,
      });

      assert.strictEqual(res.intent, 'IMAGE_EDITING_OR_FOLLOW_UP');
      assert.strictEqual(res.imageJob, null, 'Must not create ImageJob without previous context');
      assert.ok(res.message.content.includes('no previous image generated in this conversation'));
    });

    it('handles IMAGE_EDITING_OR_FOLLOW_UP: links to previous image job when context exists', async () => {
      const conv = await conversationService.createConversation(userAId, {
        title: 'Follow-up Test',
      });

      // Seed an earlier image job
      const initialJob = await ImageJob.create({
        userId: userAId,
        conversationId: conv._id,
        prompt: 'A solar flare on the sun surface',
        status: 'preparing',
        provider: 'google_flow',
        metadata: { subject: 'solar flare' },
      });

      conv.messages.push({
        role: 'user',
        content: 'Generate an image of a solar flare',
        createdAt: new Date(),
      });
      conv.messages.push({
        role: 'assistant',
        content: 'Image generation prepared for solar flare.',
        imageJobId: initialJob._id,
        createdAt: new Date(),
      });
      await conv.save();

      const mockModel = {
        invoke: async (msgs) => {
          const text = msgs[msgs.length - 1].content;
          if (text.includes('JSON-only intent classifier') || text.includes('intent classifier')) {
            return JSON.stringify({
              intent: 'IMAGE_EDITING_OR_FOLLOW_UP',
              confidence: 0.95,
              subject: 'solar flare in blue spectrum',
              reason: 'Modification of previous solar flare.',
            });
          }
          return JSON.stringify({
            originalPrompt: 'Change the color to ultraviolet blue',
            enhancedPrompt:
              'Spectacular solar flare emerging from the sun rendered in the extreme ultraviolet blue spectrum, intricate coronal magnetic loops, high contrast plasma discharge.',
            style: 'scientific_visualization',
            aspectRatio: '16:9',
          });
        },
      };

      const res = await conversationService.sendMessage(
        userAId,
        conv._id,
        'Change the color to ultraviolet blue',
        { injectedModel: mockModel }
      );

      assert.strictEqual(res.intent, 'IMAGE_EDITING_OR_FOLLOW_UP');
      assert.ok(res.imageJob);
      assert.strictEqual(res.imageJob.metadata.isFollowUp, true);
      assert.strictEqual(res.imageJob.metadata.previousJobId.toString(), initialJob._id.toString());
      assert.ok(res.message.content.includes('Updated Enhanced Prompt'));
    });
  });

  describe('5. Error Handling & Tenant Isolation (Task 5)', () => {
    it('enforces tenant isolation: User B cannot send messages to User A conversation', async () => {
      const convA = await conversationService.createConversation(userAId, {
        title: 'User A Secret Conversation',
      });

      await assert.rejects(
        async () => {
          await conversationService.sendMessage(userBId, convA._id, 'Attempting breach');
        },
        (err) => {
          assert.strictEqual(err.statusCode, 404);
          assert.ok(err.message.includes('not found or access denied'));
          return true;
        }
      );
    });

    it('rejects empty message strings with HTTP 400 Bad Request', async () => {
      const conv = await conversationService.createConversation(userAId, { title: 'Empty Test' });

      await assert.rejects(
        async () => {
          await conversationService.sendMessage(userAId, conv._id, '   ');
        },
        (err) => {
          assert.strictEqual(err.statusCode, 400);
          assert.ok(err.message.includes('Message content is required'));
          return true;
        }
      );
    });

    it('validates schema parsers strictly', () => {
      const validIntent = validateImageIntent({
        intent: 'IMAGE_GENERATION',
        confidence: 0.95,
        subject: 'robot',
        reason: 'clear request',
      });
      assert.strictEqual(validIntent.intent, 'IMAGE_GENERATION');
      assert.strictEqual(validIntent.confidence, 0.95);

      const invalidIntent = validateImageIntent({
        intent: 'UNKNOWN_INTENT',
        confidence: 'not_a_number',
      });
      assert.strictEqual(invalidIntent.intent, 'NORMAL_CHAT');
      assert.strictEqual(invalidIntent.confidence, 0.8);

      const validEnhanced = validateEnhancedPrompt({
        originalPrompt: 'test prompt',
        enhancedPrompt: 'cinematic test prompt with rich lighting',
      });
      assert.strictEqual(validEnhanced.originalPrompt, 'test prompt');
      assert.strictEqual(validEnhanced.enhancedPrompt, 'cinematic test prompt with rich lighting');

      assert.throws(() => {
        validateEnhancedPrompt({ enhancedPrompt: '' });
      });
    });
  });

  describe('6. Response Sanitization & JSON Normalization (Phase 2 Bug Fix)', () => {
    it('normalizes {"message":"...", "availableCommands":[...]} extracting clean prose and preserving metadata', () => {
      const raw = JSON.stringify({
        message: "Hello! I'm UniPilot AI, your university academic assistant.",
        availableCommands: ['/explain', '/diagram', '/quiz'],
      });
      const res = normalizeAssistantContent(raw);
      assert.strictEqual(res.text, "Hello! I'm UniPilot AI, your university academic assistant.");
      assert.ok(res.metadata);
      assert.deepStrictEqual(res.metadata.availableCommands, ['/explain', '/diagram', '/quiz']);
    });

    it('normalizes {"response":"...", "definitionSource":"..."} extracting text and preserving metadata', () => {
      const raw = JSON.stringify({
        response: 'Python is a high-level, interpreted programming language.',
        definitionSource: 'No specific source material provided.',
      });
      const res = normalizeAssistantContent(raw);
      assert.strictEqual(res.text, 'Python is a high-level, interpreted programming language.');
      assert.ok(res.metadata);
      assert.strictEqual(res.metadata.definitionSource, 'No specific source material provided.');
    });

    it('normalizes markdown-wrapped code blocks ```json {...} ``` cleanly', () => {
      const raw = '```json\n{\n  "response": "Variables in Python store references to data objects in memory."\n}\n```';
      const res = normalizeAssistantContent(raw);
      assert.strictEqual(res.text, 'Variables in Python store references to data objects in memory.');
      assert.strictEqual(res.metadata, null);
    });

    it('preserves ordinary non-JSON markdown prose without alteration', () => {
      const raw = '### Python Variables\n\nVariables are dynamically typed:\n```python\nx = 42\n```';
      const res = normalizeAssistantContent(raw);
      assert.strictEqual(res.text, raw);
      assert.strictEqual(res.metadata, null);
    });

    it('end-to-end: stores clean extracted message content in conversation when LLM outputs JSON', async () => {
      const conv = await conversationService.createConversation(userAId, { title: 'JSON Normalization Chat' });

      const mockJsonModel = {
        invoke: async () => {
          return new AIMessage({
            content: JSON.stringify({
              message: "Hello! I'm UniPilot AI, how can I help with your studies today?",
              availableCommands: ['Ask question', 'Generate diagram'],
            }),
          });
        },
      };

      const result = await conversationService.sendMessage(userAId, conv._id, 'Hello', {
        injectedModel: mockJsonModel,
      });

      assert.strictEqual(result.intent, 'NORMAL_CHAT');
      assert.strictEqual(result.message.content, "Hello! I'm UniPilot AI, how can I help with your studies today?");
      assert.ok(result.message.metadata);
      assert.deepStrictEqual(result.message.metadata.availableCommands, ['Ask question', 'Generate diagram']);

      // Verify persisted state in MongoDB
      const savedConv = await Conversation.findById(conv._id);
      const lastMsg = savedConv.messages[savedConv.messages.length - 1];
      assert.strictEqual(lastMsg.content, "Hello! I'm UniPilot AI, how can I help with your studies today?");
      assert.deepStrictEqual(lastMsg.metadata.availableCommands, ['Ask question', 'Generate diagram']);
    });
  });
});
