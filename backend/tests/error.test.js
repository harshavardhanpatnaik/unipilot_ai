import { describe, it } from 'node:test';
import assert from 'node:assert';
import request from 'supertest';
import app from '../src/app.js';

describe('Error Handling Middleware', () => {
  it('returns 404 with standardized error structure for non-existent routes', async () => {
    const res = await request(app).get('/api/v1/non-existent-endpoint');

    assert.strictEqual(res.status, 404);
    assert.strictEqual(res.body.success, false);
    assert.ok(res.body.error);
    assert.strictEqual(res.body.error.code, 'NOT_FOUND');
    assert.ok(res.body.error.message.includes('non-existent-endpoint'));
    assert.ok(res.body.error.requestId);
    assert.ok(res.body.timestamp);
  });

  it('handles malformed JSON body requests with 400 MALFORMED_JSON', async () => {
    const res = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send('{"invalidJson": }');

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.success, false);
    assert.strictEqual(res.body.error.code, 'MALFORMED_JSON');
    assert.ok(res.body.error.requestId);
  });

  it('returns correlation ID in response headers (X-Request-Id)', async () => {
    const res = await request(app).get('/health');

    assert.ok(res.headers['x-request-id']);
  });
});

