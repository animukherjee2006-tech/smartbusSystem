const mongoose = require('mongoose');

const stopSchema = new mongoose.Schema(
  {
    stopName: {
      type: String,
      required: [true, 'Stop name is required'],
      trim: true,
      unique: true,
    },
    code: {
      type: String,
      required: [true, 'Stop code is required'],
      trim: true,
      uppercase: true,
      unique: true,
    },
    latitude: {
      type: Number,
      required: [true, 'Latitude is required'],
      min: [-90, 'Invalid latitude'],
      max: [90, 'Invalid latitude'],
    },
    longitude: {
      type: Number,
      required: [true, 'Longitude is required'],
      min: [-180, 'Invalid longitude'],
      max: [180, 'Invalid longitude'],
    },
    address: {
      type: String,
      trim: true,
      default: 'Durgapur, West Bengal',
    },
  },
  { timestamps: true }
);

stopSchema.index({ stopName: 'text', code: 'text' });

module.exports = mongoose.model('Stop', stopSchema);
