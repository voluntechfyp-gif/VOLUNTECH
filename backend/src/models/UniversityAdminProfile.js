const mongoose = require('mongoose');

const universityAdminProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID reference is required for UniversityAdminProfile'],
      unique: true,
    },
    universityName: {
      type: String,
      required: [true, 'University name is required'],
      trim: true,
      maxlength: [150, 'University name cannot exceed 150 characters'],
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
      maxlength: [100, 'Department name cannot exceed 100 characters'],
    },
    designation: {
      type: String,
      required: [true, 'Designation is required (e.g., Dean, Focal Person, Coordinator)'],
      trim: true,
      maxlength: [100, 'Designation cannot exceed 100 characters'],
    },
    contactEmail: {
      type: String,
      required: [true, 'Official university contact email is required'],
      trim: true,
      lowercase: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,})+$/,
        'Please provide a valid official contact email address',
      ],
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      maxlength: [100, 'City cannot exceed 100 characters'],
    },
    canBatchApprove: {
      type: Boolean,
      default: true,
    },
    canExportReports: {
      type: Boolean,
      default: true,
    },
    canResolveDisputes: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: function (doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Indexes
universityAdminProfileSchema.index({ universityName: 1 });
universityAdminProfileSchema.index({ city: 1 });

const UniversityAdminProfile = mongoose.model(
  'UniversityAdminProfile',
  universityAdminProfileSchema
);

module.exports = UniversityAdminProfile;

