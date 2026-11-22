import mongoose from 'mongoose';

/**
 * Subject Model
 *
 * Implements prompts/DATABASE_SCHEMA.md §2.C
 * User-isolated academic course/subject representation.
 */
const subjectSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Subject must belong to an authenticated student.'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Subject name is required.'],
      trim: true,
      maxlength: [120, 'Subject name cannot exceed 120 characters.'],
    },
    code: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: [30, 'Course code cannot exceed 30 characters.'],
      default: '',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters.'],
      default: '',
    },
    examDate: {
      type: Date,
      default: null,
    },
    dailyStudyHours: {
      type: Number,
      min: [0.5, 'Daily study hours must be at least 0.5.'],
      max: [24, 'Daily study hours cannot exceed 24.'],
      default: 3,
    },
    targetGrade: {
      type: String,
      trim: true,
      default: '',
    },
    semester: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['active', 'archived', 'completed'],
      default: 'active',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for user queries
subjectSchema.index({ userId: 1, name: 1 });
subjectSchema.index({ userId: 1, status: 1 });

const Subject = mongoose.model('Subject', subjectSchema);

export default Subject;

