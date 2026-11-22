import { describe, it } from 'node:test';
import assert from 'node:assert';
import config from '../src/config/env.js';

describe('Environment Configuration Loader', () => {
  it('loads and validates core configuration values', () => {
    assert.ok(config);
    assert.strictEqual(typeof config.port, 'number');
    assert.ok(config.port > 0 && config.port <= 65535);
    assert.ok(['development', 'test', 'production'].includes(config.env));
    assert.strictEqual(typeof config.database.uri, 'string');
    assert.ok(config.database.uri.startsWith('mongodb'));
    assert.strictEqual(typeof config.apiPrefix, 'string');
    assert.ok(config.apiPrefix.startsWith('/'));
  });

  it('provides immutable configuration object', () => {
    assert.throws(() => {
      // @ts-ignore
      config.port = 9999;
    });
  });

  it('configures explicit CORS origins array', () => {
    assert.ok(Array.isArray(config.cors.origin));
    assert.ok(config.cors.origin.length > 0);
    assert.strictEqual(config.cors.credentials, true);
  });
});

