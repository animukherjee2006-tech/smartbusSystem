import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ToastContainer from './components/ToastContainer';
import ProtectedRoute from './routes/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';

import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

import AdminOverviewPage from './pages/admin/AdminOverviewPage';
import AdminBusesPage from './pages/admin/AdminBusesPage';
import AdminDriversPage from './pages/admin/AdminDriversPage';
import AdminRoutesPage from './pages/admin/AdminRoutesPage';
import AdminSchedulesPage from './pages/admin/AdminSchedulesPage';
import AdminBookingsPage from './pages/admin/AdminBookingsPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';

import PassengerSearchPage from './pages/passenger/PassengerSearchPage';
import TripDetailsPage from './pages/passenger/TripDetailsPage';
import DummyPaymentPage from './pages/passenger/DummyPaymentPage';
import TicketPage from './pages/passenger/TicketPage';
import MyTicketsPage from './pages/passenger/MyTicketsPage';
import RoutesDirectoryPage from './pages/passenger/RoutesDirectoryPage';
import PassengerProfilePage from './pages/passenger/PassengerProfilePage';

import DriverDashboardPage from './pages/driver/DriverDashboardPage';
import DriverTicketVerifyPage from './pages/driver/DriverTicketVerifyPage';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <ToastContainer />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Admin Portal */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin" element={<DashboardLayout role="admin" />}>
              <Route index element={<AdminOverviewPage />} />
              <Route path="buses" element={<AdminBusesPage />} />
              <Route path="drivers" element={<AdminDriversPage />} />
              <Route path="routes" element={<AdminRoutesPage />} />
              <Route path="schedules" element={<AdminSchedulesPage />} />
              <Route path="bookings" element={<AdminBookingsPage />} />
              <Route path="reports" element={<AdminReportsPage />} />
            </Route>
          </Route>

          {/* Passenger Portal */}
          <Route element={<ProtectedRoute allowedRoles={['passenger']} />}>
            <Route path="/passenger" element={<DashboardLayout role="passenger" />}>
              <Route index element={<PassengerSearchPage />} />
              <Route path="routes" element={<RoutesDirectoryPage />} />
              <Route path="trips/:tripId" element={<TripDetailsPage />} />
              <Route path="payment/:bookingId" element={<DummyPaymentPage />} />
              <Route path="ticket/:bookingId" element={<TicketPage />} />
              <Route path="tickets" element={<MyTicketsPage />} />
              <Route path="profile" element={<PassengerProfilePage />} />
            </Route>
          </Route>

          {/* Driver Portal */}
          <Route element={<ProtectedRoute allowedRoles={['driver']} />}>
            <Route path="/driver" element={<DashboardLayout role="driver" />}>
              <Route index element={<DriverDashboardPage />} />
              <Route path="verify" element={<DriverTicketVerifyPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </ToastProvider>
  );
}
