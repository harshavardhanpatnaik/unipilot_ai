import { SystemMessage, HumanMessage } from '@langchain/core/messages';
import { PROMPT_TEMPLATES } from './promptTemplates.js';
import AppError from '../../utils/AppError.js';

/**
 * Prompt Manager Utility
 * Safely constructs grounded academic prompts and formats LangChain messages.
 */

/**
 * Interpolates variables into a template string.
 * @param {string} template
 * @param {Record<string, any>} variables
 * @param {Object} [options]
 * @param {boolean} [options.strict=false] - When true, throws if any placeholder in template is missing from variables
 * @returns {string}
 */
export function formatPrompt(template, variables = {}, { strict = false } = {}) {
  if (!template || typeof template !== 'string') {
    throw AppError.internal('Invalid prompt template provided.');
  }

  if (strict) {
    const matches = [...template.matchAll(/\{([a-zA-Z0-9_]+)\}/g)];
    for (const match of matches) {
      const key = match[1];
      if (!(key in variables)) {
        throw AppError.badRequest(`Missing required prompt parameter: "${key}".`);
      }
    }
  }

  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key) => {
    if (key in variables) {
      const val = variables[key];
      return typeof val === 'object' ? JSON.stringify(val) : String(val);
    }
    return match;
  });
}

/**
 * Builds standard LangChain message array with SystemMessage and HumanMessage.
 * @param {string} templateOrKey - Template key name or raw template string
 * @param {Record<string, any>} variables - Template variables
 * @param {string} [customSystemPrompt] - Optional override for system persona
 * @returns {Array<SystemMessage|HumanMessage>}
 */
export function createPromptMessages(templateOrKey, variables = {}, customSystemPrompt = null) {
  let template = PROMPT_TEMPLATES[templateOrKey];
  if (!template && typeof templateOrKey === 'string') {
    template = templateOrKey;
  }

  if (!template) {
    throw AppError.badRequest(`Unknown prompt template: "${templateOrKey}".`);
  }

  const systemText = customSystemPrompt || PROMPT_TEMPLATES.ACADEMIC_SYSTEM_PROMPT;
  const userText = formatPrompt(template, variables);

  return [new SystemMessage(systemText), new HumanMessage(userText)];
}

export default {
  formatPrompt,
  createPromptMessages,
};
