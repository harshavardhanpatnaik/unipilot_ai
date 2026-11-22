import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');

describe('Phase 3 Frontend Google Flow Settings & Session Integration Suite', () => {
  it('1. Verifies googleFlow.service.js exists and exports expected methods', () => {
    const servicePath = path.join(frontendRoot, 'src', 'services', 'googleFlow.service.js');
    assert.ok(fs.existsSync(servicePath), 'googleFlow.service.js must exist');
    const content = fs.readFileSync(servicePath, 'utf-8');

    assert.ok(content.includes('export async function getStatus'));
    assert.ok(content.includes('export async function connect'));
    assert.ok(content.includes('export async function verify'));
    assert.ok(content.includes('export async function disconnect'));
    assert.ok(content.includes('export async function cancel'));
  });

  it('2. Enforces security: No localStorage or sessionStorage used for Google credentials or session state', () => {
    const servicePath = path.join(frontendRoot, 'src', 'services', 'googleFlow.service.js');
    const serviceContent = fs.readFileSync(servicePath, 'utf-8');
    assert.ok(!serviceContent.includes('localStorage.setItem'), 'localStorage must not be used');
    assert.ok(!serviceContent.includes('sessionStorage.setItem'), 'sessionStorage must not be used');

    const settingsPath = path.join(frontendRoot, 'src', 'pages', 'SettingsPage.jsx');
    const settingsContent = fs.readFileSync(settingsPath, 'utf-8');
    assert.ok(!settingsContent.includes('localStorage.setItem(\'google_flow'), 'localStorage must not store Google credentials');
    assert.ok(!settingsContent.includes('sessionStorage.setItem(\'google_flow'), 'sessionStorage must not store Google credentials');
  });

  it('3. Verifies SettingsPage.jsx connects to googleFlowService and integrates Google Flow tab', () => {
    const settingsPath = path.join(frontendRoot, 'src', 'pages', 'SettingsPage.jsx');
    const content = fs.readFileSync(settingsPath, 'utf-8');

    // Tab definition
    assert.ok(content.includes("id: 'googleFlow'"), 'Google Flow tab must be defined');
    assert.ok(content.includes('Google Flow'), 'Google Flow tab label');

    // Service calls
    assert.ok(content.includes('googleFlowService.getStatus'), 'Calls getStatus');
    assert.ok(content.includes('googleFlowService.connect'), 'Calls connect');
    assert.ok(content.includes('googleFlowService.disconnect'), 'Calls disconnect');
    assert.ok(content.includes('googleFlowService.cancel'), 'Calls cancel');
  });

  it('4. Verifies SettingsPage.jsx implements the 5 required Google Flow UI states', () => {
    const settingsPath = path.join(frontendRoot, 'src', 'pages', 'SettingsPage.jsx');
    const content = fs.readFileSync(settingsPath, 'utf-8');

    // State 1: Disconnected
    assert.ok(content.includes('Connect Google Account'), 'Disconnected state has Connect button');
    assert.ok(content.includes('No Google account connected'), 'Disconnected state indication');

    // State 2: Connecting
    assert.ok(content.includes('Manual Sign-In in Progress'), 'Connecting state header');
    assert.ok(content.includes('Cancel Authentication'), 'Connecting state has Cancel button');

    // State 3: Connected
    assert.ok(content.includes('Disconnect Account'), 'Connected state has Disconnect button');
    assert.ok(content.includes('Connected Account'), 'Connected state displays email');
    assert.ok(content.includes('AES-256-GCM'), 'Mentions AES-256-GCM encryption');

    // State 4: Expired
    assert.ok(content.includes('Session Expired') || content.includes('Google Session Has Expired'), 'Expired state notice');
    assert.ok(content.includes('Reconnect Google Account'), 'Expired state has Reconnect button');

    // State 5: Error
    assert.ok(content.includes('Authentication Did Not Complete') || content.includes('Connection Error'), 'Error state message');
    assert.ok(content.includes('Retry Connection'), 'Error state has Retry button');
  });

  it('5. Verifies controlled interval polling and unmount cleanup in SettingsPage.jsx', () => {
    const settingsPath = path.join(frontendRoot, 'src', 'pages', 'SettingsPage.jsx');
    const content = fs.readFileSync(settingsPath, 'utf-8');

    assert.ok(content.includes('gfPollingTimerRef'), 'Uses ref for polling timer');
    assert.ok(content.includes('clearInterval'), 'Clears interval on unmount or completion');
    assert.ok(content.includes('MAX_POLL_TIME_MS'), 'Enforces maximum timeout for polling');
  });
});
