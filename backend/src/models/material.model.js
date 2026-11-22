import mongoose from 'mongoose';

/**
 * Uploaded Material Model
 *
 * Implements prompts/DATABASE_SCHEMA.md §2.E
 * Manages uploaded syllabus documents, previous question papers (PYQs), and study notes.
 */
const materialSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Material must belong to an authenticated student.'],
      index: true,
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: [true, 'Material must be associated with a subject.'],
      index: true,
    },
    originalFilename: {
      type: String,
      required: [true, 'Original filename is required.'],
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
      enum: {
        values: ['syllabus', 'pyq', 'notes', 'other'],
        message: '{VALUE} is not a supported academic material type.',
      },
      required: [true, 'Material file type (syllabus, pyq, notes) is required.'],
      index: true,
    },
    mimeType: {
      type: String,
      trim: true,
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
    metadata: {
      pageCount: { type: Number, default: 1 },
      wordCount: { type: Number, default: 0 },
      examYear: { type: String, trim: true, default: '' },
      term: { type: String, trim: true, default: '' },
      sections: [
        {
          title: { type: String, trim: true },
          page: { type: Number, default: 1 },
          text: { type: String, default: '' },
        },
      ],
    },
    processingStatus: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'completed',
      index: true,
    },
    processingError: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

materialSchema.index({ userId: 1, subjectId: 1, fileType: 1 });

const Material = mongoose.model('Material', materialSchema);

export default Material;

