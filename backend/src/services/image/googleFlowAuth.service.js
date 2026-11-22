import { spawn, execFile } from 'child_process';
import path from 'path';
import os from 'os';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { promisify } from 'util';
import GoogleFlowSession from '../../models/googleFlowSession.model.js';
import { encryptData, decryptData } from '../../utils/encryption.js';
import AppError from '../../utils/AppError.js';
import logger from '../../utils/logger.js';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const NATIVE_SCRIPT_PATH = path.resolve(__dirname, '../../automation/google_flow_native.py');
const LEGACY_AUTH_SCRIPT_PATH = path.resolve(__dirname, '../../automation/google_flow_auth.py');

// In-memory registry of active authentication processes: userId -> { process, startedAt }
const activeAuthProcesses = new Map();

/**
 * Detects the available Python executable (prefers 'py', then 'python', then 'python3').
 * @returns {string} Executable command
 */
function resolvePythonCommand() {
  if (process.platform === 'win32') {
    return 'py';
  }
  return 'python3';
}

/**
 * Resolves the dedicated per-user Chrome profile directory.
 * Stored safely in ~/.unipilot/profiles/<userId>
 * Completely isolated from the student's personal Chrome profile.
 *
 * @param {string} userId - Authenticated student ID
 * @returns {string} Absolute path to dedicated profile directory
 */
export function getUserProfileDir(userId) {
  if (!userId) {
    throw AppError.badRequest('User ID is required to resolve profile directory.');
  }
  return path.join(os.homedir(), '.unipilot', 'profiles', userId.toString());
}

/**
 * Executes a native launcher action via Python helper.
 *
 * @param {string} action - 'launch' | 'verify' | 'cleanup' | 'find-chrome' | 'terminate' | 'is-running'
 * @param {string} [profileDir] - Dedicated profile directory path
 * @param {string} [entryUrl] - Navigation URL
 * @returns {Promise<object>} Parsed JSON result
 */
async function runNativeLauncher(action, profileDir = null, entryUrl = null) {
  const pythonCmd = resolvePythonCommand();
  const args = [NATIVE_SCRIPT_PATH, '--action', action];
  if (profileDir) {
    args.push('--profile-dir', profileDir);
  }
  if (entryUrl) {
    args.push('--entry-url', entryUrl);
  }

  try {
    const { stdout } = await execFileAsync(pythonCmd, args);
    return JSON.parse(stdout.trim());
  } catch (err) {
    logger.error(`[GoogleFlowNative] Action "${action}" failed: ${err.message}`);
    throw AppError.internal(`Native Chrome operation failed: ${err.message}`);
  }
}

/**
 * Retrieves the safe Google Flow connection status for the authenticated student.
 * Never returns encrypted session state, raw cookies, or encryption metadata.
 * Automatically synchronizes with the dedicated profile directory on disk across application restarts.
 *
 * @param {string} userId - Authenticated student ID
 * @returns {Promise<object>} Safe session information
 */
export async function getSessionStatus(userId) {
  if (!userId) {
    throw AppError.badRequest('User ID is required to retrieve Google Flow status.');
  }

  const profileDir = getUserProfileDir(userId);
  const profileExists = fs.existsSync(profileDir);

  let session = await GoogleFlowSession.findOne({ userId });
  if (!session) {
    session = new GoogleFlowSession({ userId });
  }

  // If already connected in DB, confirm profile directory is still present on disk and genuinely authenticated
  if (session.status === 'connected') {
    if (!profileExists) {
      session.status = 'disconnected';
      session.lastErrorCode = 'PROFILE_DIR_MISSING';
      await session.save();
      return session.toSafeJSON();
    }
    try {
      const verifyResult = await runNativeLauncher('verify', profileDir);
      if (!verifyResult.authenticated) {
        session.status = 'disconnected';
        session.lastErrorCode = verifyResult.reason || 'NOT_AUTHENTICATED';
        await session.save();
      } else if (verifyResult.accountEmail && verifyResult.accountEmail !== session.accountEmail) {
        session.accountEmail = verifyResult.accountEmail;
        await session.save();
      }
    } catch (err) {
      // non-fatal
    }
    return session.toSafeJSON();
  }

  // If not connected in DB, but profile directory exists on disk:
  // Automatically verify whether valid credentials exist in the profile across restarts!
  if (profileExists) {
    try {
      const verifyResult = await runNativeLauncher('verify', profileDir);
      if (verifyResult.authenticated) {
        session.status = 'connected';
        session.accountEmail = verifyResult.accountEmail || session.accountEmail || 'Google User Session';
        session.connectedAt = session.connectedAt || new Date();
        session.lastVerifiedAt = new Date();
        session.lastErrorCode = null;
        await session.save();
        logger.info(`[GoogleFlowAuth] Automatically synchronized connected session from disk profile for student ${userId}`);
        return session.toSafeJSON();
      } else if (verifyResult.reason === 'COOKIES_EXPIRED') {
        session.status = 'expired';
        session.lastErrorCode = 'COOKIES_EXPIRED';
        await session.save();
      } else if (session.status === 'awaiting_manual_login') {
        // Non-destructively check whether the browser is still running.
        // Never terminate here: getSessionStatus is a safe read operation.
        try {
          const runningCheck = await runNativeLauncher('is-running', profileDir);
          if (!runningCheck.running) {
            session.status = 'disconnected';
            session.lastErrorCode = null;
            await session.save();
          }
        } catch {
          // Preserve awaiting_manual_login across transient launcher errors
        }
      }
    } catch (err) {
      logger.warn(`[GoogleFlowAuth] Profile auto-synchronization notice for ${userId}: ${err.message}`);
    }
  } else if (session.status !== 'disconnected') {
    session.status = 'disconnected';
    await session.save();
  }

  return session.toSafeJSON();
}

