const { body } = require('express-validator');
const LiveLocation = require('../models/LiveLocation');
const Trip = require('../models/Trip');
const Driver = require('../models/Driver');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getIO } = require('../sockets');

const updateLocationValidator = [
  body('tripId').isMongoId().withMessage('Valid trip ID is required'),
  body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude is required'),
  body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude is required'),
  body('speed').optional({ nullable: true }).isFloat({ min: 0 }).withMessage('Invalid speed'),
];

const updateLiveLocation = asyncHandler(async (req, res) => {
  const { tripId, latitude, longitude, speed } = req.body;

  const driver = await Driver.findOne({ userId: req.user._id });
  if (!driver) throw new ApiError(404, 'Driver profile not found');

  const trip = await Trip.findById(tripId);
  if (!trip) throw new ApiError(404, 'Trip not found');

  if (!trip.driverId.equals(driver._id)) {
    throw new ApiError(403, 'You are not assigned to this trip');
  }

  if (trip.status !== 'in-progress') {
    throw new ApiError(400, 'Start the trip before sharing live GPS location');
  }

  const location = await LiveLocation.findOneAndUpdate(
    { tripId: trip._id },
    {
      $set: {
        busId: trip.busId,
        tripId: trip._id,
        driverId: driver._id,
        latitude: Number(latitude),
        longitude: Number(longitude),
        speed: speed !== undefined && speed !== null ? Number(speed) : null,
        updatedAt: new Date(),
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  const io = getIO();
  if (io) {
    const payload = {
      tripId: String(trip._id),
      busId: String(trip.busId),
      latitude: location.latitude,
      longitude: location.longitude,
      speed: location.speed,
      updatedAt: location.updatedAt,
    };
    io.to(`trip:${trip._id}`).emit('location:update', payload);
    io.to(`bus:${trip.busId}`).emit('location:update', payload);
  }

  res.status(200).json({
    success: true,
    location,
  });
});

const getTripLocation = asyncHandler(async (req, res) => {
  const trip = await Trip.findById(req.params.tripId);
  if (!trip) throw new ApiError(404, 'Trip not found');

  if (trip.status !== 'in-progress') {
    return res.status(200).json({
      success: true,
      location: null,
      message: 'Live GPS location is only available when the trip is in progress',
    });
  }

  const location = await LiveLocation.findOne({ tripId: trip._id });
  res.status(200).json({
    success: true,
    location: location || null,
  });
});

const getActiveLocations = asyncHandler(async (req, res) => {
  const activeTrips = await Trip.find({ status: 'in-progress' }).select('_id');
  const tripIds = activeTrips.map((t) => t._id);

  const locations = await LiveLocation.find({ tripId: { $in: tripIds } })
    .populate('busId', 'busNumber busType')
    .populate({
      path: 'tripId',
      select: 'journeyDate status routeId',
      populate: { path: 'routeId', select: 'routeName routeCode source destination' },
    });

  res.status(200).json({ success: true, count: locations.length, locations });
});

module.exports = {
  updateLocationValidator,
  updateLiveLocation,
  getTripLocation,
  getActiveLocations,
};
