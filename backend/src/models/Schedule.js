const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema(
  {
    busId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bus',
      required: [true, 'Bus is required'],
      index: true,
    },
    routeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      required: [true, 'Route is required'],
      index: true,
    },
    driverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Driver',
      required: [true, 'Driver is required'],
      index: true,
    },
    departureTime: {
      type: String,
      required: [true, 'Departure time is required'],
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Departure time must be HH:MM (24-hour)'],
    },
    arrivalTime: {
      type: String,
      required: [true, 'Arrival time is required'],
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Arrival time must be HH:MM (24-hour)'],
    },
    fare: {
      type: Number,
      required: [true, 'Ticket fare is required'],
      min: [1, 'Fare must be at least 1'],
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

scheduleSchema.index({ routeId: 1, departureTime: 1 });

module.exports = mongoose.model('Schedule', scheduleSchema);
