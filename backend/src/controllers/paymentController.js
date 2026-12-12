const crypto = require('crypto');
const QRCode = require('qrcode');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const sanitizePaymentDetails = (method, details = {}) => {
  if (method === 'UPI') {
    const upiId = String(details.upiId || '').trim();
    if (!upiId || !upiId.includes('@')) {
      throw new ApiError(400, 'Please enter a valid demo UPI ID (e.g. demo@upi)');
    }
    return { upiId };
  }

  if (method === 'DEBIT_CARD' || method === 'CREDIT_CARD') {
    // Accept test card details for UI realism ONLY; never store full card numbers or CVV
    const digits = String(details.cardNumber || '').replace(/\D/g, '');
    if (digits.length < 12 || digits.length > 19) {
      throw new ApiError(400, 'Please enter a valid test card number');
    }
    if (!details.expiry || !details.cvv || String(details.cvv).replace(/\D/g, '').length < 3) {
      throw new ApiError(400, 'Please enter test expiry and CVV');
    }
    return {
      cardLast4: digits.slice(-4),
      cardHolder: String(details.cardHolder || 'Demo Cardholder').slice(0, 50),
      note: 'Simulated test card (full number & CVV discarded)',
    };
  }

  if (method === 'NET_BANKING') {
    const bankName = String(details.bankName || '').trim();
    if (!bankName) {
      throw new ApiError(400, 'Please select a demo bank');
    }
    return { bankName };
  }

  return {};
};

const populateFullBooking = (id) =>
  Booking.findById(id)
    .populate('passengerId', 'name email phone')
    .populate({
      path: 'tripId',
      populate: [
        { path: 'busId', select: 'busNumber registrationNumber busType capacity' },
        { path: 'routeId', select: 'routeName routeCode source destination distance' },
        { path: 'scheduleId', select: 'departureTime arrivalTime fare' },
      ],
    });

const simulateDummyPayment = asyncHandler(async (req, res) => {
  const { bookingId, paymentMethod, outcome, details } = req.body;

  const existingBooking = await Booking.findById(bookingId);
  if (!existingBooking) {
    throw new ApiError(404, 'Booking not found');
  }

  // Verify booking ownership
  if (!existingBooking.passengerId.equals(req.user._id)) {
    throw new ApiError(403, 'You are not authorized to pay for this booking');
  }

  if (existingBooking.bookingStatus === 'CANCELLED') {
    throw new ApiError(400, 'Cannot process payment for a cancelled booking');
  }

  // Idempotent handling: prevent repeated confirmation on already-confirmed bookings
  if (existingBooking.bookingStatus === 'CONFIRMED') {
    const existingPayment = await Payment.findOne({
      bookingId: existingBooking._id,
      paymentStatus: 'SUCCESS',
    }).sort({ createdAt: -1 });

    const populated = await populateFullBooking(existingBooking._id);
    return res.status(200).json({
      success: true,
      alreadyConfirmed: true,
      message: 'Booking is already confirmed. Returning existing ticket.',
      paymentStatus: 'SUCCESS',
      booking: populated,
      payment: existingPayment,
    });
  }

  const safeSummary = sanitizePaymentDetails(paymentMethod, details);
  const transactionReference = `TXN-DUMMY-${Date.now().toString(36).toUpperCase()}-${crypto
    .randomBytes(2)
    .toString('hex')
    .toUpperCase()}`;

  if (outcome === 'FAILED') {
    const failedPayment = await Payment.create({
      bookingId: existingBooking._id,
      passengerId: req.user._id,
      paymentMethod,
      transactionReference,
      amount: existingBooking.totalFare,
      paymentStatus: 'FAILED',
      paymentType: 'DUMMY',
      paymentDetailsSummary: safeSummary,
      failureReason: 'Simulated dummy payment failure requested by user',
    });

    await Booking.findByIdAndUpdate(existingBooking._id, {
      $set: { bookingStatus: 'FAILED' },
    });

    const populated = await populateFullBooking(existingBooking._id);
    return res.status(200).json({
      success: true,
      paymentStatus: 'FAILED',
      message: 'Simulated payment failed. Ticket was not confirmed.',
      booking: populated,
      payment: failedPayment,
    });
  }

  // Opaque verification payload in QR code (never contains sensitive passenger PII)
  const qrPayload = JSON.stringify({
    v: 1,
    ref: existingBooking.bookingReference,
    token: existingBooking.verificationToken,
  });
  const qrCodeDataUrl = await QRCode.toDataURL(qrPayload, {
    width: 240,
    margin: 2,
    color: { dark: '#0f172a', light: '#ffffff' },
  });

  // Atomic conditional state transition prevents race conditions on double-submit
  const confirmedBooking = await Booking.findOneAndUpdate(
    {
      _id: existingBooking._id,
      passengerId: req.user._id,
      bookingStatus: { $in: ['PENDING', 'FAILED'] },
    },
    {
      $set: {
        bookingStatus: 'CONFIRMED',
        qrCodeDataUrl,
      },
    },
    { returnDocument: 'after' }
  );

  if (!confirmedBooking) {
    // Another concurrent request already confirmed it -> return idempotently
    const current = await populateFullBooking(existingBooking._id);
    const existingPayment = await Payment.findOne({
      bookingId: existingBooking._id,
      paymentStatus: 'SUCCESS',
    });
    return res.status(200).json({
      success: true,
      alreadyConfirmed: true,
      paymentStatus: 'SUCCESS',
      booking: current,
      payment: existingPayment,
    });
  }

  const successPayment = await Payment.create({
    bookingId: confirmedBooking._id,
    passengerId: req.user._id,
    paymentMethod,
    transactionReference,
    amount: confirmedBooking.totalFare,
    paymentStatus: 'SUCCESS',
    paymentType: 'DUMMY',
    paymentDetailsSummary: safeSummary,
  });

  const populated = await populateFullBooking(confirmedBooking._id);
  res.status(200).json({
    success: true,
    alreadyConfirmed: false,
    paymentStatus: 'SUCCESS',
    message: 'Simulated payment successful! Your QR ticket has been generated.',
    booking: populated,
    payment: successPayment,
  });
});

const getBookingPayments = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found');

  if (req.user.role !== 'admin' && !booking.passengerId.equals(req.user._id)) {
    throw new ApiError(403, 'Unauthorized');
  }

  const payments = await Payment.find({ bookingId: booking._id }).sort({ createdAt: -1 });
  res.status(200).json({ success: true, payments });
});

module.exports = { simulateDummyPayment, getBookingPayments };
