const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    bookingReference: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
    },
    verificationToken: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    passengerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
      index: true,
    },
    seats: {
      type: [Number],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one seat must be selected',
      },
    },
    seatCount: {
      type: Number,
      required: true,
      min: 1,
    },
    baseFare: {
      type: Number,
      required: true,
      min: 0,
    },
    totalFare: {
      type: Number,
      required: true,
      min: 0,
    },
    bookingStatus: {
      type: String,
      enum: ['PENDING', 'CONFIRMED', 'FAILED', 'CANCELLED'],
      default: 'PENDING',
      index: true,
    },
    qrCodeDataUrl: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

bookingSchema.index({ passengerId: 1, createdAt: -1 });

module.exports = mongoose.model('Booking', bookingSchema);
