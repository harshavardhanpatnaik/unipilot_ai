import logger from '../../utils/logger.js';

/**
 * Google Flow Project Management Service
 *
 * Implements Google Flow Automation Fix:
 * - Deterministic Project Reuse (reusing existing projects instead of creating new ones).
 * - Extracts and validates project IDs from URLs and DOM elements.
 * - Manages direct navigation to configured existing projects.
 * - Handles graceful fallback if a stored project becomes unavailable.
 * - Detects and dismisses introductory modals when present.
 */

export const GOOGLE_FLOW_URL = 'https://flow.google.com/';

export const SELECTORS = {
  // Project list & card selectors
  PROJECT_CARD_LINKS: [
    'a[aria-label="Open project"]',
    'a[href^="/project/"]',
    'a[href*="/project/"]',
  ],
  PROJECT_CARD_CONTAINERS: [
    '[role="listitem"]',
    '.project-card',
    'mat-card',
  ],
  // Navigation & Project buttons (only when explicitly requested, never during normal generation)
  NEW_PROJECT_BUTTON: [
    'button:has-text("New project")',
    'button:has-text("New Project")',
    'button:has-text("Create Project")',
    'button[aria-label*="New Project"]',
    'a[aria-label*="New Project"]',
    'button:has-text("Create with Google Flow")',
  ],
  // Popups & onboarding dialogs
  INTRO_POPUP_DISMISS: [
    'button:has-text("Get started")',
    'button:has-text("Get Started")',
    'button:has-text("Got it")',
    'button:has-text("Dismiss")',
    'button[aria-label="Close"]',
    'button[aria-label="Dismiss"]',
  ],
  // Workspace ready indicators
  WORKSPACE_CONTAINER: [
    'div[aria-label="What do you want to create?"]',
    '[data-testid="flow-workspace"]',
    '.flow-canvas',
    'main',
    '#main-content',
    'textarea',
  ],
};

export const PROJECT_ID_REGEX = /^[a-zA-Z0-9_-]{8,64}$/;

/**
 * Validates whether a given string is a syntactically valid Google Flow project ID.
 * @param {string} projectId
 * @returns {boolean}
 */
export function isValidProjectId(projectId) {
  if (!projectId || typeof projectId !== 'string') return false;
  return PROJECT_ID_REGEX.test(projectId.trim());
}

/**
 * Extracts a project ID from a Google Flow URL or path.
 * Examples:
 * - "https://flow.google.com/project/2c848cd9-1589-490c-b130-8eec99099b84" -> "2c848cd9-1589-490c-b130-8eec99099b84"
 * - "/project/2c848cd9-1589-490c-b130-8eec99099b84" -> "2c848cd9-1589-490c-b130-8eec99099b84"
 * @param {string} urlOrPath
 * @returns {string|null}
 */
export function extractProjectIdFromUrl(urlOrPath) {
  if (!urlOrPath || typeof urlOrPath !== 'string') return null;
  const match = urlOrPath.match(/\/project\/([a-zA-Z0-9_-]+)/);
  if (match && match[1] && isValidProjectId(match[1])) {
    return match[1];
  }
  return null;
}

/**
 * Builds the canonical Google Flow URL for a specific project.
 * @param {string} projectId
 * @returns {string}
 */
export function buildProjectUrl(projectId) {
  if (!isValidProjectId(projectId)) {
    throw new Error(`Invalid Google Flow project ID: ${projectId}`);
  }
  return `https://flow.google.com/project/${projectId.trim()}`;
}

/**
 * Validates whether the browser is on Google Flow or redirected to login.
 * Preserves exact return shape { isGoogleFlow: boolean, isLoginRequired: boolean }
 * for backward compatibility with Phase 4 test assertions.
 * @param {string} currentUrl
 * @returns {{ isGoogleFlow: boolean, isLoginRequired: boolean }}
 */
export function checkUrlState(currentUrl) {
  if (!currentUrl) return { isGoogleFlow: false, isLoginRequired: false };

  if (currentUrl.includes('accounts.google.com')) {
    return { isGoogleFlow: false, isLoginRequired: true };
  }

  if (currentUrl.includes('flow.google.com') || currentUrl.includes('labs.google/flow')) {
    return { isGoogleFlow: true, isLoginRequired: false };
  }

  return { isGoogleFlow: false, isLoginRequired: false };
}

/**
 * Checks detailed project workspace URL state.
 * @param {string} currentUrl
 * @returns {{ isGoogleFlow: boolean, isLoginRequired: boolean, isProjectWorkspace: boolean, projectId: string|null }}
 */
export function checkProjectUrlState(currentUrl) {
  const base = checkUrlState(currentUrl);
  const projectId = extractProjectIdFromUrl(currentUrl);
  return {
    ...base,
    isProjectWorkspace: base.isGoogleFlow && Boolean(projectId),
    projectId,
  };
}

export default {
  GOOGLE_FLOW_URL,
  SELECTORS,
  PROJECT_ID_REGEX,
  isValidProjectId,
  extractProjectIdFromUrl,
  buildProjectUrl,
  checkUrlState,
};
