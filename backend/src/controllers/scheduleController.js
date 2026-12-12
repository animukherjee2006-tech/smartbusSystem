const Schedule = require('../models/Schedule');
const Bus = require('../models/Bus');
const Route = require('../models/Route');
const Driver = require('../models/Driver');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const populateSchedule = (query) =>
  query
    .populate('busId', 'busNumber registrationNumber busType capacity status')
    .populate({
      path: 'routeId',
      select: 'routeName routeCode source destination distance stops isActive',
      populate: { path: 'stops.stopId', select: 'stopName code latitude longitude address' },
    })
    .populate({
      path: 'driverId',
      select: 'licenseNumber availability userId',
      populate: { path: 'userId', select: 'name phone email' },
    });

const listSchedules = asyncHandler(async (req, res) => {
  const { activeOnly, routeId, busId } = req.query;
  const filter = {};
  if (activeOnly === 'true') filter.isActive = true;
  if (routeId) filter.routeId = routeId;
  if (busId) filter.busId = busId;

  const schedules = await populateSchedule(Schedule.find(filter)).sort({ departureTime: 1 });
  res.status(200).json({ success: true, count: schedules.length, schedules });
});

const createSchedule = asyncHandler(async (req, res) => {
  const { busId, routeId, driverId, departureTime, arrivalTime, fare, isActive } = req.body;

  const [bus, route, driver] = await Promise.all([
    Bus.findById(busId),
    Route.findById(routeId),
    Driver.findById(driverId),
  ]);

  if (!bus) throw new ApiError(404, 'Selected bus not found');
  if (!route) throw new ApiError(404, 'Selected route not found');
  if (!driver) throw new ApiError(404, 'Selected driver not found');

  const schedule = await Schedule.create({
    busId,
    routeId,
    driverId,
    departureTime,
    arrivalTime,
    fare: Number(fare),
    isActive: isActive !== undefined ? Boolean(isActive) : true,
  });

  const populated = await populateSchedule(Schedule.findById(schedule._id));
  res.status(201).json({
    success: true,
    message: 'Schedule created successfully',
    schedule: populated,
  });
});

const updateSchedule = asyncHandler(async (req, res) => {
  const schedule = await Schedule.findById(req.params.id);
  if (!schedule) throw new ApiError(404, 'Schedule not found');

  const { busId, routeId, driverId, departureTime, arrivalTime, fare, isActive } = req.body;
  if (busId) {
    const bus = await Bus.findById(busId);
    if (!bus) throw new ApiError(404, 'Selected bus not found');
    schedule.busId = busId;
  }
  if (routeId) {
    const route = await Route.findById(routeId);
    if (!route) throw new ApiError(404, 'Selected route not found');
    schedule.routeId = routeId;
  }
  if (driverId) {
    const driver = await Driver.findById(driverId);
    if (!driver) throw new ApiError(404, 'Selected driver not found');
    schedule.driverId = driverId;
  }
  if (departureTime !== undefined) schedule.departureTime = departureTime;
  if (arrivalTime !== undefined) schedule.arrivalTime = arrivalTime;
  if (fare !== undefined) schedule.fare = Number(fare);
  if (isActive !== undefined) schedule.isActive = Boolean(isActive);

  await schedule.save();
  const populated = await populateSchedule(Schedule.findById(schedule._id));
  res.status(200).json({
    success: true,
    message: 'Schedule updated successfully',
    schedule: populated,
  });
});

const toggleSchedule = asyncHandler(async (req, res) => {
  const schedule = await Schedule.findById(req.params.id);
  if (!schedule) throw new ApiError(404, 'Schedule not found');

  schedule.isActive = !schedule.isActive;
  await schedule.save();
  const populated = await populateSchedule(Schedule.findById(schedule._id));

  res.status(200).json({
    success: true,
    message: `Schedule ${schedule.isActive ? 'enabled' : 'disabled'}`,
    schedule: populated,
  });
});

const deleteSchedule = asyncHandler(async (req, res) => {
  const schedule = await Schedule.findById(req.params.id);
  if (!schedule) throw new ApiError(404, 'Schedule not found');
  await schedule.deleteOne();
  res.status(200).json({ success: true, message: 'Schedule deleted successfully' });
});

module.exports = {
  listSchedules,
  createSchedule,
  updateSchedule,
  toggleSchedule,
  deleteSchedule,
};