/**
 * Initiates the Google Flow authentication workflow using Approach 4:
 * Launches the user's authentic installed Google Chrome natively with a dedicated,
 * sandboxed user-data-dir. No Playwright or automation flags are attached.
 *
 * Transitions status through: 'launching_browser' -> 'awaiting_manual_login' (or 'launch_failed')
 *
 * @param {string} userId - Authenticated student ID
 * @param {object} [options={}] - Optional parameters (e.g. entryUrl)
 * @returns {Promise<object>} Current session status
 */
export async function startConnection(userId, options = {}) {
  if (!userId) {
    throw AppError.badRequest('User ID is required to start Google Flow connection.');
  }

  const profileDir = getUserProfileDir(userId);
  const entryUrl = options.entryUrl || 'https://flow.google.com';

  logger.info(`[GoogleFlowAuth] Launching native Google Chrome for student ${userId} with isolated profile: ${profileDir}`);

  // Find or create session record and record 'launching_browser'
  let session = await GoogleFlowSession.findOne({ userId });
  if (!session) {
    session = new GoogleFlowSession({ userId });
  }
  session.status = 'launching_browser';
  session.lastErrorCode = null;
  await session.save();

  try {
    // Launch genuine installed Google Chrome without automation flags
    const launchResult = await runNativeLauncher('launch', profileDir, entryUrl);

    if (!launchResult.success) {
      session.status = 'launch_failed';
      session.lastErrorCode = launchResult.error || 'LAUNCH_FAILED';
      await session.save();
      throw AppError.internal(launchResult.message || 'Failed to launch Google Chrome on your computer.');
    }

    session.status = 'awaiting_manual_login';
    session.lastErrorCode = null;
    await session.save();

    return session.toSafeJSON();
  } catch (err) {
    if (session.status !== 'launch_failed') {
      session.status = 'launch_failed';
      session.lastErrorCode = err.message || 'LAUNCH_FAILED';
      await session.save();
    }
    throw err;
  }
}

/**
 * Reliably verifies whether the student completed Google sign-in by inspecting
 * the dedicated profile's SQLite Cookies database for genuine Google session cookies.
 * Does NOT mark as connected if cookies are missing or expired.
 *
 * @param {string} userId - Authenticated student ID
 * @returns {Promise<{ authenticated: boolean, session: object, message?: string }>}
 */
export async function verifySession(userId) {
  if (!userId) {
    throw AppError.badRequest('User ID is required to verify session.');
  }

  const profileDir = getUserProfileDir(userId);

  let session = await GoogleFlowSession.findOne({ userId });
  if (!session) {
    session = new GoogleFlowSession({ userId });
  }

  const verifyResult = await runNativeLauncher('verify', profileDir);

  if (verifyResult.authenticated) {
    session.status = 'connected';
    session.accountEmail = verifyResult.accountEmail || session.accountEmail || 'Google User Session';
    session.connectedAt = session.connectedAt || new Date();
    session.lastVerifiedAt = new Date();
    session.lastErrorCode = null;
    await session.save();

    logger.info(`[GoogleFlowAuth] Verified authentic Google session for student ${userId} (${session.accountEmail})`);

    return {
      authenticated: true,
      message: 'Google Flow session successfully verified and connected.',
      session: session.toSafeJSON(),
    };
  } else if (verifyResult.reason === 'COOKIES_EXPIRED') {
    session.status = 'expired';
    session.lastErrorCode = 'COOKIES_EXPIRED';
    await session.save();

    return {
      authenticated: false,
      reason: 'COOKIES_EXPIRED',
      message: verifyResult.message || 'Google session cookies have expired. Please reconnect.',
      session: session.toSafeJSON(),
    };
  } else {
    // Keep in awaiting_manual_login state while user is actively completing sign-in
    if (['awaiting_manual_login', 'launching_browser', 'verifying', 'connecting'].includes(session.status)) {
      session.status = 'awaiting_manual_login';
      session.lastErrorCode = verifyResult.reason || 'AWAITING_LOGIN';
      await session.save();
    }

    return {
      authenticated: false,
      reason: verifyResult.reason,
      message: verifyResult.message || 'Google sign-in has not been completed in the Chrome window yet.',
      session: session.toSafeJSON(),
    };
  }
}

