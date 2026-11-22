import mongoose from 'mongoose';

/**
 * Image Generation Job Model
 *
 * Implements Phase 4: Google Flow Image Generation Automation & Result Delivery
 * Supports full 11-state generation lifecycle, multi-image delivery,
 * verified file storage metadata, and multi-tenant isolation.
 *
 * SECURITY COMPLIANCE:
 * NEVER stores passwords, cookies, or Google session secrets.
 */
const imageJobSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      default: null,
      index: true,
    },
    prompt: {
      type: String,
      required: [true, 'Image prompt is required'],
      trim: true,
      maxlength: [1000, 'Prompt cannot exceed 1000 characters'],
    },
    status: {
      type: String,
      enum: [
        'ready',
        'preparing',
        'opening_flow',
        'configuring',
        'submitting_prompt',
        'generating',
        'downloading',
        'saving_result',
        'completed',
        'failed',
        'cancelled',
        // Legacy approval / challenge states
        'waiting_browser',
        'login_required',
        'waiting_verification',
        'waiting_approval',
      ],
      default: 'preparing',
      index: true,
    },
    provider: {
      type: String,
      enum: ['google_flow', 'dall-e-3', 'diagram_engine'],
      default: 'google_flow',
    },
    model: {
      type: String,
      default: 'Nano Banana Pro',
    },
    aspectRatio: {
      type: String,
      enum: ['16:9', '4:3', '1:1', '3:4', '9:16'],
      default: '16:9',
    },
    imageCount: {
      type: Number,
      min: 1,
      max: 4,
      default: 1,
    },
    mode: {
      type: String,
      default: 'image',
    },
    agent: {
      type: Boolean,
      default: false,
    },
    // Primary single image URL (backward compatible with Phase 2/3)
    imageUrl: {
      type: String,
      default: null,
    },
    imageFormat: {
      type: String,
      enum: ['png', 'svg', 'webp', 'jpeg', 'jpg', 'mermaid'],
      default: 'png',
    },
    // Multi-image results array for Phase 4
    images: [
      {
        imageId: { type: String, required: true },
        filename: { type: String, required: true },
        localPath: { type: String, required: true },
        url: { type: String, required: true },
        fileSize: { type: Number, default: 0 },
        mimeType: { type: String, default: 'image/png' },
        width: { type: Number, default: null },
        height: { type: Number, default: null },
        downloadedAt: { type: Date, default: Date.now },
      },
    ],
    // Audit log of state transitions for real-time progress feedback
    logs: [
      {
        timestamp: { type: Date, default: Date.now },
        status: { type: String, required: true },
        message: { type: String, required: true },
      },
    ],
    screenshotData: {
      type: String,
      default: null,
    },
    verificationMessage: {
      type: String,
      default: null,
    },
    error: {
      type: String,
      default: null,
    },
    errorCode: {
      type: String,
      default: null,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

imageJobSchema.index({ userId: 1, createdAt: -1 });

export const ImageJob = mongoose.model('ImageJob', imageJobSchema);
export default ImageJob;
