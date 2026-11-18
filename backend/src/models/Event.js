const mongoose = require('mongoose');

const EVENT_STATUSES = ['Draft', 'Published', 'Cancelled', 'Completed'];

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    ngoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'NGO reference is required'],
    },
    ngoProfileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'NGOProfile',
      required: [true, 'NGO profile reference is required'],
    },
    skillTags: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'SkillTag',
      },
    ],
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: [true, 'Coordinates are required'],
      },
      address: {
        type: String,
        trim: true,
        maxlength: [300, 'Address cannot exceed 300 characters'],
      },
      city: {
        type: String,
        trim: true,
        maxlength: [100, 'City cannot exceed 100 characters'],
      },
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
    },
    maxVolunteers: {
      type: Number,
      required: [true, 'Max volunteers count is required'],
      min: [1, 'Must allow at least 1 volunteer'],
    },
    currentVolunteers: {
      type: Number,
      default: 0,
      min: [0, 'Current volunteers cannot be negative'],
    },
    status: {
      type: String,
      enum: {
        values: EVENT_STATUSES,
        message: 'Status `{VALUE}` is invalid. Must be Draft, Published, Cancelled, or Completed',
      },
      default: 'Published',
    },
    hoursAwarded: {
      type: Number,
      default: 0,
      min: [0, 'Hours cannot be negative'],
    },
    totpSecret: {
      type: String,
      select: false, // Never expose the TOTP secret in regular queries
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

// GeoJSON 2dsphere index for location-based queries
eventSchema.index({ 'location': '2dsphere' });
eventSchema.index({ status: 1, startDate: 1 });
eventSchema.index({ ngoId: 1 });
eventSchema.index({ skillTags: 1 });
eventSchema.index({ createdAt: -1 }); // cursor pagination

// Validate endDate > startDate
eventSchema.pre('validate', function (next) {
  if (this.endDate && this.startDate && this.endDate <= this.startDate) {
    this.invalidate('endDate', 'End date must be after start date');
  }
  next();
});

const Event = mongoose.model('Event', eventSchema);

module.exports = Event;

