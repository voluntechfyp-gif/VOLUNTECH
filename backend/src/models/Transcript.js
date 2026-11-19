const mongoose = require('mongoose');

const transcriptSchema = new mongoose.Schema(
  {
    trackingId: {
      type: String,
      required: [true, 'Tracking ID is required'],
      unique: true,
      index: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Student ID reference is required'],
      index: true,
    },
    studentProfileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudentProfile',
      required: [true, 'Student profile reference is required'],
    },
    studentName: {
      type: String,
      required: true,
    },
    universityName: {
      type: String,
      required: true,
    },
    registrationNumber: {
      type: String,
      required: true,
    },
    department: {
      type: String,
      required: true,
    },
    totalApprovedHours: {
      type: Number,
      required: true,
      min: [0, 'Total approved hours cannot be negative'],
    },
    badges: [
      {
        name: { type: String },
        hoursThreshold: { type: Number },
        awardedAt: { type: Date },
      },
    ],
    verifiedEvents: [
      {
        eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
        title: { type: String },
        organizationName: { type: String },
        hoursAwarded: { type: Number },
        completedAt: { type: Date },
      },
    ],
    hmacSignature: {
      type: String,
      required: [true, 'HMAC digital signature is required'],
    },
    issuedAt: {
      type: Date,
      default: Date.now,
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

transcriptSchema.index({ trackingId: 1 });
transcriptSchema.index({ studentId: 1, createdAt: -1 });

const Transcript = mongoose.model('Transcript', transcriptSchema);

module.exports = Transcript;
