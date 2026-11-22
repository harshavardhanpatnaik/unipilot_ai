import mongoose from 'mongoose';

/**
 * Learning Session Model
 *
 * Implements prompts/DATABASE_SCHEMA.md §2.H
 * Manages multi-file lecture sessions (audio, video, PDF, PPT/PPTX, notes).
 */
const sessionMaterialSchema = new mongoose.Schema(
  {
    originalFilename: {
      type: String,
      required: true,
      trim: true,
    },
    storedFilename: {
      type: String,
      trim: true,
      default: '',
    },
    storagePath: {
      type: String,
      trim: true,
      default: '',
    },
    fileType: {
      type: String,
      enum: ['audio', 'video', 'pdf', 'ppt', 'pptx', 'notes', 'recording'],
      required: true,
    },
    mimeType: {
      type: String,
      default: 'text/plain',
    },
    fileSize: {
      type: Number,
      default: 0,
    },
    extractedText: {
      type: String,
      default: '',
    },
    segments: [
      {
        text: { type: String, default: '' },
        start: { type: Number, default: 0 },
        end: { type: Number, default: 0 },
        page: { type: Number, default: 1 },
        slide: { type: Number, default: 1 },
      },
    ],
    metadata: {
      durationSeconds: { type: Number, default: 0 },
      pageCount: { type: Number, default: 0 },
      slideCount: { type: Number, default: 0 },
      wordCount: { type: Number, default: 0 },
      sampleRate: { type: Number },
      resolution: { type: String, default: '' },
    },
    processingStatus: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'completed',
    },
    processingError: {
      type: String,
      default: '',
    },
  },
  { _id: true, timestamps: true }
);

const learningSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Learning session must belong to an authenticated student.'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Session title is required.'],
      trim: true,
      maxlength: [150, 'Session title cannot exceed 150 characters.'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters.'],
      default: '',
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      default: null,
      index: true,
    },
    materials: [sessionMaterialSchema],
    status: {
      type: String,
      enum: ['created', 'processing', 'ready', 'failed'],
      default: 'created',
      index: true,
    },
    overallProgress: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

learningSessionSchema.index({ userId: 1, createdAt: -1 });
learningSessionSchema.index({ userId: 1, status: 1 });

const LearningSession = mongoose.model('LearningSession', learningSessionSchema);

export default LearningSession;

