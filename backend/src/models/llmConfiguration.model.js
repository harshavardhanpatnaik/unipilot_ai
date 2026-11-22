import mongoose from 'mongoose';
import { PROVIDER_IDS } from '../constants/llmProviders.js';

const encryptionMetadataSchema = new mongoose.Schema(
  {
    iv: {
      type: String,
      required: [true, 'Initialization vector (IV) is required.'],
    },
    authTag: {
      type: String,
      required: [true, 'GCM authentication tag is required.'],
    },
    algorithm: {
      type: String,
      default: 'aes-256-gcm',
    },
  },
  { _id: false }
);

const llmConfigurationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID reference is mandatory.'],
      index: true,
    },
    providerId: {
      type: String,
      required: [true, 'Provider ID is required.'],
      enum: {
        values: PROVIDER_IDS,
        message: 'Provider must be one of: {VALUES}',
      },
      trim: true,
    },
    selectedModel: {
      type: String,
      required: [true, 'Selected model is required.'],
      trim: true,
    },
    encryptedApiKey: {
      type: String,
      required: [true, 'Encrypted API key is required.'],
      select: true, // Only selected when needed; stripped in serialization
    },
    encryptionMetadata: {
      type: encryptionMetadataSchema,
      required: [true, 'Encryption metadata is required.'],
    },
    keyHint: {
      type: String,
      required: [true, 'Masked key hint is required.'],
      trim: true,
    },
    connectionStatus: {
      type: String,
      enum: ['configured', 'verified', 'failed', 'untested'],
      default: 'configured',
    },
    lastTestedAt: {
      type: Date,
      default: null,
    },
    lastError: {
      type: String,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        // SECURITY (prompts/SECURITY.md §2):
        // Strip encryptedApiKey and encryptionMetadata so secrets never enter API payloads
        delete ret.encryptedApiKey;
        delete ret.encryptionMetadata;
        delete ret.__v;
        ret.id = ret._id.toString();
        delete ret._id;
        ret.isConfigured = true;
        return ret;
      },
    },
  }
);

// Compound unique index ensuring one configuration per provider per student
llmConfigurationSchema.index({ userId: 1, providerId: 1 }, { unique: true });
llmConfigurationSchema.index({ userId: 1, isActive: 1 });

/**
 * Returns safe JSON representation of LLM configuration.
 */
llmConfigurationSchema.methods.toSafeJSON = function () {
  const obj = this.toJSON();
  return obj;
};

export const LLMConfiguration = mongoose.model('LLMConfiguration', llmConfigurationSchema);
export default LLMConfiguration;

