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

const AttendanceLog = mongoose.model('AttendanceLog', attendanceLogSchema);

module.exports = AttendanceLog;
