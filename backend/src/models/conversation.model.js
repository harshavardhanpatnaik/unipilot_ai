import mongoose from 'mongoose';

/**
 * Academic Conversation Model
 *
 * Implements prompts/AI_AGENT_DESIGN.md & ERROR_03 Part G
 * Stores conversational threads, grounded citations, contextual bindings,
 * and student feedback with strict user tenancy.
 */
const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['user', 'assistant', 'system'],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    citations: [
      {
        filename: { type: String, default: '' },
        pageOrSlide: { type: String, default: '' },
        snippet: { type: String, default: '' },
      },
    ],
    imageJobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ImageJob',
      default: null,
    },
    imageUrl: {
      type: String,
      default: null,
    },
    feedback: {
      type: String,
      enum: ['helpful', 'unhelpful', null],
      default: null,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const conversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Conversation title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
      default: 'New Academic Conversation',
    },
    contextType: {
      type: String,
      enum: ['general', 'subject', 'session', 'material'],
      default: 'general',
      index: true,
    },
    contextId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    contextTitle: {
      type: String,
      default: 'General Academic',
      trim: true,
    },
    messages: [messageSchema],
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

conversationSchema.index({ userId: 1, updatedAt: -1 });

export const Conversation = mongoose.model('Conversation', conversationSchema);
export default Conversation;

