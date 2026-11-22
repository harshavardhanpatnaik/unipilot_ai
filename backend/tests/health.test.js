import { describe, it } from 'node:test';
import assert from 'node:assert';
import request from 'supertest';
import app from '../src/app.js';

describe('Health Check Endpoints', () => {
  it('GET /health returns 200 with standard health status structure', async () => {
    const res = await request(app).get('/health');

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(typeof res.body.message, 'string');
    assert.ok(res.body.data);
    assert.strictEqual(res.body.data.status, 'healthy');
    assert.strictEqual(res.body.data.service, 'unipilot-backend');
    assert.ok(res.body.data.database);
    assert.ok(typeof res.body.data.uptimeSeconds === 'number');
    assert.ok(res.body.timestamp);
  });

  it('GET /api/v1/health returns 200 with identical health status', async () => {
    const res = await request(app).get('/api/v1/health');

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.status, 'healthy');
    assert.ok(res.body.data.system);
    assert.ok(res.body.data.system.memoryUsageMb);
  });

  it('GET /api/v1/health/ping returns 200 with text pong', async () => {
    const res = await request(app).get('/api/v1/health/ping');

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.text, 'pong');
  });
});

