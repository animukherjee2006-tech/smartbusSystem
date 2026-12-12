const Route = require('../models/Route');
const Stop = require('../models/Stop');
const Schedule = require('../models/Schedule');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const normalizeStops = async (stopsInput = []) => {
  if (!Array.isArray(stopsInput) || stopsInput.length === 0) return [];
  const stopIds = stopsInput.map((s) => s.stopId);
  const existingCount = await Stop.countDocuments({ _id: { $in: stopIds } });
  if (existingCount !== new Set(stopIds.map(String)).size) {
    throw new ApiError(400, 'One or more selected stops do not exist');
  }
  return [...stopsInput]
    .sort((a, b) => Number(a.sequence) - Number(b.sequence))
    .map((s, idx) => ({
      stopId: s.stopId,
      sequence: idx + 1,
      distanceFromStart: Number(s.distanceFromStart || 0),
      estimatedMinutes: Number(s.estimatedMinutes || 0),
    }));
};

const listRoutes = asyncHandler(async (req, res) => {
  const { search, activeOnly } = req.query;
  const filter = {};
  if (activeOnly === 'true') filter.isActive = true;
  if (search) {
    filter.$or = [
      { routeName: { $regex: search, $options: 'i' } },
      { routeCode: { $regex: search, $options: 'i' } },
      { source: { $regex: search, $options: 'i' } },
      { destination: { $regex: search, $options: 'i' } },
    ];
  }

  const routes = await Route.find(filter)
    .populate('stops.stopId', 'stopName code latitude longitude address')
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, count: routes.length, routes });
});

const getRouteById = asyncHandler(async (req, res) => {
  const route = await Route.findById(req.params.id).populate(
    'stops.stopId',
    'stopName code latitude longitude address'
  );
  if (!route) throw new ApiError(404, 'Route not found');
  res.status(200).json({ success: true, route });
});

const createRoute = asyncHandler(async (req, res) => {
  const { routeName, routeCode, source, destination, distance, stops, isActive } = req.body;
  const normalizedStops = await normalizeStops(stops);

  const route = await Route.create({
    routeName,
    routeCode,
    source,
    destination,
    distance: Number(distance),
    stops: normalizedStops,
    isActive: isActive !== undefined ? Boolean(isActive) : true,
  });

  const populated = await route.populate('stops.stopId', 'stopName code latitude longitude address');
  res.status(201).json({
    success: true,
    message: 'Route created successfully',
    route: populated,
  });
});

const updateRoute = asyncHandler(async (req, res) => {
  const route = await Route.findById(req.params.id);
  if (!route) throw new ApiError(404, 'Route not found');

  const { routeName, routeCode, source, destination, distance, stops, isActive } = req.body;
  if (routeName !== undefined) route.routeName = routeName;
  if (routeCode !== undefined) route.routeCode = routeCode;
  if (source !== undefined) route.source = source;
  if (destination !== undefined) route.destination = destination;
  if (distance !== undefined) route.distance = Number(distance);
  if (isActive !== undefined) route.isActive = Boolean(isActive);
  if (stops !== undefined) {
    route.stops = await normalizeStops(stops);
  }

  await route.save();
  const populated = await route.populate('stops.stopId', 'stopName code latitude longitude address');

  res.status(200).json({
    success: true,
    message: 'Route updated successfully',
    route: populated,
  });
});

const deleteRoute = asyncHandler(async (req, res) => {
  const route = await Route.findById(req.params.id);
  if (!route) throw new ApiError(404, 'Route not found');

  const inSchedule = await Schedule.exists({ routeId: route._id });
  if (inSchedule) {
    route.isActive = false;
    await route.save();
    return res.status(200).json({
      success: true,
      message: 'Route is linked to schedules and was deactivated instead of deleted',
      deactivated: true,
      route,
    });
  }

  await route.deleteOne();
  res.status(200).json({
    success: true,
    message: 'Route deleted successfully',
    deactivated: false,
  });
});

module.exports = {
  listRoutes,
  getRouteById,
  createRoute,
  updateRoute,
  deleteRoute,
};
