const crypto = require('crypto');
const Booking = require('../models/Booking');
const Trip = require('../models/Trip');
const Payment = require('../models/Payment');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const env = require('../config/env');

const populateBooking = (query) =>
  query
    .populate('passengerId', 'name email phone')
    .populate({
      path: 'tripId',
      populate: [
        { path: 'busId', select: 'busNumber registrationNumber busType capacity' },
        {
          path: 'routeId',
          select: 'routeName routeCode source destination distance stops',
          populate: { path: 'stops.stopId', select: 'stopName code latitude longitude' },
        },
        { path: 'scheduleId', select: 'departureTime arrivalTime fare' },
      ],
    });

const generateBookingReference = () => {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  const ts = Date.now().toString(36).slice(-4).toUpperCase();
  return `DGP-${ts}${rand}`;
};

const generateOpaqueVerificationToken = (bookingReference) => {
  return crypto
    .createHmac('sha256', env.qrSecret)
    .update(`${bookingReference}:${crypto.randomBytes(12).toString('hex')}`)
    .digest('hex')
    .slice(0, 32);
};

const createBooking = asyncHandler(async (req, res) => {
  const { tripId, seats } = req.body;
  const uniqueSeats = [...new Set(seats.map(Number))].sort((a, b) => a - b);

  if (uniqueSeats.length !== seats.length) {
    throw new ApiError(400, 'Duplicate seat numbers in selection');
  }

  const trip = await Trip.findById(tripId)
    .populate('busId', 'capacity status busNumber')
    .populate('scheduleId', 'fare isActive departureTime arrivalTime');

  if (!trip) throw new ApiError(404, 'Trip not found');
  if (trip.status === 'cancelled' || trip.status === 'completed') {
    throw new ApiError(400, `Cannot book seats on a ${trip.status} trip`);
  }
  if (!trip.busId || trip.busId.status !== 'active') {
    throw new ApiError(400, 'Selected bus is not currently active');
  }
  if (!trip.scheduleId || !trip.scheduleId.isActive) {
    throw new ApiError(400, 'This schedule is currently disabled');
  }

  const maxCap = trip.busId.capacity;
  if (uniqueSeats.some((s) => s < 1 || s > maxCap)) {
    throw new ApiError(400, `Seat numbers must be between 1 and ${maxCap}`);
  }

  // Atomic seat reservation: prevents two simultaneous requests booking the same seat
  const reservedTrip = await Trip.findOneAndUpdate(
    {
      _id: trip._id,
      status: { $in: ['scheduled', 'in-progress'] },
      bookedSeats: { $nin: uniqueSeats },
    },
    { $push: { bookedSeats: { $each: uniqueSeats } } },
    { returnDocument: 'after' }
  );

  if (!reservedTrip) {
    throw new ApiError(
      409,
      'One or more selected seats have just been booked by another passenger. Please pick different seats.'
    );
  }

  const baseFare = trip.scheduleId.fare;
  const totalFare = Number((baseFare * uniqueSeats.length).toFixed(2));
  const bookingReference = generateBookingReference();
  const verificationToken = generateOpaqueVerificationToken(bookingReference);

  try {
    const booking = await Booking.create({
      bookingReference,
      verificationToken,
      passengerId: req.user._id,
      tripId: trip._id,
      seats: uniqueSeats,
      seatCount: uniqueSeats.length,
      baseFare,
      totalFare,
      bookingStatus: 'PENDING',
    });

    const populated = await populateBooking(Booking.findById(booking._id));
    res.status(201).json({
      success: true,
      message: 'Seats reserved. Proceed to dummy payment gateway to confirm booking.',
      booking: populated,
    });
  } catch (err) {
    // Rollback reserved seats if booking persistence fails
    await Trip.findByIdAndUpdate(trip._id, {
      $pull: { bookedSeats: { $in: uniqueSeats } },
    });
    throw err;
  }
});

