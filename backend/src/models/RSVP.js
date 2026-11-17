const mongoose = require('mongoose');

const RSVP_STATUSES = ['Pending', 'Accepted', 'Rejected', 'Withdrawn'];

const rsvpSchema = new mongoose.Schema(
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
    status: {
      type: String,
      enum: {
        values: RSVP_STATUSES,
        message: 'RSVP status `{VALUE}` is invalid',
      },
      default: 'Pending',
    },
    appliedAt: {
      type: Date,
      default: Date.now,
    },
    respondedAt: {
      type: Date,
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

// One student can RSVP to an event only once
rsvpSchema.index({ eventId: 1, studentId: 1 }, { unique: true });
rsvpSchema.index({ eventId: 1, status: 1 });
rsvpSchema.index({ studentId: 1 });

const RSVP = mongoose.model('RSVP', rsvpSchema);

module.exports = RSVP;

