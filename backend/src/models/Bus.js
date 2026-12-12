const mongoose = require('mongoose');

const busSchema = new mongoose.Schema(
  {
    busNumber: {
      type: String,
      required: [true, 'Bus number is required'],
      trim: true,
      uppercase: true,
      unique: true,
    },
    registrationNumber: {
      type: String,
      required: [true, 'Registration number is required'],
      trim: true,
      uppercase: true,
      unique: true,
    },
    busType: {
      type: String,
      enum: ['AC', 'Non-AC', 'Volvo', 'Mini', 'Electric'],
      required: [true, 'Bus type is required'],
      default: 'Non-AC',
    },
    capacity: {
      type: Number,
      required: [true, 'Seating capacity is required'],
      min: [10, 'Capacity must be at least 10'],
      max: [80, 'Capacity cannot exceed 80'],
      default: 40,
    },
    status: {
      type: String,
      enum: ['active', 'maintenance', 'inactive'],
      default: 'active',
      index: true,
    },
    assignedRoute: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Bus', busSchema);
