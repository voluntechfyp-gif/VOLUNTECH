const mongoose = require('mongoose');

const skillTagSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Skill tag name is required'],
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: [50, 'Skill tag name cannot exceed 50 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      maxlength: [50, 'Category cannot exceed 50 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [200, 'Description cannot exceed 200 characters'],
      default: '',
    },
    isActive: {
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

skillTagSchema.index({ category: 1 });
skillTagSchema.index({ isActive: 1 });

const SkillTag = mongoose.model('SkillTag', skillTagSchema);

module.exports = SkillTag;

