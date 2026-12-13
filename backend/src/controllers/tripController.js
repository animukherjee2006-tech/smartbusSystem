const Schedule = require('../models/Schedule');
const Trip = require('../models/Trip');
const Driver = require('../models/Driver');
const LiveLocation = require('../models/LiveLocation');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getIO } = require('../sockets');

const todayDateString = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const populateTrip = (query) =>
  query
    .populate('scheduleId', 'departureTime arrivalTime fare isActive')
    .populate('busId', 'busNumber registrationNumber busType capacity status')
    .populate({
      path: 'routeId',
      select: 'routeName routeCode source destination distance stops isActive',
      populate: { path: 'stops.stopId', select: 'stopName code latitude longitude address' },
    })
    .populate({
      path: 'driverId',
      select: 'licenseNumber availability userId',
      populate: { path: 'userId', select: 'name phone' },
    });

const matchesRouteStops = (route, sourceQuery, destQuery) => {
  const sQ = sourceQuery.trim().toLowerCase();
  const dQ = destQuery.trim().toLowerCase();

  const routeSourceMatch = route.source.toLowerCase().includes(sQ);
  const routeDestMatch = route.destination.toLowerCase().includes(dQ);
  if (routeSourceMatch && routeDestMatch) return true;

  if (!Array.isArray(route.stops) || route.stops.length === 0) return false;
  let sourceSeq = null;
  let destSeq = null;

  for (const st of route.stops) {
    const name = st.stopId?.stopName?.toLowerCase() || '';
    const code = st.stopId?.code?.toLowerCase() || '';
    if (sourceSeq === null && (name.includes(sQ) || code === sQ)) {
      sourceSeq = st.sequence;
    }
    if (name.includes(dQ) || code === dQ) {
      if (sourceSeq !== null && st.sequence > sourceSeq) {
        destSeq = st.sequence;
      }
    }
  }

  return sourceSeq !== null && destSeq !== null && sourceSeq < destSeq;
};

const searchTrips = asyncHandler(async (req, res) => {
  const { source, destination, date } = req.query;
  const journeyDate = date || todayDateString();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(journeyDate)) {
    throw new ApiError(400, 'Invalid journey date format. Use YYYY-MM-DD.');
  }

  const schedules = await Schedule.find({ isActive: true })
    .populate('busId', 'busNumber registrationNumber busType capacity status')
    .populate({
      path: 'routeId',
      select: 'routeName routeCode source destination distance stops isActive',
      populate: { path: 'stops.stopId', select: 'stopName code latitude longitude address' },
    })
    .populate({
      path: 'driverId',
      select: 'licenseNumber availability userId',
      populate: { path: 'userId', select: 'name phone' },
    })
    .sort({ departureTime: 1 });

  const matchingSchedules = schedules.filter((sch) => {
    if (!sch.busId || sch.busId.status !== 'active') return false;
    if (!sch.routeId || !sch.routeId.isActive) return false;
    if (!sch.driverId) return false;
    if (source && destination) {
      return matchesRouteStops(sch.routeId, source, destination);
    }
    if (source) {
      const sQ = source.trim().toLowerCase();
      return (
        sch.routeId.source.toLowerCase().includes(sQ) ||
        sch.routeId.stops.some((st) => st.stopId?.stopName?.toLowerCase().includes(sQ))
      );
    }
    if (destination) {
      const dQ = destination.trim().toLowerCase();
      return (
        sch.routeId.destination.toLowerCase().includes(dQ) ||
        sch.routeId.stops.some((st) => st.stopId?.stopName?.toLowerCase().includes(dQ))
      );
    }
    return true;
  });

  const trips = [];
  for (const sch of matchingSchedules) {
    const trip = await Trip.findOneAndUpdate(
      { scheduleId: sch._id, journeyDate },
      {
        $setOnInsert: {
          scheduleId: sch._id,
          busId: sch.busId._id,
          driverId: sch.driverId._id,
          routeId: sch.routeId._id,
          journeyDate,
          status: 'scheduled',
          bookedSeats: [],
        },
      },
      { upsert: true, returnDocument: 'after' }
    );

    if (trip.status === 'cancelled') continue;

    const capacity = sch.busId.capacity;
    const availableSeats = Math.max(0, capacity - trip.bookedSeats.length);

    trips.push({
      _id: trip._id,
      journeyDate: trip.journeyDate,
      status: trip.status,
      bookedSeats: trip.bookedSeats,
      availableSeats,
      capacity,
      fare: sch.fare,
      departureTime: sch.departureTime,
      arrivalTime: sch.arrivalTime,
      bus: sch.busId,
      route: sch.routeId,
      driver: sch.driverId,
      scheduleId: sch._id,
    });
  }

  res.status(200).json({
    success: true,
    journeyDate,
    count: trips.length,
    trips,
  });
});

