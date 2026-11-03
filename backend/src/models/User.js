const mongoose = require('mongoose');

const ROLES = ['Student', 'NGO', 'UniversityAdmin', 'SystemAdmin'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'User full name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,})+$/,
        'Please provide a valid email address',
      ],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false, // Never return password hash in regular queries
    },
    role: {
      type: String,
      required: [true, 'User role is required'],
      enum: {
        values: ROLES,
        message: 'Role `{VALUE}` is invalid. Must be one of: Student, NGO, UniversityAdmin, SystemAdmin',
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isSuspended: {
      type: Boolean,
      default: false,
    },
    refreshTokenHash: {
      type: String,
      select: false, // Never return refreshToken hash in queries
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: function (doc, ret) {
        delete ret.passwordHash;
        delete ret.refreshTokenHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Indexes
userSchema.index({ role: 1 });
userSchema.index({ isActive: 1, isSuspended: 1 });

const User = mongoose.model('User', userSchema);

module.exports = User;

