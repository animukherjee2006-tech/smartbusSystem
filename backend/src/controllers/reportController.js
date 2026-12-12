const Bus = require('../models/Bus');
const Driver = require('../models/Driver');
const User = require('../models/User');
const Route = require('../models/Route');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const asyncHandler = require('../utils/asyncHandler');

const getAdminOverview = asyncHandler(async (req, res) => {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [
    totalBuses,
    activeBuses,
    totalDrivers,
    totalPassengers,
    totalRoutes,
    totalBookings,
    confirmedBookings,
    todayPayments,
    allSuccessPayments,
    popularRoutesAgg,
    busUtilizationAgg,
  ] = await Promise.all([
    Bus.countDocuments(),
    Bus.countDocuments({ status: 'active' }),
    Driver.countDocuments(),
    User.countDocuments({ role: 'passenger' }),
    Route.countDocuments(),
    Booking.countDocuments(),
    Booking.countDocuments({ bookingStatus: 'CONFIRMED' }),
    Payment.aggregate([
      { $match: { paymentStatus: 'SUCCESS', createdAt: { $gte: todayStart } } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    Payment.aggregate([
      { $match: { paymentStatus: 'SUCCESS' } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    Booking.aggregate([
      { $match: { bookingStatus: 'CONFIRMED' } },
      {
        $lookup: {
          from: 'trips',
          localField: 'tripId',
          foreignField: '_id',
          as: 'trip',
        },
      },
      { $unwind: '$trip' },
      {
        $lookup: {
          from: 'routes',
          localField: 'trip.routeId',
          foreignField: '_id',
          as: 'route',
        },
      },
      { $unwind: '$route' },
      {
        $group: {
          _id: '$route._id',
          routeName: { $first: '$route.routeName' },
          routeCode: { $first: '$route.routeCode' },
          bookings: { $sum: 1 },
          seatsSold: { $sum: '$seatCount' },
          revenue: { $sum: '$totalFare' },
        },
      },
      { $sort: { bookings: -1 } },
      { $limit: 5 },
    ]),
    Booking.aggregate([
      { $match: { bookingStatus: 'CONFIRMED' } },
      {
        $lookup: {
          from: 'trips',
          localField: 'tripId',
          foreignField: '_id',
          as: 'trip',
        },
      },
      { $unwind: '$trip' },
      {
        $lookup: {
          from: 'buses',
          localField: 'trip.busId',
          foreignField: '_id',
          as: 'bus',
        },
      },
      { $unwind: '$bus' },
      {
        $group: {
          _id: '$bus._id',
          busNumber: { $first: '$bus.busNumber' },
          capacity: { $first: '$bus.capacity' },
          seatsBooked: { $sum: '$seatCount' },
          tripsCount: { $addToSet: '$trip._id' },
          revenue: { $sum: '$totalFare' },
        },
      },
      {
        $project: {
          busNumber: 1,
          capacity: 1,
          seatsBooked: 1,
          tripsCount: { $size: '$tripsCount' },
          revenue: 1,
        },
      },
      { $sort: { seatsBooked: -1 } },
      { $limit: 6 },
    ]),
  ]);

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const revenueTrend = await Payment.aggregate([
    { $match: { paymentStatus: 'SUCCESS', createdAt: { $gte: sevenDaysAgo } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        revenue: { $sum: '$amount' },
        transactions: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  res.status(200).json({
    success: true,
    stats: {
      totalBuses,
      activeBuses,
      totalDrivers,
      totalPassengers,
      totalRoutes,
      totalBookings,
      confirmedBookings,
      todayRevenue: todayPayments[0]?.total || 0,
      todaySuccessPayments: todayPayments[0]?.count || 0,
      totalRevenue: allSuccessPayments[0]?.total || 0,
      successfulDemoPayments: allSuccessPayments[0]?.count || 0,
    },
    popularRoutes: popularRoutesAgg,
    busUtilization: busUtilizationAgg,
    revenueTrend,
  });
});

module.exports = { getAdminOverview };
