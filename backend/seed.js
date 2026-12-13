const mongoose = require('mongoose');
const env = require('./src/config/env');
const connectDB = require('./src/config/db');
const User = require('./src/models/User');
const Bus = require('./src/models/Bus');
const Driver = require('./src/models/Driver');
const Stop = require('./src/models/Stop');
const Route = require('./src/models/Route');
const Schedule = require('./src/models/Schedule');
const Trip = require('./src/models/Trip');
const Booking = require('./src/models/Booking');
const Payment = require('./src/models/Payment');
const LiveLocation = require('./src/models/LiveLocation');

const formatDate = (date) => date.toISOString().split('T')[0];

const seed = async () => {
  await connectDB();

  console.log('Clearing existing demo transit data (preserving custom user accounts)...');
  await Promise.all([
    LiveLocation.deleteMany({}),
    Payment.deleteMany({}),
    Booking.deleteMany({}),
    Trip.deleteMany({}),
    Schedule.deleteMany({}),
    Driver.deleteMany({}),
    Bus.deleteMany({}),
    Route.deleteMany({}),
    Stop.deleteMany({}),
    User.deleteMany({ email: { $regex: /@durgapurtransit\.demo$/i } }),
  ]);

  console.log('Creating development/demo user accounts...');
  const admin = await User.create({
    name: 'System Admin (Demo)',
    email: 'admin@durgapurtransit.demo',
    password: 'Admin@123',
    phone: '9000000001',
    role: 'admin',
  });

  const driverUsers = await User.create([
    {
      name: 'Subrata Mondal (Demo Driver)',
      email: 'driver1@durgapurtransit.demo',
      password: 'Driver@123',
      phone: '9832000101',
      role: 'driver',
    },
    {
      name: 'Tapas Roy (Demo Driver)',
      email: 'driver2@durgapurtransit.demo',
      password: 'Driver@123',
      phone: '9832000102',
      role: 'driver',
    },
    {
      name: 'Bikash Ghosh (Demo Driver)',
      email: 'driver3@durgapurtransit.demo',
      password: 'Driver@123',
      phone: '9832000103',
      role: 'driver',
    },
  ]);

  const passengers = await User.create([
    {
      name: 'Ananya Sen (Demo Passenger)',
      email: 'passenger1@durgapurtransit.demo',
      password: 'Passenger@123',
      phone: '9832000201',
      role: 'passenger',
    },
    {
      name: 'Rohan Mukherjee (Demo Passenger)',
      email: 'passenger2@durgapurtransit.demo',
      password: 'Passenger@123',
      phone: '9832000202',
      role: 'passenger',
    },
  ]);

  console.log('Creating Durgapur bus stops with coordinates...');
  const stops = await Stop.create([
    {
      stopName: 'Durgapur Railway Station',
      code: 'DGR-STN',
      latitude: 23.4959,
      longitude: 87.3106,
      address: 'Station Road, Durgapur, West Bengal 713201',
    },
    {
      stopName: 'Bhiringi More',
      code: 'BHR-MR',
      latitude: 23.5162,
      longitude: 87.3025,
      address: 'NH-19, Bhiringi, Durgapur 713213',
    },
    {
      stopName: 'Benachity Bazaar',
      code: 'BNC-BZ',
      latitude: 23.5419,
      longitude: 87.2877,
      address: 'Nachan Road, Benachity, Durgapur 713213',
    },
    {
      stopName: 'Prantika Township',
      code: 'PRN-TW',
      latitude: 23.5488,
      longitude: 87.2742,
      address: 'Prantika, Benachity, Durgapur 713213',
    },
    {
      stopName: 'City Centre',
      code: 'CTY-CTR',
      latitude: 23.5378,
      longitude: 87.3036,
      address: 'City Centre Bus Terminus, Durgapur 713216',
    },
    {
      stopName: 'Junction Mall',
      code: 'JNC-ML',
      latitude: 23.5405,
      longitude: 87.3081,
      address: 'City Centre Phase II, Durgapur 713216',
    },
    {
      stopName: 'NIT Durgapur',
      code: 'NIT-DGP',
      latitude: 23.5477,
      longitude: 87.2931,
      address: 'Mahatma Gandhi Avenue, A-Zone, Durgapur 713209',
    },
    {
      stopName: 'DSP Main Gate',
      code: 'DSP-MG',
      latitude: 23.5535,
      longitude: 87.2692,
      address: 'Steel Township, Durgapur 713203',
    },
    {
      stopName: 'Bidhannagar Sector 2A',
      code: 'BDN-2A',
      latitude: 23.5245,
      longitude: 87.3452,
      address: 'Bidhannagar, Durgapur 713212',
    },
    {
      stopName: 'Muchipara More',
      code: 'MCH-MR',
      latitude: 23.5048,
      longitude: 87.3596,
      address: 'GT Road / NH-19, Muchipara, Durgapur 713212',
    },
    {
      stopName: 'Andal More',
      code: 'AND-MR',
      latitude: 23.5754,
      longitude: 87.1965,
      address: 'GT Road, Andal, Paschim Bardhaman 713321',
    },
  ]);

  const stopMap = Object.fromEntries(stops.map((s) => [s.code, s]));

  console.log('Creating Durgapur bus routes...');
  const routes = await Route.create([
    {
      routeName: 'Durgapur Station - City Centre - Benachity',
      routeCode: 'DGP-R1',
      source: 'Durgapur Railway Station',
      destination: 'Benachity Bazaar',
      distance: 10.5,
      stops: [
        { stopId: stopMap['DGR-STN']._id, sequence: 1, distanceFromStart: 0, estimatedMinutes: 0 },
        { stopId: stopMap['BHR-MR']._id, sequence: 2, distanceFromStart: 3.1, estimatedMinutes: 10 },
        { stopId: stopMap['CTY-CTR']._id, sequence: 3, distanceFromStart: 6.2, estimatedMinutes: 20 },
        { stopId: stopMap['NIT-DGP']._id, sequence: 4, distanceFromStart: 8.4, estimatedMinutes: 28 },
        { stopId: stopMap['BNC-BZ']._id, sequence: 5, distanceFromStart: 10.5, estimatedMinutes: 35 },
      ],
    },
    {
      routeName: 'City Centre - Bidhannagar - Muchipara',
      routeCode: 'DGP-R2',
      source: 'City Centre',
      destination: 'Muchipara More',
      distance: 9.2,
      stops: [
        { stopId: stopMap['CTY-CTR']._id, sequence: 1, distanceFromStart: 0, estimatedMinutes: 0 },
        { stopId: stopMap['JNC-ML']._id, sequence: 2, distanceFromStart: 1.2, estimatedMinutes: 5 },
        { stopId: stopMap['BDN-2A']._id, sequence: 3, distanceFromStart: 5.4, estimatedMinutes: 18 },
        { stopId: stopMap['MCH-MR']._id, sequence: 4, distanceFromStart: 9.2, estimatedMinutes: 30 },
      ],
    },
    {
      routeName: 'Durgapur Station - DSP Main Gate - Andal',
      routeCode: 'DGP-R3',
      source: 'Durgapur Railway Station',
      destination: 'Andal More',
      distance: 18.4,
      stops: [
        { stopId: stopMap['DGR-STN']._id, sequence: 1, distanceFromStart: 0, estimatedMinutes: 0 },
        { stopId: stopMap['CTY-CTR']._id, sequence: 2, distanceFromStart: 6.2, estimatedMinutes: 18 },
        { stopId: stopMap['BNC-BZ']._id, sequence: 3, distanceFromStart: 9.5, estimatedMinutes: 28 },
        { stopId: stopMap['DSP-MG']._id, sequence: 4, distanceFromStart: 12.0, estimatedMinutes: 36 },
        { stopId: stopMap['AND-MR']._id, sequence: 5, distanceFromStart: 18.4, estimatedMinutes: 55 },
      ],
    },
    {
      routeName: 'Muchipara - City Centre - Prantika Express',
      routeCode: 'DGP-R4',
      source: 'Muchipara More',
      destination: 'Prantika Township',
      distance: 13.8,
      stops: [
        { stopId: stopMap['MCH-MR']._id, sequence: 1, distanceFromStart: 0, estimatedMinutes: 0 },
        { stopId: stopMap['BDN-2A']._id, sequence: 2, distanceFromStart: 3.8, estimatedMinutes: 12 },
        { stopId: stopMap['CTY-CTR']._id, sequence: 3, distanceFromStart: 9.2, estimatedMinutes: 28 },
        { stopId: stopMap['BNC-BZ']._id, sequence: 4, distanceFromStart: 11.8, estimatedMinutes: 36 },
        { stopId: stopMap['PRN-TW']._id, sequence: 5, distanceFromStart: 13.8, estimatedMinutes: 42 },
      ],
    },
  ]);

  console.log('Creating buses...');
  const buses = await Bus.create([
    {
      busNumber: 'DGP-101',
      registrationNumber: 'WB-39A-4101',
      busType: 'AC',
      capacity: 40,
      status: 'active',
      assignedRoute: routes[0]._id,
    },
    {
      busNumber: 'DGP-102',
      registrationNumber: 'WB-39A-4102',
      busType: 'Electric',
      capacity: 36,
      status: 'active',
      assignedRoute: routes[1]._id,
    },
    {
      busNumber: 'DGP-204',
      registrationNumber: 'WB-39B-7204',
      busType: 'Volvo',
      capacity: 44,
      status: 'active',
      assignedRoute: routes[2]._id,
    },
    {
      busNumber: 'DGP-305',
      registrationNumber: 'WB-39C-9305',
      busType: 'Non-AC',
      capacity: 40,
      status: 'active',
      assignedRoute: routes[3]._id,
    },
  ]);

  console.log('Creating drivers...');
  const drivers = await Driver.create([
    {
      userId: driverUsers[0]._id,
      licenseNumber: 'WB39-2019-001122',
      assignedBus: buses[0]._id,
      availability: 'available',
    },
    {
      userId: driverUsers[1]._id,
      licenseNumber: 'WB39-2020-004455',
      assignedBus: buses[1]._id,
      availability: 'available',
    },
    {
      userId: driverUsers[2]._id,
      licenseNumber: 'WB39-2018-007788',
      assignedBus: buses[2]._id,
      availability: 'available',
    },
  ]);

  console.log('Creating schedules...');
  const schedules = await Schedule.create([
    {
      busId: buses[0]._id,
      routeId: routes[0]._id,
      driverId: drivers[0]._id,
      departureTime: '08:00',
      arrivalTime: '08:35',
      fare: 25,
      isActive: true,
    },
    {
      busId: buses[0]._id,
      routeId: routes[0]._id,
      driverId: drivers[0]._id,
      departureTime: '14:30',
      arrivalTime: '15:05',
      fare: 25,
      isActive: true,
    },
    {
      busId: buses[1]._id,
      routeId: routes[1]._id,
      driverId: drivers[1]._id,
      departureTime: '09:15',
      arrivalTime: '09:45',
      fare: 20,
      isActive: true,
    },
    {
      busId: buses[1]._id,
      routeId: routes[1]._id,
      driverId: drivers[1]._id,
      departureTime: '17:00',
      arrivalTime: '17:30',
      fare: 20,
      isActive: true,
    },
    {
      busId: buses[2]._id,
      routeId: routes[2]._id,
      driverId: drivers[2]._id,
      departureTime: '10:00',
      arrivalTime: '10:55',
      fare: 45,
      isActive: true,
    },
    {
      busId: buses[3]._id,
      routeId: routes[3]._id,
      driverId: drivers[0]._id,
      departureTime: '11:30',
      arrivalTime: '12:12',
      fare: 30,
      isActive: true,
    },
  ]);

  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  console.log('Creating scheduled trips for today & tomorrow...');
  for (const dateStr of [formatDate(today), formatDate(tomorrow)]) {
    for (const sch of schedules) {
      await Trip.create({
        scheduleId: sch._id,
        busId: sch.busId,
        driverId: sch.driverId,
        routeId: sch.routeId,
        journeyDate: dateStr,
        status: 'scheduled',
        bookedSeats: [],
      });
    }
  }

  console.log('\n=== SEED COMPLETED SUCCESSFULLY ===');
  console.log(`Database: ${env.mongoUri}`);
  console.log('Demo Accounts (Development Only):');
  console.log(`  Admin:     ${admin.email} / Admin@123`);
  console.log(`  Driver 1:  ${driverUsers[0].email} / Driver@123`);
  console.log(`  Driver 2:  ${driverUsers[1].email} / Driver@123`);
  console.log(`  Passenger: ${passengers[0].email} / Passenger@123`);

  await mongoose.connection.close();
  process.exit(0);
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
