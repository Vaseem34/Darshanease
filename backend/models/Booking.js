const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    devotee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Devotee reference is required'],
    },
    temple: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Temple',
      required: [true, 'Temple reference is required'],
    },
    darshanService: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DarshanService',
      required: [true, 'Darshan service reference is required'],
    },
    devoteeName: {
      type: String,
      required: [true, 'Devotee name is required'],
      trim: true,
      maxlength: [100, 'Devotee name cannot exceed 100 characters'],
    },
    phone: {
      type: String,
      required: [true, 'Contact phone is required'],
      trim: true,
      maxlength: [20, 'Phone number cannot exceed 20 characters'],
    },
    email: {
      type: String,
      required: [true, 'Contact email is required'],
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    visitDate: {
      type: Date,
      required: [true, 'Visit date is required'],
    },
    quantity: {
      type: Number,
      required: [true, 'Ticket quantity is required'],
      min: [1, 'Minimum 1 ticket is required'],
      max: [20, 'Maximum 20 tickets allowed per booking'],
    },
    pricePerTicket: {
      type: Number,
      required: true,
      min: 0,
    },
    convenienceCharge: {
      type: Number,
      required: true,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    bookingId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['Confirmed', 'Cancelled', 'Completed'],
      default: 'Confirmed',
    },
    paymentStatus: {
      type: String,
      enum: ['Paid', 'Pending', 'Refunded'],
      default: 'Paid',
    },
    paymentMethod: {
      type: String,
      default: 'Razorpay',
      trim: true,
    },
    razorpayOrderId: {
      type: String,
      default: '',
      trim: true,
    },
    razorpayPaymentId: {
      type: String,
      default: '',
      trim: true,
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

// Indexes on devotee and temple for fast dashboard and history lookups (bookingId has unique index above)
bookingSchema.index({ devotee: 1, createdAt: -1 });
bookingSchema.index({ temple: 1, createdAt: -1 });

module.exports = mongoose.model('Booking', bookingSchema);
