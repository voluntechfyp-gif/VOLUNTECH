const mongoose = require('mongoose');

const studentProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID reference is required for StudentProfile'],
      unique: true,
    },
    universityName: {
      type: String,
      required: [true, 'University name is required'],
      trim: true,
      maxlength: [150, 'University name cannot exceed 150 characters'],
    },
    registrationNumber: {
      type: String,
      required: [true, 'Student registration/roll number is required'],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: [50, 'Registration number cannot exceed 50 characters'],
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
      maxlength: [100, 'Department name cannot exceed 100 characters'],
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      maxlength: [100, 'City cannot exceed 100 characters'],
    },
    skillTags: {
      type: [
        {
          type: String,
          trim: true,
          maxlength: [50, 'Skill tag cannot exceed 50 characters'],
        },
      ],
      default: [],
      validate: {
        validator: function (val) {
          return Array.isArray(val) && val.length <= 20;
        },
        message: 'Cannot exceed maximum of 20 skill tags',
      },
    },
    interests: {
      type: [
        {
          type: String,
          trim: true,
          maxlength: [50, 'Interest cannot exceed 50 characters'],
        },
      ],
      default: [],
      validate: {
        validator: function (val) {
          return Array.isArray(val) && val.length <= 15;
        },
        message: 'Cannot exceed maximum of 15 interests',
      },
    },
    totalApprovedHours: {
      type: Number,
      default: 0,
      min: [0, 'Total approved hours cannot be negative'],
    },
    totalPendingHours: {
      type: Number,
      default: 0,
      min: [0, 'Total pending hours cannot be negative'],
    },
    badges: [
      {
        name: {
          type: String,
          enum: ['Bronze', 'Silver', 'Gold'],
          required: true,
        },
        hoursThreshold: {
          type: Number,
          required: true,
        },
        awardedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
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

// Compound and single-field indexes for fast lookups
studentProfileSchema.index({ universityName: 1, department: 1 });
studentProfileSchema.index({ city: 1 });

const StudentProfile = mongoose.model('StudentProfile', studentProfileSchema);

module.exports = StudentProfile;