/**
 * Cancels an in-progress authentication process.
 * Explicitly terminates the UniPilot Chrome browser window and sets status to 'disconnected'.
 *
 * @param {string} userId - Authenticated student ID
 * @returns {Promise<object>} Safe session information
 */
export async function cancelConnection(userId) {
  if (!userId) {
    throw AppError.badRequest('User ID is required to cancel connection.');
  }

  const profileDir = getUserProfileDir(userId);

  // Terminate UniPilot-launched Chrome browser process
  try {
    await runNativeLauncher('terminate', profileDir);
  } catch (err) {
    logger.warn(`[GoogleFlowAuth] Terminate warning during cancel for user ${userId}: ${err.message}`);
  }

  const session = await GoogleFlowSession.findOneAndUpdate(
    { userId },
    {
      status: 'disconnected',
      lastErrorCode: 'USER_CANCELLED',
    },
    { new: true, upsert: true }
  );

  return session.toSafeJSON();
}

/**
 * Disconnects the student's Google Flow session.
 * Safely terminates the browser, deletes the dedicated profile directory from disk,
 * and resets database state.
 *
 * @param {string} userId - Authenticated student ID
 * @returns {Promise<object>} Safe disconnected status confirmation
 */
export async function disconnectSession(userId) {
  if (!userId) {
    throw AppError.badRequest('User ID is required to disconnect.');
  }

  const profileDir = getUserProfileDir(userId);

  // Clean up dedicated profile directory from disk (also terminates browser)
  try {
    await runNativeLauncher('cleanup', profileDir);
  } catch (err) {
    logger.warn(`[GoogleFlowAuth] Cleanup warning for user ${userId}: ${err.message}`);
  }

  await GoogleFlowSession.findOneAndUpdate(
    { userId },
    {
      status: 'disconnected',
      accountEmail: null,
      encryptedSessionData: null,
      encryptionIv: null,
      encryptionAuthTag: null,
      connectedAt: null,
      lastVerifiedAt: null,
      expiresAt: null,
      lastErrorCode: null,
    },
    { upsert: true }
  );

  logger.info(`[GoogleFlowAuth] Student ${userId} disconnected Google Flow. Profile wiped.`);

  return {
    status: 'disconnected',
    connected: false,
    accountEmail: null,
    connectedAt: null,
    lastVerifiedAt: null,
  };
}

/**
 * Retrieves and decrypts the student's stored session data if encrypted in DB.
 * Backwards-compatible utility for encrypted storage state representations.
 *
 * @param {string} userId - Authenticated student ID
 * @returns {Promise<object|null>} Decrypted session data object or null
 */
export async function getDecryptedSessionData(userId) {
  if (!userId) {
    throw AppError.badRequest('User ID is required.');
  }

  const session = await GoogleFlowSession.findOne({ userId })
    .select('+encryptedSessionData +encryptionIv +encryptionAuthTag');

  if (!session || session.status !== 'connected' || !session.encryptedSessionData) {
    return null;
  }

  const decrypted = decryptData(
    session.encryptedSessionData,
    session.encryptionIv,
    session.encryptionAuthTag
  );

  return JSON.parse(decrypted);
}

/**
 * Marks a session as expired if verification indicates invalidation.
 *
 * @param {string} userId - Authenticated student ID
 * @param {string} [reason='SESSION_EXPIRED'] - Safe error code
 */
export async function markSessionExpired(userId, reason = 'SESSION_EXPIRED') {
  if (!userId) return;

  await GoogleFlowSession.findOneAndUpdate(
    { userId },
    {
      status: 'expired',
      lastErrorCode: reason,
      lastVerifiedAt: new Date(),
    }
  );
}

export default {
  getUserProfileDir,
  getSessionStatus,
  startConnection,
  verifySession,
  getDecryptedSessionData,
  cancelConnection,
  disconnectSession,
  markSessionExpired,
};
