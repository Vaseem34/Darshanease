const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: [true, 'Booking reference is required'],
    },
    temple: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Temple',
      required: [true, 'Temple reference is required'],
    },
    devotee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Devotee reference is required'],
    },
    reviewerLabel: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    rating: {
      type: Number,
      required: [true, 'Overall rating is required'],
      min: [1, 'Rating must be between 1 and 5'],
      max: [5, 'Rating must be between 1 and 5'],
    },
    queueExperience: {
      type: Number,
      default: 5,
      min: [1, 'Queue rating must be between 1 and 5'],
      max: [5, 'Queue rating must be between 1 and 5'],
    },
    comment: {
      type: String,
      required: [true, 'Feedback comment is required'],
      trim: true,
      minlength: [3, 'Comment must be at least 3 characters'],
      maxlength: [800, 'Comment cannot exceed 800 characters'],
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

feedbackSchema.index({ booking: 1 }, { unique: true });
feedbackSchema.index({ temple: 1, createdAt: -1 });
feedbackSchema.index({ devotee: 1 });

module.exports = mongoose.model('Feedback', feedbackSchema);
