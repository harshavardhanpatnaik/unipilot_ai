import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Student name is required.'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters.'],
      maxlength: [60, 'Name must not exceed 60 characters.'],
    },
    email: {
      type: String,
      required: [true, 'Student email is required.'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [emailRegex, 'Please provide a valid email address.'],
      index: true,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required.'],
      select: false, // Never return password hash in queries unless explicitly requested
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'suspended'],
      default: 'active',
      index: true,
    },
    tokenVersion: {
      type: Number,
      default: 0,
      min: 0,
    },
    imageInstructions: {
      type: String,
      default: '',
      trim: true,
      maxlength: [1500, 'Image instructions cannot exceed 1500 characters.'],
    },
    imagePreferencesHistory: [
      {
        feedbackText: { type: String, default: '' },
        satisfied: { type: Boolean, default: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true, // Automatically manages createdAt and updatedAt
  }
);

/**
 * Compares candidate password against stored bcrypt hash.
 * @param {string} candidatePassword
 * @returns {Promise<boolean>}
 */
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.passwordHash) {
    return false;
  }
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

/**
 * Returns safe user representation omitting credentials and internal fields.
 * @returns {object}
 */
userSchema.methods.toSafeJSON = function () {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    status: this.status,
    imageInstructions: this.imageInstructions || '',
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

/**
 * Hashes password using bcrypt with salt rounds 12.
 * @param {string} password
 * @returns {Promise<string>}
 */
userSchema.statics.hashPassword = async function (password) {
  return bcrypt.hash(password, 12);
};

export const User = mongoose.model('User', userSchema);
export default User;

