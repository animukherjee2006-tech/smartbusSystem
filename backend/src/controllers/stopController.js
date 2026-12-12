const Stop = require('../models/Stop');
const Route = require('../models/Route');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const listStops = asyncHandler(async (req, res) => {
  const { search } = req.query;
  const filter = {};
  if (search) {
    filter.$or = [
      { stopName: { $regex: search, $options: 'i' } },
      { code: { $regex: search, $options: 'i' } },
    ];
  }
  const stops = await Stop.find(filter).sort({ stopName: 1 });
  res.status(200).json({ success: true, count: stops.length, stops });
});

const createStop = asyncHandler(async (req, res) => {
  const { stopName, code, latitude, longitude, address } = req.body;
  const stop = await Stop.create({
    stopName,
    code,
    latitude: Number(latitude),
    longitude: Number(longitude),
    address: address || 'Durgapur, West Bengal',
  });
  res.status(201).json({ success: true, message: 'Stop created successfully', stop });
});

const updateStop = asyncHandler(async (req, res) => {
  const stop = await Stop.findById(req.params.id);
  if (!stop) throw new ApiError(404, 'Stop not found');

  ['stopName', 'code', 'latitude', 'longitude', 'address'].forEach((f) => {
    if (req.body[f] !== undefined) stop[f] = req.body[f];
  });

  await stop.save();
  res.status(200).json({ success: true, message: 'Stop updated successfully', stop });
});

const deleteStop = asyncHandler(async (req, res) => {
  const stop = await Stop.findById(req.params.id);
  if (!stop) throw new ApiError(404, 'Stop not found');

  const inRoute = await Route.exists({ 'stops.stopId': stop._id });
  if (inRoute) {
    throw new ApiError(400, 'Cannot delete stop because it is assigned to one or more routes');
  }

  await stop.deleteOne();
  res.status(200).json({ success: true, message: 'Stop deleted successfully' });
});

module.exports = { listStops, createStop, updateStop, deleteStop };
