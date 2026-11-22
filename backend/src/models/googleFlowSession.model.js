import mongoose from 'mongoose';

/**
 * Google Flow Session Model
 *
 * Implements Phase 3: Google Flow Settings, Manual Authentication & Persistent Sessions
 *
 * SECURITY COMPLIANCE (SECURITY.md & phase3.md):
 * 1. Enforces strict per-user ownership and isolation (unique index on userId).
 * 2. Plaintext Google session storage, passwords, and cookies are NEVER stored in MongoDB.
 * 3. Session state is encrypted at rest using AES-256-GCM (encryptedSessionData, encryptionIv, encryptionAuthTag).
 * 4. Encrypted credentials are set to select: false by default to prevent leakage in ordinary queries.
 * 5. Ordinary API responses must NEVER return encryptedSessionData, iv, authTag, or raw cookies.
 */
const googleFlowSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required for Google Flow session'],
      unique: true,
      index: true,
    },
    status: {
      type: String,
      enum: [
        'disconnected',
        'launching_browser',
        'awaiting_manual_login',
        'verifying',
        'connected',
        'launch_failed',
        'authentication_failed',
        'expired',
        'connecting', // legacy compatibility
        'error',      // legacy compatibility
      ],
      default: 'disconnected',
      index: true,
    },
    accountEmail: {
      type: String,
      default: null,
      trim: true,
      lowercase: true,
    },
    encryptedSessionData: {
      type: String,
      default: null,
      select: false,
    },
    encryptionIv: {
      type: String,
      default: null,
      select: false,
    },
    encryptionAuthTag: {
      type: String,
      default: null,
      select: false,
    },
    connectedAt: {
      type: Date,
      default: null,
    },
    lastVerifiedAt: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    lastErrorCode: {
      type: String,
      default: null,
    },
    activeProjectId: {
      type: String,
      default: null,
      trim: true,
    },
    activeProjectName: {
      type: String,
      default: null,
      trim: true,
    },
    activeProjectUrl: {
      type: String,
      default: null,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Strips sensitive encryption fields and returns safe connection status object.
 * @returns {object} Safe JSON representation for frontend presentation
 */
googleFlowSessionSchema.methods.toSafeJSON = function () {
  return {
    status: this.status,
    connected: this.status === 'connected',
    accountEmail: this.accountEmail || null,
    activeProjectId: this.activeProjectId || null,
    activeProjectName: this.activeProjectName || null,
    activeProjectUrl: this.activeProjectUrl || null,
    connectedAt: this.connectedAt || null,
    lastVerifiedAt: this.lastVerifiedAt || null,
    expiresAt: this.expiresAt || null,
    lastErrorCode: this.lastErrorCode || null,
    updatedAt: this.updatedAt || null,
  };
};

export const GoogleFlowSession = mongoose.model('GoogleFlowSession', googleFlowSessionSchema);
export default GoogleFlowSession;
