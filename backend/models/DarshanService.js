const mongoose = require('mongoose');

const darshanServiceSchema = new mongoose.Schema(
  {
    temple: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Temple',
      required: [true, 'Temple reference is required'],
    },
    category: {
      type: String,
      enum: {
        values: ['Normal', 'VIP'],
        message: 'Category must be either Normal or VIP',
      },
      required: [true, 'Darshan category is required'],
    },
    price: {
      type: Number,
      required: [true, 'Ticket price is required'],
      min: [0, 'Price cannot be negative'],
    },
    description: {
      type: String,
      required: [true, 'Service description is required'],
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    isActive: {
      type: Boolean,
      default: true,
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

// Compound unique index ensures one Normal and one VIP service configuration per temple
darshanServiceSchema.index({ temple: 1, category: 1 }, { unique: true });

module.exports = mongoose.model('DarshanService', darshanServiceSchema);
