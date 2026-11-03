const mongoose = require('mongoose');

const VERIFICATION_STATUSES = ['Pending', 'Approved', 'Rejected'];

const ngoProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID reference is required for NGOProfile'],
      unique: true,
    },
    organizationName: {
      type: String,
      required: [true, 'Organization name is required'],
      trim: true,
      maxlength: [150, 'Organization name cannot exceed 150 characters'],
    },
    registrationNumber: {
      type: String,
      required: [true, 'NGO official registration number is required'],
      unique: true,
      trim: true,
      maxlength: [100, 'Registration number cannot exceed 100 characters'],
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      maxlength: [100, 'City cannot exceed 100 characters'],
    },
    contactEmail: {
      type: String,
      required: [true, 'Official contact email is required'],
      trim: true,
      lowercase: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,})+$/,
        'Please provide a valid contact email address',
      ],
    },
    verificationStatus: {
      type: String,
      enum: {
        values: VERIFICATION_STATUSES,
        message: 'Verification status `{VALUE}` is invalid. Must be Pending, Approved, or Rejected',
      },
      default: 'Pending',
    },
    regDocUrl: {
      type: String,
      trim: true,
      default: null,
    },
    website: {
      type: String,
      trim: true,
      default: null,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1500, 'Description cannot exceed 1500 characters'],
      default: '',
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

// Indexes for administrative search and query performance
ngoProfileSchema.index({ verificationStatus: 1 });
ngoProfileSchema.index({ city: 1 });
ngoProfileSchema.index({ organizationName: 1 });

const NGOProfile = mongoose.model('NGOProfile', ngoProfileSchema);

module.exports = NGOProfile;

