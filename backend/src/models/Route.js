const mongoose = require('mongoose');

const routeStopSchema = new mongoose.Schema(
  {
    stopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Stop',
      required: true,
    },
    sequence: {
      type: Number,
      required: true,
      min: 1,
    },
    distanceFromStart: {
      type: Number,
      default: 0,
      min: 0,
    },
    estimatedMinutes: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { _id: false }
);

const routeSchema = new mongoose.Schema(
  {
    routeName: {
      type: String,
      required: [true, 'Route name is required'],
      trim: true,
      unique: true,
    },
    routeCode: {
      type: String,
      required: [true, 'Route code is required'],
      trim: true,
      uppercase: true,
      unique: true,
    },
    source: {
      type: String,
      required: [true, 'Source is required'],
      trim: true,
      index: true,
    },
    destination: {
      type: String,
      required: [true, 'Destination is required'],
      trim: true,
      index: true,
    },
    stops: {
      type: [routeStopSchema],
      default: [],
    },
    distance: {
      type: Number,
      required: [true, 'Approximate route distance (km) is required'],
      min: [0.5, 'Distance must be positive'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

routeSchema.index({ source: 1, destination: 1 });

module.exports = mongoose.model('Route', routeSchema);
