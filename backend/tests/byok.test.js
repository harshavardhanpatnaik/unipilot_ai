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
import { encryptApiKey, decryptApiKey, maskApiKey } from '../src/utils/encryption.js';
import * as llmService from '../src/services/llm.service.js';

let mongoServer;

describe('BYOK Provider Integration Suite (Phase 4)', () => {
  let userAId;
  let userBId;
  let userACookie;
  let userBCookie;

  const userA = {
    name: 'Alice Scholar',
    email: 'alice.byok@university.edu',
    password: 'Password123#A',
  };

  const userB = {
    name: 'Bob Learner',
    email: 'bob.byok@university.edu',
    password: 'Password123#B',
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

  // 1. Encryption Utility Tests
  it('1. Encryption utility correctly encrypts, decrypts, and masks API keys with AES-256-GCM', () => {
    const rawKey = 'sk-or-v1-abcdef0123456789testkey';
    const encrypted = encryptApiKey(rawKey);

    assert.ok(encrypted.encryptedApiKey);
    assert.notStrictEqual(encrypted.encryptedApiKey, rawKey);
    assert.ok(encrypted.iv);
    assert.ok(encrypted.authTag);
    assert.strictEqual(encrypted.algorithm, 'aes-256-gcm');

    // Decrypt and verify identical string recovered
    const decrypted = decryptApiKey(encrypted.encryptedApiKey, encrypted.iv, encrypted.authTag);
    assert.strictEqual(decrypted, rawKey);

    // Verify masking
    const masked = maskApiKey(rawKey);
    assert.ok(masked.includes('••••'));
    assert.strictEqual(masked.slice(-4), 'tkey');

    // Tampered auth tag should fail decryption safely
    assert.throws(() => {
      decryptApiKey(encrypted.encryptedApiKey, encrypted.iv, '0123456789abcdef0123456789abcdef');
    });
  });

  // 2. Public Provider Metadata Endpoints
  it('2. GET /api/v1/llm/providers returns all supported providers without authentication', async () => {
    const res = await request(app).get('/api/v1/llm/providers');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.ok(Array.isArray(res.body.data.providers));

    const providerIds = res.body.data.providers.map((p) => p.id);
    assert.ok(providerIds.includes('gemini'));
    assert.ok(providerIds.includes('groq'));
    assert.ok(providerIds.includes('openrouter'));
    assert.ok(providerIds.includes('openai'));
    assert.ok(providerIds.includes('anthropic'));
  });

  it('3. GET /api/v1/llm/providers/:providerId/models returns models for valid provider', async () => {
    const res = await request(app).get('/api/v1/llm/providers/gemini/models');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.providerId, 'gemini');
    assert.ok(Array.isArray(res.body.data.models));
    assert.ok(res.body.data.models.some((m) => m.id === 'gemini-3.8-flash'));
  });

  it('4. GET /api/v1/llm/providers/:providerId/models rejects invalid provider with 400', async () => {
    const res = await request(app).get('/api/v1/llm/providers/unsupported-ai/models');
    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.success, false);
  });

  // 3. Authentication Enforcement
  it('5. Unauthenticated request to /api/v1/llm/config is rejected with 401 AUTH_REQUIRED', async () => {
    const res = await request(app).get('/api/v1/llm/config');
    assert.strictEqual(res.status, 401);
    assert.strictEqual(res.body.error.code, 'AUTH_REQUIRED');
  });

  // 4. Save and Encrypt User Configuration
  it('6. POST /api/v1/llm/config saves and encrypts API key for authenticated student', async () => {
    const rawApiKey = 'gsk_test_groq_api_key_1234567890';
    const payload = {
      providerId: 'groq',
      selectedModel: 'llama-3.3-70b-versatile',
      apiKey: rawApiKey,
    };

    const res = await request(app)
      .post('/api/v1/llm/config')
      .set('Cookie', userACookie)
      .send(payload);

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.configuration.providerId, 'groq');
    assert.strictEqual(res.body.data.configuration.selectedModel, 'llama-3.3-70b-versatile');
    assert.strictEqual(res.body.data.configuration.isConfigured, true);

    // CRITICAL SECURITY ASSERTIONS: Plaintext and ciphertext keys must NEVER be returned in response!
    assert.strictEqual(res.body.data.configuration.apiKey, undefined);
    assert.strictEqual(res.body.data.configuration.encryptedApiKey, undefined);
    assert.strictEqual(res.body.data.configuration.encryptionMetadata, undefined);

    // Verify key in MongoDB document is stored encrypted
    const docInDb = await LLMConfiguration.findOne({ userId: userAId, providerId: 'groq' });
    assert.ok(docInDb);
    assert.notStrictEqual(docInDb.encryptedApiKey, rawApiKey);
    assert.ok(docInDb.encryptedApiKey.length > 20);
    assert.ok(docInDb.encryptionMetadata.iv);
    assert.ok(docInDb.encryptionMetadata.authTag);

    // Verify decryption of the stored doc produces original key
    const decrypted = decryptApiKey(
      docInDb.encryptedApiKey,
      docInDb.encryptionMetadata.iv,
      docInDb.encryptionMetadata.authTag
    );
    assert.strictEqual(decrypted, rawApiKey);
  });

  // 5. Retrieve Configuration Status
  it('7. GET /api/v1/llm/config returns student configurations with masked hints and no secrets', async () => {
    const res = await request(app)
      .get('/api/v1/llm/config')
      .set('Cookie', userACookie);

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.hasConfiguredProvider, true);
    assert.strictEqual(res.body.data.configurations.length, 1);

    const configItem = res.body.data.configurations[0];
    assert.strictEqual(configItem.providerId, 'groq');
    assert.ok(configItem.keyHint.includes('••••'));
    assert.strictEqual(configItem.encryptedApiKey, undefined);
    assert.strictEqual(configItem.apiKey, undefined);
  });

  // 6. Cross-User Data Isolation
  it('8. User B cannot view User A LLM configuration (Strict Tenancy)', async () => {
    const res = await request(app)
      .get('/api/v1/llm/config')
      .set('Cookie', userBCookie);

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.data.hasConfiguredProvider, false);
    assert.strictEqual(res.body.data.configurations.length, 0);
    assert.strictEqual(res.body.data.activeConfig, null);
  });

  // 7. Validation Rules
  it('9. POST /api/v1/llm/config rejects invalid provider, unsupported model, and short key', async () => {
    // Invalid provider
    const res1 = await request(app)
      .post('/api/v1/llm/config')
      .set('Cookie', userACookie)
      .send({ providerId: 'fake-llm', selectedModel: 'any', apiKey: 'validlengthkey123' });
    assert.strictEqual(res1.status, 422);

    // Unsupported model for provider
    const res2 = await request(app)
      .post('/api/v1/llm/config')
      .set('Cookie', userACookie)
      .send({ providerId: 'groq', selectedModel: 'gpt-4o-invalid-for-groq', apiKey: 'validlengthkey123' });
    assert.strictEqual(res2.status, 422);

    // Short key
    const res3 = await request(app)
      .post('/api/v1/llm/config')
      .set('Cookie', userACookie)
      .send({ providerId: 'groq', selectedModel: 'llama-3.3-70b-versatile', apiKey: 'short' });
    assert.strictEqual(res3.status, 422);
  });

  // 8. Multiple Providers & Active Switching
  it('10. User A can configure a second provider (Gemini) and switch active status', async () => {
    const geminiKey = 'AIzaSy_test_gemini_key_long_enough_12345';
    const res = await request(app)
      .post('/api/v1/llm/config')
      .set('Cookie', userACookie)
      .send({
        providerId: 'gemini',
        selectedModel: 'gemini-3.8-flash',
        apiKey: geminiKey,
        setActive: true,
      });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.data.configuration.isActive, true);

    // Verify User A now has 2 configurations and Gemini is active
    const listRes = await request(app)
      .get('/api/v1/llm/config')
      .set('Cookie', userACookie);

    assert.strictEqual(listRes.body.data.configurations.length, 2);
    assert.strictEqual(listRes.body.data.activeConfig.providerId, 'gemini');

    // Switch active back to groq
    const activeRes = await request(app)
      .post('/api/v1/llm/config/active')
      .set('Cookie', userACookie)
      .send({ providerId: 'groq' });

    assert.strictEqual(activeRes.status, 200);
    assert.strictEqual(activeRes.body.data.activeConfig.providerId, 'groq');
  });

  // 9. Internal Credential Resolution for AI workflows
  it('11. resolveUserDecryptedKey returns decrypted key for authenticated student', async () => {
    const resolved = await llmService.resolveUserDecryptedKey(userAId);
    assert.strictEqual(resolved.providerId, 'groq');
    assert.strictEqual(resolved.selectedModel, 'llama-3.3-70b-versatile');
    assert.strictEqual(resolved.apiKey, 'gsk_test_groq_api_key_1234567890');
  });

  it('12. resolveUserDecryptedKey throws CONFIGURATION_REQUIRED for User B who has no config', async () => {
    await assert.rejects(
      async () => {
        await llmService.resolveUserDecryptedKey(userBId);
      },
      (err) => {
        return err.message.includes('CONFIGURATION_REQUIRED');
      }
    );
  });

  // 10. Deletion of Configuration
  it('13. DELETE /api/v1/llm/config/:providerId deletes the specified provider config', async () => {
    const delRes = await request(app)
      .delete('/api/v1/llm/config/gemini')
      .set('Cookie', userACookie);

    assert.strictEqual(delRes.status, 200);
    assert.strictEqual(delRes.body.data.deleted, true);

    const doc = await LLMConfiguration.findOne({ userId: userAId, providerId: 'gemini' });
    assert.strictEqual(doc, null);
  });

  // 11. Provider Connection Test
  it('14. POST /api/v1/llm/test-connection rejects invalid/unreachable key with clear error', async () => {
    const res = await request(app)
      .post('/api/v1/llm/test-connection')
      .set('Cookie', userACookie)
      .send({
        providerId: 'groq',
        selectedModel: 'llama-3.3-70b-versatile',
        apiKey: 'gsk_invalid_test_key_that_will_be_rejected_401',
      });

    // Should return an error (401 unauthorized or 400 bad request)
    assert.ok(res.status >= 400);
    assert.strictEqual(res.body.success, false);
    // Crucial: API key must NOT be leaked in error message
    assert.ok(!res.body.error.message.includes('gsk_invalid_test_key'));
  });

  // 12. Nov 2026 Free-Tier Auto-Migration & OpenRouter :free Enforcement
  it('15. Auto-migrates legacy gemini-2.5-flash / gemini-1.5-flash DB records to gemini-3.8-flash', async () => {
    const encrypted = encryptApiKey('AIzaSy_legacy_migration_test_key_12345');
    await LLMConfiguration.create({
      userId: userAId,
      providerId: 'gemini',
      selectedModel: 'gemini-2.5-flash',
      encryptedApiKey: encrypted.encryptedApiKey,
      encryptionMetadata: { iv: encrypted.iv, authTag: encrypted.authTag, algorithm: encrypted.algorithm },
      keyHint: '••••2345',
      isActive: true,
    });

    const resolved = await llmService.resolveUserDecryptedKey(userAId, 'gemini');
    assert.strictEqual(resolved.selectedModel, 'gemini-3.8-flash');

    const updatedDoc = await LLMConfiguration.findOne({ userId: userAId, providerId: 'gemini' });
    assert.strictEqual(updatedDoc.selectedModel, 'gemini-3.8-flash');
  });

  it('16. OpenRouter defaults strictly to $0 :free slug models', async () => {
    const res = await request(app).get('/api/v1/llm/providers/openrouter/models');
    assert.strictEqual(res.status, 200);
    assert.ok(res.body.data.defaultModel.endsWith(':free'));
    assert.ok(res.body.data.models.every((m) => m.id.endsWith(':free')));
  });
});