const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await populateBooking(
    Booking.find({ passengerId: req.user._id }).sort({ createdAt: -1 })
  );

  const bookingIds = bookings.map((b) => b._id);
  const payments = await Payment.find({ bookingId: { $in: bookingIds } }).sort({ createdAt: -1 });
  const paymentByBooking = {};
  for (const p of payments) {
    const key = String(p.bookingId);
    if (!paymentByBooking[key]) paymentByBooking[key] = p;
  }

  const enriched = bookings.map((b) => ({
    ...b.toObject(),
    latestPayment: paymentByBooking[String(b._id)] || null,
  }));

  res.status(200).json({ success: true, count: enriched.length, bookings: enriched });
});

const getBookingById = asyncHandler(async (req, res) => {
  const booking = await populateBooking(Booking.findById(req.params.id));
  if (!booking) throw new ApiError(404, 'Booking not found');

  if (req.user.role !== 'admin' && !booking.passengerId._id.equals(req.user._id)) {
    throw new ApiError(403, 'You are not authorized to view this booking');
  }

  const payments = await Payment.find({ bookingId: booking._id }).sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    booking,
    payments,
  });
});

const listAllBookings = asyncHandler(async (req, res) => {
  const { search, status } = req.query;
  const filter = {};
  if (status) filter.bookingStatus = status;
  if (search) {
    filter.bookingReference = { $regex: search.trim(), $options: 'i' };
  }

  const bookings = await populateBooking(Booking.find(filter).sort({ createdAt: -1 }));
  const bookingIds = bookings.map((b) => b._id);
  const payments = await Payment.find({ bookingId: { $in: bookingIds } }).sort({ createdAt: -1 });
  const paymentByBooking = {};
  for (const p of payments) {
    const key = String(p.bookingId);
    if (!paymentByBooking[key]) paymentByBooking[key] = p;
  }

  const enriched = bookings.map((b) => ({
    ...b.toObject(),
    latestPayment: paymentByBooking[String(b._id)] || null,
  }));

  res.status(200).json({ success: true, count: enriched.length, bookings: enriched });
});

const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate('tripId');
  if (!booking) throw new ApiError(404, 'Booking not found');

  if (req.user.role !== 'admin' && !booking.passengerId.equals(req.user._id)) {
    throw new ApiError(403, 'You are not authorized to cancel this booking');
  }

  if (booking.bookingStatus === 'CANCELLED') {
    throw new ApiError(400, 'Booking is already cancelled');
  }

  if (booking.tripId && booking.tripId.status === 'completed') {
    throw new ApiError(400, 'Cannot cancel a completed trip booking');
  }

  const updated = await Booking.findOneAndUpdate(
    { _id: booking._id, bookingStatus: { $ne: 'CANCELLED' } },
    { $set: { bookingStatus: 'CANCELLED' } },
    { returnDocument: 'after' }
  );

  if (updated && booking.tripId) {
    await Trip.findByIdAndUpdate(booking.tripId._id, {
      $pull: { bookedSeats: { $in: booking.seats } },
    });
  }

  const populated = await populateBooking(Booking.findById(booking._id));
  res.status(200).json({
    success: true,
    message: 'Booking cancelled and seats released',
    booking: populated,
  });
});

const verifyTicketToken = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const booking = await populateBooking(
    Booking.findOne({
      $or: [{ verificationToken: token }, { bookingReference: token.toUpperCase() }],
    })
  );

  if (!booking) {
    throw new ApiError(404, 'Invalid ticket verification code');
  }

  res.status(200).json({
    success: true,
    valid: booking.bookingStatus === 'CONFIRMED',
    ticket: {
      bookingReference: booking.bookingReference,
      bookingStatus: booking.bookingStatus,
      passengerName: booking.passengerId?.name,
      busNumber: booking.tripId?.busId?.busNumber,
      routeName: booking.tripId?.routeId?.routeName,
      source: booking.tripId?.routeId?.source,
      destination: booking.tripId?.routeId?.destination,
      journeyDate: booking.tripId?.journeyDate,
      departureTime: booking.tripId?.scheduleId?.departureTime,
      seats: booking.seats,
      totalFare: booking.totalFare,
    },
  });
});

module.exports = {
  createBooking,
  getMyBookings,
  getBookingById,
  listAllBookings,
  cancelBooking,
  verifyTicketToken,
};