const getTripById = asyncHandler(async (req, res) => {
  const trip = await populateTrip(Trip.findById(req.params.id));
  if (!trip) throw new ApiError(404, 'Trip not found');

  const liveLocation = await LiveLocation.findOne({ tripId: trip._id });

  res.status(200).json({
    success: true,
    trip: {
      ...trip.toObject(),
      availableSeats: Math.max(0, (trip.busId?.capacity || 40) - trip.bookedSeats.length),
      liveLocation: liveLocation || null,
    },
  });
});

const getDriverTrips = asyncHandler(async (req, res) => {
  const driver = await Driver.findOne({ userId: req.user._id });
  if (!driver) throw new ApiError(404, 'Driver profile not found');

  const today = todayDateString();
  const activeSchedules = await Schedule.find({ driverId: driver._id, isActive: true });

  for (const sch of activeSchedules) {
    await Trip.findOneAndUpdate(
      { scheduleId: sch._id, journeyDate: today },
      {
        $setOnInsert: {
          scheduleId: sch._id,
          busId: sch.busId,
          driverId: sch.driverId,
          routeId: sch.routeId,
          journeyDate: today,
          status: 'scheduled',
          bookedSeats: [],
        },
      },
      { upsert: true, returnDocument: 'after' }
    );
  }

  const trips = await populateTrip(
    Trip.find({ driverId: driver._id, journeyDate: { $gte: today } })
  ).sort({ journeyDate: 1 });

  res.status(200).json({
    success: true,
    count: trips.length,
    trips,
  });
});

const startTrip = asyncHandler(async (req, res) => {
  const driver = await Driver.findOne({ userId: req.user._id });
  if (!driver) throw new ApiError(404, 'Driver profile not found');

  const trip = await Trip.findById(req.params.id);
  if (!trip) throw new ApiError(404, 'Trip not found');

  if (!trip.driverId.equals(driver._id)) {
    throw new ApiError(403, 'You are not assigned to this trip');
  }

  if (trip.status === 'completed' || trip.status === 'cancelled') {
    throw new ApiError(400, `Cannot start a ${trip.status} trip`);
  }

  trip.status = 'in-progress';
  trip.startedAt = trip.startedAt || new Date();
  await trip.save();

  driver.availability = 'on-trip';
  await driver.save();

  const io = getIO();
  if (io) {
    io.to(`trip:${trip._id}`).emit('trip:status', { tripId: trip._id, status: trip.status });
  }

  const populated = await populateTrip(Trip.findById(trip._id));
  res.status(200).json({
    success: true,
    message: 'Trip started',
    trip: populated,
  });
});

const endTrip = asyncHandler(async (req, res) => {
  const driver = await Driver.findOne({ userId: req.user._id });
  if (!driver) throw new ApiError(404, 'Driver profile not found');

  const trip = await Trip.findById(req.params.id);
  if (!trip) throw new ApiError(404, 'Trip not found');

  if (!trip.driverId.equals(driver._id)) {
    throw new ApiError(403, 'You are not assigned to this trip');
  }

  if (trip.status !== 'in-progress') {
    throw new ApiError(400, 'Only an in-progress trip can be ended');
  }

  trip.status = 'completed';
  trip.endedAt = new Date();
  await trip.save();

  driver.availability = 'available';
  await driver.save();

  const io = getIO();
  if (io) {
    io.to(`trip:${trip._id}`).emit('trip:status', { tripId: trip._id, status: trip.status });
  }

  const populated = await populateTrip(Trip.findById(trip._id));
  res.status(200).json({
    success: true,
    message: 'Trip completed',
    trip: populated,
  });
});

module.exports = {
  searchTrips,
  getTripById,
  getDriverTrips,
  startTrip,
  endTrip,
};
