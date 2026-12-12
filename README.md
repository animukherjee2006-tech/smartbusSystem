# Smart Public Bus Management System (Durgapur Transit)

A full-stack MERN (MongoDB, Express.js, React.js, Node.js) web application for managing city public bus operations, route mapping, seat reservations, simulated payments, and QR ticket verification. Designed around **Durgapur, West Bengal** transit corridors.

## Tech Stack

- **Frontend:** React.js (Vite), JavaScript, Tailwind CSS, React Router DOM, Axios, Context API, Lucide React, Recharts, Leaflet + OpenStreetMap, Socket.io Client
- **Backend:** Node.js, Express.js, MongoDB + Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, Socket.io, `qrcode`, `express-validator`, `express-rate-limit`, `cors`, `cookie-parser`, `dotenv`

## Project Structure

```text
oopsproject/
├── backend/
│   ├── src/
│   │   ├── config/         # Environment & MongoDB connection
│   │   ├── controllers/    # Request handlers
│   │   ├── middleware/     # JWT auth, role authorization, validation, error handler
│   │   ├── models/         # 10 Mongoose models (User, Bus, Driver, Route, Stop, Schedule, Trip, Booking, Payment, LiveLocation)
│   │   ├── routes/         # Modular Express API routes
│   │   ├── services/       # Auth & token helpers
│   │   ├── sockets/        # Socket.io server setup
│   │   ├── utils/          # ApiError & asyncHandler
│   │   ├── validators/     # express-validator schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── seed.js             # Development/demo seed data for Durgapur, WB
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/     # RouteMap (Leaflet), SeatSelector, ConfirmModal, StatusBadge, etc.
│   │   ├── context/        # AuthContext, ToastContext
│   │   ├── layouts/        # AuthLayout, DashboardLayout
│   │   ├── pages/          # Admin, Driver, Passenger, and Auth pages
│   │   ├── routes/         # Role-based ProtectedRoute
│   │   ├── services/       # Axios instance & Socket.io client
│   │   └── utils/          # Currency, time, and date formatters
│   ├── .env.example
│   └── package.json
└── README.md
```

## Setup & Local Run

### 1. Prerequisites
- Node.js v18+
- MongoDB running locally (`mongodb://localhost:27017/`) or a MongoDB Atlas connection string.

### 2. Backend Setup
```bash
cd backend
cp .env.example .env   # Update MONGO_URI, JWT_SECRET, QR_SECRET as needed
npm install
npm run seed           # Populates Durgapur demo data & demo accounts
npm run dev            # Starts Express + Socket.io on http://localhost:5000
```

### 3. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev            # Starts Vite dev server on http://localhost:5173
```

## Development / Demo Accounts (Seeded)

> **Note:** These accounts are strictly for development/college project demonstration. Public registration only creates `passenger` accounts.

| Role      | Email                             | Password        |
| --------- | --------------------------------- | --------------- |
| Admin     | `admin@durgapurtransit.demo`      | `Admin@123`     |
| Driver 1  | `driver1@durgapurtransit.demo`    | `Driver@123`    |
| Driver 2  | `driver2@durgapurtransit.demo`    | `Driver@123`    |
| Passenger | `passenger1@durgapurtransit.demo` | `Passenger@123` |

## Key Implemented Features

1. **Role-Based Authentication & Security:** JWT + HTTP-only cookies, `bcryptjs` password hashing, rate limiting, `express-validator` validation, and strict backend role guards (`admin`, `driver`, `passenger`).
2. **Admin Dashboard:** Fleet bus CRUD, driver management & bus assignment, Durgapur stop & route sequence builder with Leaflet map preview, schedules with enable/disable toggle, booking management + QR verification, and Recharts analytics.
3. **Passenger Portal:** Bus search by source/destination/date (including intermediate stop pairs), interactive bus seat map with atomic seat locking (`$nin` + `$push` on `Trip.bookedSeats` preventing double-booking), booking history, and profile management.
4. **Simulated Dummy Payment Gateway (`paymentType: "DUMMY"`):** Supports UPI, Debit Card, Credit Card, and Net Banking simulation with explicit **Simulate Successful Payment** and **Simulate Failed Payment** flows. Never processes real money, never stores card numbers or CVVs, verifies booking ownership, and enforces idempotent confirmation.
5. **QR Ticket System:** Generates PNG/DataURL QR codes containing opaque verification tokens (`bookingReference` + HMAC token, zero PII), with print/download support and authorized staff verification (`/api/bookings/verify/:token`).
6. **Driver Dashboard & Real GPS:** View assigned bus/route/schedule, start & end trips, and share real browser GPS (`navigator.geolocation`) over Socket.io (clearly reports permission errors instead of fabricating coordinates).
