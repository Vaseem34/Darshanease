const mongoose = require('mongoose');

const templeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Temple name is required'],
      trim: true,
      minlength: [3, 'Temple name must be at least 3 characters'],
      maxlength: [150, 'Temple name cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Temple description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    location: {
      type: String,
      required: [true, 'Temple location is required'],
      trim: true,
      minlength: [2, 'Location must be at least 2 characters'],
      maxlength: [200, 'Location cannot exceed 200 characters'],
    },
    timings: {
      type: String,
      required: [true, 'Operating timings are required'],
      trim: true,
      maxlength: [150, 'Timings cannot exceed 150 characters'],
    },
    images: {
      type: [String],
      default: [],
    },
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Temple organizer is required'],
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Index on organizer for organizer dashboard queries & text index on name/location for search
templeSchema.index({ organizer: 1 });
templeSchema.index({ name: 'text', location: 'text' });

module.exports = mongoose.model('Temple', templeSchema);
