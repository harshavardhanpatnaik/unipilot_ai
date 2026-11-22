/**
 * Safe Structured Logger with Secret Redaction
 * Prevents leakage of credentials, tokens, or encryption keys in accordance with prompts/SECURITY.md.
 */

const SENSITIVE_KEY_PATTERNS = [
  /password/i,
  /secret/i,
  /apikey/i,
  /api_key/i,
  /token/i,
  /authorization/i,
  /encryption/i,
  /cookie/i,
  /credentials/i,
  /privatekey/i,
  /private_key/i,
];

/**
 * Recursively redacts sensitive keys from objects or arrays.
 * @param {any} target - Any value to sanitize
 * @returns {any} Sanitized value
 */
export function redactSensitiveData(target) {
  if (target === null || target === undefined) {
    return target;
  }

  if (typeof target === 'string') {
    // Redact Bearer tokens if present in plain strings
    return target.replace(/(Bearer\s+)[A-Za-z0-9._~+/-]+=*/gi, '$1[REDACTED]');
  }

  if (Array.isArray(target)) {
    return target.map(item => redactSensitiveData(item));
  }

  if (typeof target === 'object') {
    const sanitized = {};
    for (const [key, value] of Object.entries(target)) {
      const isSensitive = SENSITIVE_KEY_PATTERNS.some(pattern => pattern.test(key));
      if (isSensitive) {
        sanitized[key] = '[REDACTED]';
      } else if (typeof value === 'object' && value !== null) {
        sanitized[key] = redactSensitiveData(value);
      } else {
        sanitized[key] = value;
      }
    }
    return sanitized;
  }

  return target;
}

function formatMessage(level, message, meta = null) {
  const timestamp = new Date().toISOString();
  let metaStr = '';

  if (meta) {
    try {
      const sanitizedMeta = redactSensitiveData(meta);
      metaStr = ` ${JSON.stringify(sanitizedMeta)}`;
    } catch {
      metaStr = ' [Unserializable Metadata]';
    }
  }

  return `[${timestamp}] [${level}] ${message}${metaStr}`;
}

export const logger = {
  info(message, meta = null) {
    console.log(formatMessage('INFO', message, meta));
  },

  warn(message, meta = null) {
    console.warn(formatMessage('WARN', message, meta));
  },

  error(message, errorOrMeta = null) {
    if (errorOrMeta instanceof Error) {
      const errorMeta = {
        name: errorOrMeta.name,
        message: errorOrMeta.message,
        code: errorOrMeta.code,
        stack: process.env.NODE_ENV !== 'production' ? errorOrMeta.stack : undefined,
      };
      console.error(formatMessage('ERROR', message, errorMeta));
    } else {
      console.error(formatMessage('ERROR', message, errorOrMeta));
    }
  },

  debug(message, meta = null) {
    if (process.env.NODE_ENV === 'development') {
      console.debug(formatMessage('DEBUG', message, meta));
    }
  },

  redact: redactSensitiveData,
};

export default logger;

