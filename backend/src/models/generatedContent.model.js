import mongoose from 'mongoose';

/**
 * Generated Learning Content Model
 *
 * Implements prompts/DATABASE_SCHEMA.md §2.I
 * Stores AI-generated Smart Notes, Summaries, Flashcards, MCQs, Viva rubrics,
 * and technical diagrams linked to learning sessions.
 */
const generatedContentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Generated content must belong to an authenticated student.'],
      index: true,
    },
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LearningSession',
      required: [true, 'Generated content must be linked to a learning session.'],
      index: true,
    },
    contentType: {
      type: String,
      enum: {
        values: ['notes', 'summary', 'flashcards', 'mcq', 'viva', 'diagram', 'evaluation'],
        message: '{VALUE} is not a supported learning content type.',
      },
      required: [true, 'Content type is required.'],
      index: true,
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      required: [true, 'Content deliverable payload is required.'],
    },
    sourceReferences: [
      {
        type: String,
        trim: true,
      },
    ],
    metadata: {
      model: { type: String, default: '' },
      provider: { type: String, default: '' },
      tokens: { type: Number, default: 0 },
      generationTimeMs: { type: Number, default: 0 },
    },
  },
  {
    timestamps: true,
  }
);

generatedContentSchema.index({ userId: 1, sessionId: 1, contentType: 1 });

const GeneratedContent = mongoose.model('GeneratedContent', generatedContentSchema);

export default GeneratedContent;

