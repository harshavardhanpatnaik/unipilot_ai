import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');

describe('User Interaction & Academic Assistant Frontend Suite (ERROR_03)', () => {
  it('1. Verifies conversation.service.js exports all conversation and image job methods', () => {
    const servicePath = path.join(frontendRoot, 'src', 'services', 'conversation.service.js');
    assert.ok(fs.existsSync(servicePath), 'conversation.service.js must exist');
    const content = fs.readFileSync(servicePath, 'utf-8');

    assert.ok(content.includes('export async function createConversation'));
    assert.ok(content.includes('export async function getUserConversations'));
    assert.ok(content.includes('export async function getConversation'));
    assert.ok(content.includes('export async function renameConversation'));
    assert.ok(content.includes('export async function deleteConversation'));
    assert.ok(content.includes('export async function clearConversation'));
    assert.ok(content.includes('export async function sendMessage'));
    assert.ok(content.includes('export async function updateMessageFeedback'));
    assert.ok(content.includes('export async function createImageJob'));
    assert.ok(content.includes('export async function getImageJob'));
    assert.ok(content.includes('export async function approveImageJob'));
    assert.ok(content.includes('export async function cancelImageJob'));
  });

  it('2. Verifies UserInteractionPage.jsx implements the complete academic assistant workspace', () => {
    const pagePath = path.join(frontendRoot, 'src', 'pages', 'UserInteractionPage.jsx');
    assert.ok(fs.existsSync(pagePath), 'UserInteractionPage.jsx must exist');
    const content = fs.readFileSync(pagePath, 'utf-8');

    // Conversation management
    assert.ok(content.includes('handleNewConversation'));
    assert.ok(content.includes('handleSendMessage'));
    assert.ok(content.includes('handleRename'));
    assert.ok(content.includes('handleDeleteConversation'));
    assert.ok(content.includes('handleClearMessages'));
    assert.ok(content.includes('handleFeedback'));

    // Grounded Citations & Academic Context
    assert.ok(content.includes('contextType'));
    assert.ok(content.includes('Sources Grounded'));
    assert.ok(content.includes('citations'));

    // Human-in-the-Loop 2FA Image Approval Card
    assert.ok(content.includes('activeImageJob'));
    assert.ok(content.includes('handleApproveImage'));
    assert.ok(content.includes('handleCancelImage'));
    assert.ok(content.includes('waiting_approval'));
    assert.ok(content.includes('screenshotData'));
  });

  it('3. Verifies MermaidViewer.jsx visual flowchart component exists and implements zoom, fullscreen, and copy', () => {
    const componentPath = path.join(frontendRoot, 'src', 'components', 'MermaidViewer.jsx');
    assert.ok(fs.existsSync(componentPath), 'MermaidViewer.jsx must exist');
    const content = fs.readFileSync(componentPath, 'utf-8');

    assert.ok(content.includes('handleZoomIn'));
    assert.ok(content.includes('handleZoomOut'));
    assert.ok(content.includes('handleResetZoom'));
    assert.ok(content.includes('isFullscreen'));
    assert.ok(content.includes('handleCopy'));
    assert.ok(content.includes('viewMode'));
  });

  it('4. Verifies navigation integration in AppRoutes, Sidebar, and Dashboard', () => {
    const routesPath = path.join(frontendRoot, 'src', 'routes', 'AppRoutes.jsx');
    const routesContent = fs.readFileSync(routesPath, 'utf-8');
    assert.ok(routesContent.includes('path="user-interaction"'));
    assert.ok(routesContent.includes('UserInteractionPage'));

    const sidebarPath = path.join(frontendRoot, 'src', 'layouts', 'Sidebar.jsx');
    const sidebarContent = fs.readFileSync(sidebarPath, 'utf-8');
    assert.ok(sidebarContent.includes('/user-interaction'));
    assert.ok(sidebarContent.includes('AI Academic Assistant'));

    const dashboardPath = path.join(frontendRoot, 'src', 'pages', 'DashboardPage.jsx');
    const dashboardContent = fs.readFileSync(dashboardPath, 'utf-8');
    assert.ok(dashboardContent.includes('/user-interaction'));
    assert.ok(dashboardContent.includes('AI Academic Assistant'));
  });
});

