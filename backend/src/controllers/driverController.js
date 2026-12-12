const Driver = require('../models/Driver');
const User = require('../models/User');
const Bus = require('../models/Bus');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const listDrivers = asyncHandler(async (req, res) => {
  const { search, availability } = req.query;
  const filter = {};
  if (availability) filter.availability = availability;

  let drivers = await Driver.find(filter)
    .populate('userId', 'name email phone isActive')
    .populate('assignedBus', 'busNumber registrationNumber busType status')
    .sort({ createdAt: -1 });

  if (search) {
    const q = search.toLowerCase();
    drivers = drivers.filter(
      (d) =>
        d.licenseNumber.toLowerCase().includes(q) ||
        d.userId?.name?.toLowerCase().includes(q) ||
        d.userId?.email?.toLowerCase().includes(q)
    );
  }

  res.status(200).json({
    success: true,
    count: drivers.length,
    drivers,
  });
});

const getMyDriverProfile = asyncHandler(async (req, res) => {
  const driver = await Driver.findOne({ userId: req.user._id })
    .populate('userId', 'name email phone role')
    .populate({
      path: 'assignedBus',
      populate: { path: 'assignedRoute', select: 'routeName routeCode source destination distance' },
    });

  if (!driver) {
    throw new ApiError(404, 'Driver profile not found for this account');
  }

  res.status(200).json({ success: true, driver });
});

const createDriver = asyncHandler(async (req, res) => {
  const { name, email, phone, password, licenseNumber, assignedBus, availability } = req.body;

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw new ApiError(409, 'A user with this email already exists');
  }

  if (assignedBus) {
    const bus = await Bus.findById(assignedBus);
    if (!bus) throw new ApiError(404, 'Assigned bus not found');
  }

  const user = await User.create({
    name,
    email,
    phone,
    password: password || 'Driver@123',
    role: 'driver',
  });

  try {
    const driver = await Driver.create({
      userId: user._id,
      licenseNumber,
      assignedBus: assignedBus || null,
      availability: availability || 'available',
    });

    const populated = await Driver.findById(driver._id)
      .populate('userId', 'name email phone isActive')
      .populate('assignedBus', 'busNumber registrationNumber busType status');

    res.status(201).json({
      success: true,
      message: 'Driver account created successfully',
      driver: populated,
    });
  } catch (err) {
    await User.findByIdAndDelete(user._id);
    throw err;
  }
});

const updateDriver = asyncHandler(async (req, res) => {
  const driver = await Driver.findById(req.params.id);
  if (!driver) {
    throw new ApiError(404, 'Driver not found');
  }

  const { name, phone, licenseNumber, assignedBus, availability } = req.body;

  if (name !== undefined || phone !== undefined) {
    const userUpdates = {};
    if (name !== undefined) userUpdates.name = name;
    if (phone !== undefined) userUpdates.phone = phone;
    await User.findByIdAndUpdate(driver.userId, userUpdates, { runValidators: true });
  }

  if (assignedBus) {
    const bus = await Bus.findById(assignedBus);
    if (!bus) throw new ApiError(404, 'Assigned bus not found');
  }

  if (licenseNumber !== undefined) driver.licenseNumber = licenseNumber;
  if (assignedBus !== undefined) driver.assignedBus = assignedBus || null;
  if (availability !== undefined) driver.availability = availability;

  await driver.save();

  const populated = await Driver.findById(driver._id)
    .populate('userId', 'name email phone isActive')
    .populate('assignedBus', 'busNumber registrationNumber busType status');

  res.status(200).json({
    success: true,
    message: 'Driver updated successfully',
    driver: populated,
  });
});

module.exports = {
  listDrivers,
  getMyDriverProfile,
  createDriver,
  updateDriver,
};
