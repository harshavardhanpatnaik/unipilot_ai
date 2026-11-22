import { describe, it } from 'node:test';
import assert from 'node:assert';
import { getDatabaseStatus, disconnectDatabase } from '../src/config/database.js';

describe('Database Module', () => {
  it('reports database status structure accurately', () => {
    const status = getDatabaseStatus();

    assert.ok(status);
    assert.strictEqual(typeof status.state, 'string');
    assert.strictEqual(typeof status.code, 'number');
    assert.strictEqual(typeof status.isConnected, 'boolean');
  });

  it('can execute disconnectDatabase gracefully without error', async () => {
    // Should safely handle disconnect even when disconnected
    await assert.doesNotReject(async () => {
      await disconnectDatabase();
    });
  });
});

