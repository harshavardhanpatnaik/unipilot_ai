import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import config from '../src/config/env.js';

// Point mongodb-memory-server to local MongoDB binary if available
if (!process.env.MONGOMS_SYSTEM_BINARY) {
  process.env.MONGOMS_SYSTEM_BINARY = 'C:\\Program Files\\MongoDB\\Server\\8.3\\bin\\mongod.exe';
}

import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import User from '../src/models/user.model.js';

let mongoServer;

describe('Authentication & Authorization Suite (Phase 2)', () => {
  before(async () => {
    // Spin up in-memory MongoDB for fully isolated test execution
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  const testStudent = {
    name: 'Alice Student',
    email: 'alice.student@university.edu',
    password: 'SecurePassword123',
  };

  const secondStudent = {
    name: 'Bob Student',
    email: 'bob.student@university.edu',
    password: 'Password456Secure',
  };

  let aliceToken = null;
  let aliceCookie = null;
  let aliceId = null;
  let bobToken = null;
  let bobId = null;

  // 1. Successful registration
  it('1. POST /api/v1/auth/register registers student and returns safe user data with token', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send(testStudent);

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.body.success, true);
    assert.ok(res.body.data.token);
    assert.ok(res.body.data.user);
    assert.strictEqual(res.body.data.user.email, testStudent.email);
    assert.strictEqual(res.body.data.user.name, testStudent.name);
    assert.strictEqual(res.body.data.user.status, 'active');
    assert.strictEqual(res.body.data.user.passwordHash, undefined, 'Password hash must never be returned');

    aliceToken = res.body.data.token;
    aliceId = res.body.data.user.id;

    // Check auth cookie was attached
    const setCookieHeader = res.headers['set-cookie'];
    assert.ok(setCookieHeader, 'Set-Cookie header should be present');
    assert.ok(setCookieHeader.some((c) => c.includes('unipilot_auth_token=')));
    aliceCookie = setCookieHeader.find((c) => c.includes('unipilot_auth_token='));
  });

  // 2. Invalid registration
  it('2. POST /api/v1/auth/register rejects invalid inputs with 422 VALIDATION_ERROR', async () => {
    // Too short password, invalid email format, empty name
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: '',
        email: 'not-an-email',
        password: 'short',
      });

    assert.strictEqual(res.status, 422);
    assert.strictEqual(res.body.success, false);
    assert.strictEqual(res.body.error.code, 'VALIDATION_ERROR');
    assert.ok(res.body.error.details.name);
    assert.ok(res.body.error.details.email);
    assert.ok(res.body.error.details.password);
  });

  // 3. Duplicate email
  it('3. POST /api/v1/auth/register rejects duplicate email with 409 EMAIL_ALREADY_EXISTS', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send(testStudent);

    assert.strictEqual(res.status, 409);
    assert.strictEqual(res.body.success, false);
    assert.strictEqual(res.body.error.code, 'EMAIL_ALREADY_EXISTS');
  });

  // 4. Successful login
  it('4. POST /api/v1/auth/login authenticates registered student and returns JWT', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: testStudent.email,
        password: testStudent.password,
      });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.ok(res.body.data.token);
    assert.strictEqual(res.body.data.user.email, testStudent.email);
    assert.strictEqual(res.body.data.user.passwordHash, undefined);

    aliceToken = res.body.data.token;
    aliceCookie = res.headers['set-cookie'].find((c) => c.includes('unipilot_auth_token='));
  });

  // 5. Incorrect password
  it('5. POST /api/v1/auth/login rejects incorrect password with generic 401 INVALID_CREDENTIALS', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: testStudent.email,
        password: 'WrongPassword999',
      });

    assert.strictEqual(res.status, 401);
    assert.strictEqual(res.body.success, false);
    assert.strictEqual(res.body.error.code, 'INVALID_CREDENTIALS');
  });

  // 6. Unknown email
  it('6. POST /api/v1/auth/login rejects unknown email with generic 401 INVALID_CREDENTIALS', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'unknown.ghost@university.edu',
        password: 'SomePassword123',
      });

    assert.strictEqual(res.status, 401);
    assert.strictEqual(res.body.success, false);
    assert.strictEqual(res.body.error.code, 'INVALID_CREDENTIALS');
  });

  // 7. Missing credentials
  it('7. POST /api/v1/auth/login rejects missing credentials with 422 VALIDATION_ERROR', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({});

    assert.strictEqual(res.status, 422);
    assert.strictEqual(res.body.success, false);
    assert.strictEqual(res.body.error.code, 'VALIDATION_ERROR');
  });

  // 8. Invalid authentication
  it('8. GET /api/v1/auth/me rejects invalid token with 401 TOKEN_INVALID', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer invalid.token.signature');

    assert.strictEqual(res.status, 401);
    assert.strictEqual(res.body.success, false);
    assert.strictEqual(res.body.error.code, 'TOKEN_INVALID');
  });

  // 9. Expired authentication
  it('9. GET /api/v1/auth/me rejects expired token with 401 TOKEN_EXPIRED', async () => {
    const expiredToken = jwt.sign(
      { id: aliceId, email: testStudent.email, tokenVersion: 0 },
      config.jwt.secret,
      { expiresIn: '-1s', issuer: 'unipilot-ai', audience: 'unipilot-client' }
    );

    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);

    assert.strictEqual(res.status, 401);
    assert.strictEqual(res.body.success, false);
    assert.strictEqual(res.body.error.code, 'TOKEN_EXPIRED');
  });

  // 10. Protected routes without token
  it('10. GET /api/v1/auth/me rejects unauthenticated request with 401 AUTH_REQUIRED', async () => {
    const res = await request(app).get('/api/v1/auth/me');

    assert.strictEqual(res.status, 401);
    assert.strictEqual(res.body.success, false);
    assert.strictEqual(res.body.error.code, 'AUTH_REQUIRED');
  });

  // 11. Protected routes with valid token
  it('11. GET /api/v1/auth/me returns current student profile with valid token', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${aliceToken}`);

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.user.email, testStudent.email);
    assert.strictEqual(res.body.data.user.id, aliceId);
  });

  // 12. Protected routes with HTTP-only cookie
  it('12. GET /api/v1/auth/me authenticates via HTTP-only cookie', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', aliceCookie);

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.user.email, testStudent.email);
  });

  // 13. Logout, cookie clearing, and token revocation
  it('13. POST /api/v1/auth/logout invalidates session and revokes token', async () => {
    const preLogoutToken = aliceToken;

    // Call logout
    const res = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${preLogoutToken}`);

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    const setCookie = res.headers['set-cookie'];
    assert.ok(setCookie);
    assert.ok(setCookie.some((c) => c.includes('unipilot_auth_token=;')));

    // CRITICAL SECURITY AUDIT TEST:
    // Attempting to access protected endpoint with the logged-out token MUST BE REJECTED!
    const postLogoutRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${preLogoutToken}`);

    assert.strictEqual(postLogoutRes.status, 401);
    assert.strictEqual(postLogoutRes.body.success, false);
    assert.strictEqual(postLogoutRes.body.error.code, 'TOKEN_REVOKED');
  });

  // 14. Subsequent login issues a new active token with incremented version
  it('14. New login after logout works with updated session version', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: testStudent.email,
        password: testStudent.password,
      });

    assert.strictEqual(res.status, 200);
    aliceToken = res.body.data.token;

    // Verify new token works
    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${aliceToken}`);

    assert.strictEqual(meRes.status, 200);
    assert.strictEqual(meRes.body.data.user.id, aliceId);
  });

  // 15. Cross-user access isolation test
  it('15. Enforces strict user isolation (Student B cannot access Student A resource)', async () => {
    // Register Bob
    const bobRes = await request(app)
      .post('/api/v1/auth/register')
      .send(secondStudent);

    assert.strictEqual(bobRes.status, 201);
    bobToken = bobRes.body.data.token;
    bobId = bobRes.body.data.user.id;

    // Alice accesses her own resource -> SUCCESS
    const aliceOwnRes = await request(app)
      .get(`/api/v1/test-user-data/${aliceId}`)
      .set('Authorization', `Bearer ${aliceToken}`);

    assert.strictEqual(aliceOwnRes.status, 200);
    assert.strictEqual(aliceOwnRes.body.success, true);
    assert.strictEqual(aliceOwnRes.body.data.ownerId, aliceId);

    // Bob attempts to access Alice's resource -> 403 FORBIDDEN
    const bobAccessAliceRes = await request(app)
      .get(`/api/v1/test-user-data/${aliceId}`)
      .set('Authorization', `Bearer ${bobToken}`);

    assert.strictEqual(bobAccessAliceRes.status, 403);
    assert.strictEqual(bobAccessAliceRes.body.success, false);
    assert.strictEqual(bobAccessAliceRes.body.error.code, 'FORBIDDEN_RESOURCE');
  });
});
