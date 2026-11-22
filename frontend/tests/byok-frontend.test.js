import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');

describe('Phase 4 Frontend BYOK Service & Settings Integration Suite', () => {
  it('1. Verifies frontend llm.service.js exists and exports expected methods', () => {
    const servicePath = path.join(frontendRoot, 'src', 'services', 'llm.service.js');
    assert.ok(fs.existsSync(servicePath), 'llm.service.js must exist');
    const content = fs.readFileSync(servicePath, 'utf-8');

    assert.ok(content.includes('export async function getSupportedProviders'));
    assert.ok(content.includes('export async function getProviderModels'));
    assert.ok(content.includes('export async function getUserConfigs'));
    assert.ok(content.includes('export async function saveUserConfig'));
    assert.ok(content.includes('export async function deleteUserConfig'));
    assert.ok(content.includes('export async function setActiveConfig'));
    assert.ok(content.includes('export async function testConnection'));
  });

  it('2. Enforces security: No localStorage or sessionStorage used for BYOK keys in frontend', () => {
    const servicePath = path.join(frontendRoot, 'src', 'services', 'llm.service.js');
    const serviceContent = fs.readFileSync(servicePath, 'utf-8');
    assert.ok(!serviceContent.includes('localStorage.setItem'), 'localStorage must not be used');
    assert.ok(!serviceContent.includes('sessionStorage.setItem'), 'sessionStorage must not be used');

    const settingsPath = path.join(frontendRoot, 'src', 'pages', 'SettingsPage.jsx');
    const settingsContent = fs.readFileSync(settingsPath, 'utf-8');
    assert.ok(!settingsContent.includes('localStorage.setItem'), 'localStorage must not be used in SettingsPage');
    assert.ok(!settingsContent.includes('sessionStorage.setItem'), 'sessionStorage must not be used in SettingsPage');
  });

  it('3. Verifies SettingsPage.jsx connects to llmService and contains provider configuration controls', () => {
    const settingsPath = path.join(frontendRoot, 'src', 'pages', 'SettingsPage.jsx');
    const content = fs.readFileSync(settingsPath, 'utf-8');

    assert.ok(content.includes('llmService.getSupportedProviders'), 'Calls getSupportedProviders');
    assert.ok(content.includes('llmService.getUserConfigs'), 'Calls getUserConfigs');
    assert.ok(content.includes('llmService.saveUserConfig'), 'Calls saveUserConfig');
    assert.ok(content.includes('llmService.testConnection'), 'Calls testConnection');
    assert.ok(content.includes('llmService.deleteUserConfig'), 'Calls deleteUserConfig');
    assert.ok(content.includes('AES-256-GCM'), 'References AES-256-GCM security');
  });
});

