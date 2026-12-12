const Bus = require('../models/Bus');
const Schedule = require('../models/Schedule');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const listBuses = asyncHandler(async (req, res) => {
  const { search, status, busType } = req.query;
  const filter = {};

  if (status) filter.status = status;
  if (busType) filter.busType = busType;
  if (search) {
    filter.$or = [
      { busNumber: { $regex: search, $options: 'i' } },
      { registrationNumber: { $regex: search, $options: 'i' } },
    ];
  }

  const buses = await Bus.find(filter)
    .populate('assignedRoute', 'routeName routeCode source destination distance')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: buses.length,
    buses,
  });
});

const getBusById = asyncHandler(async (req, res) => {
  const bus = await Bus.findById(req.params.id).populate(
    'assignedRoute',
    'routeName routeCode source destination distance'
  );
  if (!bus) {
    throw new ApiError(404, 'Bus not found');
  }
  res.status(200).json({ success: true, bus });
});

const createBus = asyncHandler(async (req, res) => {
  const { busNumber, registrationNumber, busType, capacity, status, assignedRoute } = req.body;

  const bus = await Bus.create({
    busNumber,
    registrationNumber,
    busType,
    capacity: Number(capacity),
    status: status || 'active',
    assignedRoute: assignedRoute || null,
  });

  const populated = await bus.populate('assignedRoute', 'routeName routeCode source destination');
  res.status(201).json({
    success: true,
    message: 'Bus added successfully',
    bus: populated,
  });
});

const updateBus = asyncHandler(async (req, res) => {
  const bus = await Bus.findById(req.params.id);
  if (!bus) {
    throw new ApiError(404, 'Bus not found');
  }

  const allowed = ['busNumber', 'registrationNumber', 'busType', 'capacity', 'status', 'assignedRoute'];
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) {
      bus[field] = field === 'assignedRoute' && !req.body[field] ? null : req.body[field];
    }
  });

  await bus.save();
  const populated = await bus.populate('assignedRoute', 'routeName routeCode source destination');

  res.status(200).json({
    success: true,
    message: 'Bus updated successfully',
    bus: populated,
  });
});

const deleteBus = asyncHandler(async (req, res) => {
  const bus = await Bus.findById(req.params.id);
  if (!bus) {
    throw new ApiError(404, 'Bus not found');
  }

  const activeSchedule = await Schedule.exists({ busId: bus._id, isActive: true });
  if (activeSchedule) {
    bus.status = 'inactive';
    await bus.save();
    return res.status(200).json({
      success: true,
      message: 'Bus has active schedules and was deactivated instead of hard-deleted',
      bus,
      deactivated: true,
    });
  }

  await bus.deleteOne();
  res.status(200).json({
    success: true,
    message: 'Bus deleted successfully',
    deactivated: false,
  });
});

module.exports = {
  listBuses,
  getBusById,
  createBus,
  updateBus,
  deleteBus,
};
