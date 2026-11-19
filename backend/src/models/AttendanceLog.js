const mongoose = require('mongoose');

const attendanceLogSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'Event reference is required'],
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Student reference is required'],
    },
    checkInAt: {
      type: Date,
      default: null,
    },
    checkOutAt: {
      type: Date,
      default: null,
    },
    verifiedHours: {
      type: Number,
      default: 0,
      min: [0, 'Verified hours cannot be negative'],
    },
    status: {
      type: String,
      enum: ['CheckedIn', 'CheckedOut'],
      default: 'CheckedIn',
    },
    method: {
      type: String,
      enum: ['qr_totp', 'manual_override'],
      default: 'qr_totp',
    },
    approvalStatus: {
      type: String,
      enum: ['Pending', 'Approved', 'Disputed'],
      default: 'Pending',
    },
    disputeReason: {
      type: String,
      default: null,
      trim: true,
      maxlength: [500, 'Dispute reason cannot exceed 500 characters'],
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    checkInLocation: {
      latitude: { type: Number },
      longitude: { type: Number },
      accuracy: { type: Number },
      distanceMeters: { type: Number },
    },
    checkOutLocation: {
      latitude: { type: Number },
      longitude: { type: Number },
      accuracy: { type: Number },
      distanceMeters: { type: Number },
    },
    manualOverrideReason: {
      type: String,
      default: null,
      trim: true,
      maxlength: [500, 'Reason cannot exceed 500 characters'],
    },
    overriddenBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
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

// One attendance record per student per event (idempotency)
attendanceLogSchema.index({ eventId: 1, studentId: 1 }, { unique: true });
attendanceLogSchema.index({ eventId: 1 });
attendanceLogSchema.index({ studentId: 1 });
attendanceLogSchema.index({ method: 1 });
attendanceLogSchema.index({ approvalStatus: 1 });
attendanceLogSchema.index({ eventId: 1, approvalStatus: 1 });

const AttendanceLog = mongoose.model('AttendanceLog', attendanceLogSchema);

module.exports = AttendanceLog;
