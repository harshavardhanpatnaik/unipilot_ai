import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

if (!process.env.MONGOMS_SYSTEM_BINARY) {
  process.env.MONGOMS_SYSTEM_BINARY = 'C:\\Program Files\\MongoDB\\Server\\8.3\\bin\\mongod.exe';
}

import app from '../src/app.js';
import User from '../src/models/user.model.js';
import GoogleFlowSession from '../src/models/googleFlowSession.model.js';
import { encryptData, decryptData } from '../src/utils/encryption.js';
import * as googleFlowService from '../src/services/image/googleFlowAuth.service.js';

let mongoServer;

describe('Phase 3: Google Flow Settings, Authentication & Session Security Suite', () => {
  let userAId;
  let userBId;
  let userACookie;
  let userBCookie;

  const userA = {
    name: 'Ada Lovelace',
    email: 'ada.flow@university.edu',
    password: 'Password123#FlowA',
  };

  const userB = {
    name: 'Charles Babbage',
    email: 'charles.flow@university.edu',
    password: 'Password123#FlowB',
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

  beforeEach(async () => {
    await GoogleFlowSession.deleteMany({});
  });

  /* -------------------------------------------------------------------------- */
  /* 1. Model & Encryption Tests                                                */
  /* -------------------------------------------------------------------------- */

  describe('Model & Encryption Security', () => {
    it('creates a disconnected Google Flow session with default properties', async () => {
      const session = await GoogleFlowSession.create({ userId: userAId });
      assert.strictEqual(session.status, 'disconnected');
      assert.strictEqual(session.accountEmail, null);
      assert.strictEqual(session.lastErrorCode, null);
      assert.strictEqual(session.connectedAt, null);
    });

    it('enforces a unique index on userId to prevent duplicate sessions for one student', async () => {
      await GoogleFlowSession.create({ userId: userAId });
      await assert.rejects(
        async () => {
          await GoogleFlowSession.create({ userId: userAId });
        },
        /E11000 duplicate key error/
      );
    });

    it('performs AES-256-GCM encryption and decryption round-trip correctly', () => {
      const sensitiveStorage = JSON.stringify({
        cookies: [{ name: 'SID', value: 'secret_token_123', domain: '.google.com' }],
        origins: [],
      });

      const { ciphertext, iv, authTag, algorithm } = encryptData(sensitiveStorage);
      assert.strictEqual(algorithm, 'aes-256-gcm');
      assert.ok(ciphertext.length > 0);
      assert.ok(iv.length === 24); // 12 bytes = 24 hex chars
      assert.ok(authTag.length === 32); // 16 bytes = 32 hex chars

      // Ensure ciphertext is not plaintext
      assert.strictEqual(ciphertext.includes('secret_token_123'), false);

      const decrypted = decryptData(ciphertext, iv, authTag);
      assert.strictEqual(decrypted, sensitiveStorage);
      const parsed = JSON.parse(decrypted);
      assert.strictEqual(parsed.cookies[0].value, 'secret_token_123');
    });

    it('hides encryptedSessionData, iv, and authTag by default in ordinary queries', async () => {
      const { ciphertext, iv, authTag } = encryptData(JSON.stringify({ secret: 'session' }));
      await GoogleFlowSession.create({
        userId: userAId,
        status: 'connected',
        encryptedSessionData: ciphertext,
        encryptionIv: iv,
        encryptionAuthTag: authTag,
      });

      const queried = await GoogleFlowSession.findOne({ userId: userAId });
      assert.strictEqual(queried.encryptedSessionData, undefined);
      assert.strictEqual(queried.encryptionIv, undefined);
      assert.strictEqual(queried.encryptionAuthTag, undefined);
    });

    it('toSafeJSON() outputs only safe properties and never leaks credentials', async () => {
      const { ciphertext, iv, authTag } = encryptData(JSON.stringify({ secret: 'session' }));
      const session = await GoogleFlowSession.create({
        userId: userAId,
        status: 'connected',
        accountEmail: 'student@university.edu',
        encryptedSessionData: ciphertext,
        encryptionIv: iv,
        encryptionAuthTag: authTag,
        connectedAt: new Date(),
        lastVerifiedAt: new Date(),
      });

      const safe = session.toSafeJSON();
      assert.strictEqual(safe.status, 'connected');
      assert.strictEqual(safe.connected, true);
      assert.strictEqual(safe.accountEmail, 'student@university.edu');
      assert.strictEqual(safe.encryptedSessionData, undefined);
      assert.strictEqual(safe.encryptionIv, undefined);
      assert.strictEqual(safe.encryptionAuthTag, undefined);
    });
  });

  /* -------------------------------------------------------------------------- */
  /* 2. Service Lifecycle Tests                                                 */
  /* -------------------------------------------------------------------------- */

  describe('Service Lifecycle & State Management', () => {
    it('getSessionStatus returns disconnected when no session record exists', async () => {
      const status = await googleFlowService.getSessionStatus(userAId);
      assert.strictEqual(status.status, 'disconnected');
      assert.strictEqual(status.connected, false);
      assert.strictEqual(status.accountEmail, null);
    });

    it('cancelConnection resets session to disconnected with USER_CANCELLED code', async () => {
      await GoogleFlowSession.create({ userId: userAId, status: 'connecting' });
      const cancelled = await googleFlowService.cancelConnection(userAId);
      assert.strictEqual(cancelled.status, 'disconnected');
      assert.strictEqual(cancelled.lastErrorCode, 'USER_CANCELLED');
    });

    it('disconnectSession wipes all encrypted credentials and resets state to disconnected', async () => {
      const { ciphertext, iv, authTag } = encryptData(JSON.stringify({ secret: 'test' }));
      await GoogleFlowSession.create({
        userId: userAId,
        status: 'connected',
        accountEmail: 'ada@university.edu',
        encryptedSessionData: ciphertext,
        encryptionIv: iv,
        encryptionAuthTag: authTag,
        connectedAt: new Date(),
        lastVerifiedAt: new Date(),
      });

      const disconnected = await googleFlowService.disconnectSession(userAId);
      assert.strictEqual(disconnected.status, 'disconnected');
      assert.strictEqual(disconnected.connected, false);

      // Verify in DB that sensitive fields were wiped
      const record = await GoogleFlowSession.findOne({ userId: userAId })
        .select('+encryptedSessionData +encryptionIv +encryptionAuthTag');
      assert.strictEqual(record.status, 'disconnected');
      assert.strictEqual(record.accountEmail, null);
      assert.strictEqual(record.encryptedSessionData, null);
      assert.strictEqual(record.encryptionIv, null);
      assert.strictEqual(record.encryptionAuthTag, null);
    });

    it('getDecryptedSessionData returns decrypted storage state only when connected', async () => {
      const mockStorage = { cookies: [{ name: 'FLOW_TOKEN', value: 'auth987' }], origins: [] };
      const { ciphertext, iv, authTag } = encryptData(JSON.stringify(mockStorage));

      await GoogleFlowSession.create({
        userId: userAId,
        status: 'connected',
        encryptedSessionData: ciphertext,
        encryptionIv: iv,
        encryptionAuthTag: authTag,
      });

      const decrypted = await googleFlowService.getDecryptedSessionData(userAId);
      assert.deepStrictEqual(decrypted, mockStorage);
    });

    it('markSessionExpired transitions session to expired state', async () => {
      await GoogleFlowSession.create({ userId: userAId, status: 'connected' });
      await googleFlowService.markSessionExpired(userAId, 'TOKEN_EXPIRED');

      const session = await GoogleFlowSession.findOne({ userId: userAId });
      assert.strictEqual(session.status, 'expired');
      assert.strictEqual(session.lastErrorCode, 'TOKEN_EXPIRED');
      assert.ok(session.lastVerifiedAt);
    });
  });

  /* -------------------------------------------------------------------------- */
  /* 3. API Integration & Multi-Tenant Isolation                                */
  /* -------------------------------------------------------------------------- */

  describe('API Endpoints & Tenant Isolation', () => {
    it('GET /api/v1/google-flow/status returns 401 for unauthenticated requests', async () => {
      const res = await request(app).get('/api/v1/google-flow/status');
      assert.strictEqual(res.status, 401);
    });

    it('GET /api/v1/google-flow/status returns 200 and safe status for authenticated student', async () => {
      const res = await request(app)
        .get('/api/v1/google-flow/status')
        .set('Cookie', userACookie);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.data.status, 'disconnected');
      assert.strictEqual(res.body.data.connected, false);
      assert.strictEqual(res.body.data.encryptedSessionData, undefined);
    });

    it('POST /api/v1/google-flow/disconnect safely clears session and returns 200', async () => {
      // Seed connected session
      const { ciphertext, iv, authTag } = encryptData(JSON.stringify({ token: 'abc' }));
      await GoogleFlowSession.create({
        userId: userAId,
        status: 'connected',
        accountEmail: 'ada@university.edu',
        encryptedSessionData: ciphertext,
        encryptionIv: iv,
        encryptionAuthTag: authTag,
      });

      const res = await request(app)
        .post('/api/v1/google-flow/disconnect')
        .set('Cookie', userACookie);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.data.status, 'disconnected');
    });

    it('POST /api/v1/google-flow/cancel cancels connection and returns 200', async () => {
      await GoogleFlowSession.create({ userId: userAId, status: 'connecting' });

      const res = await request(app)
        .post('/api/v1/google-flow/cancel')
        .set('Cookie', userACookie);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.data.status, 'disconnected');
    });

    it('POST /api/v1/google-flow/verify returns 401 for unauthenticated requests', async () => {
      const res = await request(app).post('/api/v1/google-flow/verify');
      assert.strictEqual(res.status, 401);
    });

    it('POST /api/v1/google-flow/verify rejects unauthenticated profiles and does not mark as connected', async () => {
      const res = await request(app)
        .post('/api/v1/google-flow/verify')
        .set('Cookie', userACookie);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.data.authenticated, false);
      assert.strictEqual(res.body.data.session.status, 'disconnected');
    });

    it('enforces multi-tenant isolation: User A cannot affect User B session', async () => {
      // Seed User B session
      const { ciphertext, iv, authTag } = encryptData(JSON.stringify({ user: 'B' }));
      await GoogleFlowSession.create({
        userId: userBId,
        status: 'connected',
        accountEmail: 'charles@university.edu',
        encryptedSessionData: ciphertext,
        encryptionIv: iv,
        encryptionAuthTag: authTag,
      });

      // User A queries their own status
      const resA = await request(app)
        .get('/api/v1/google-flow/status')
        .set('Cookie', userACookie);

      assert.strictEqual(resA.status, 200);
      assert.strictEqual(resA.body.data.status, 'disconnected');
      assert.strictEqual(resA.body.data.accountEmail, null);

      // User A disconnects - should not alter User B's session
      await request(app)
        .post('/api/v1/google-flow/disconnect')
        .set('Cookie', userACookie);

      // Verify User B's session remains connected and intact
      const sessionB = await GoogleFlowSession.findOne({ userId: userBId });
      assert.strictEqual(sessionB.status, 'connected');
      assert.strictEqual(sessionB.accountEmail, 'charles@university.edu');
    });
  });
});
