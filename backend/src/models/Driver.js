const mongoose = require('mongoose');

const driverSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      unique: true,
    },
    licenseNumber: {
      type: String,
      required: [true, 'License number is required'],
      trim: true,
      uppercase: true,
      unique: true,
    },
    assignedBus: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bus',
      default: null,
    },
    availability: {
      type: String,
      enum: ['available', 'on-trip', 'off-duty'],
      default: 'available',
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Driver', driverSchema);
