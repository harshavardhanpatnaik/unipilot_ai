import mongoose from 'mongoose';

/**
 * Assessment Model
 *
 * Implements prompts/DATABASE_SCHEMA.md §2.J & §2.K
 * Stores diagnostic MCQs, student submissions, evaluation scores,
 * weak topic detection, and revision recommendations.
 */
const questionSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
    },
    question: {
      type: String,
      required: true,
      trim: true,
    },
    options: [
      {
        type: String,
        required: true,
        trim: true,
      },
    ],
    correctOptionIndex: {
      type: Number,
      required: true,
      min: 0,
      max: 3,
    },
    explanation: {
      type: String,
      default: '',
    },
    topic: {
      type: String,
      trim: true,
      default: '',
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      default: 'Medium',
    },
  },
  { _id: true }
);

const submissionSchema = new mongoose.Schema(
  {
    questionId: {
      type: String,
      required: true,
    },
    selectedOptionIndex: {
      type: Number,
      min: 0,
      max: 3,
      default: null,
    },
    isCorrect: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const assessmentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Assessment must belong to an authenticated student.'],
      index: true,
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      default: null,
      index: true,
    },
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LearningSession',
      default: null,
      index: true,
    },
    studyPlanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudyPlan',
      default: null,
      index: true,
    },
    title: {
      type: String,
      trim: true,
      default: 'Diagnostic Practice Quiz',
    },
    topic: {
      type: String,
      trim: true,
      default: 'Comprehensive Subject Review',
    },
    questions: [questionSchema],
    submissions: [submissionSchema],
    score: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    totalQuestions: {
      type: Number,
      default: 0,
    },
    correctCount: {
      type: Number,
      default: 0,
    },
    weakTopics: [
      {
        type: String,
        trim: true,
      },
    ],
    revisionRecommendations: [
      {
        type: String,
        trim: true,
      },
    ],
    status: {
      type: String,
      enum: ['generated', 'submitted', 'evaluated'],
      default: 'generated',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

assessmentSchema.index({ userId: 1, subjectId: 1, status: 1 });

const Assessment = mongoose.model('Assessment', assessmentSchema);

export default Assessment;

