import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ticket, QrCode, CreditCard, XCircle } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import ConfirmModal from '../../components/ConfirmModal';
import EmptyState from '../../components/EmptyState';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { formatCurrency, formatTime12h } from '../../utils/formatters';

export default function MyTicketsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const { toast } = useToast();

  const loadBookings = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/bookings/my');
      setBookings(data.bookings || []);
    } catch {
      toast.error('Failed to load your bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await api.patch(`/bookings/${cancelTarget._id}/cancel`);
      toast.success('Booking cancelled and seats released');
      setCancelTarget(null);
      loadBookings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to cancel booking');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Tickets & Booking History</h1>
          <p className="text-sm text-slate-500">View confirmed QR tickets, retry unpaid bookings, or cancel trips</p>
        </div>
        <Link
          to="/passenger"
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
        >
          Book New Trip
        </Link>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title="No bookings yet"
          description="Search for Durgapur buses and reserve seats to see your tickets here."
          action={
            <Link to="/passenger" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">
              Search Buses
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b._id} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-800">
                    {b.bookingReference}
                  </span>
                  <StatusBadge status={b.bookingStatus} />
                </div>
                <h3 className="font-bold text-slate-900">
                  {b.tripId?.routeId?.source} → {b.tripId?.routeId?.destination}
                </h3>
                <p className="text-sm text-slate-600">
                  Bus {b.tripId?.busId?.busNumber} • {b.tripId?.journeyDate} •{' '}
                  {formatTime12h(b.tripId?.scheduleId?.departureTime)} • Seats:{' '}
                  <span className="font-semibold text-indigo-600">{b.seats?.join(', ')}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="text-right mr-2">
                  <div className="text-xs text-slate-500">Total Fare</div>
                  <div className="text-lg font-bold text-slate-900">{formatCurrency(b.totalFare)}</div>
                </div>

                {b.bookingStatus === 'CONFIRMED' && (
                  <Link
                    to={`/passenger/ticket/${b._id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                  >
                    <QrCode className="w-4 h-4" />
                    View QR Ticket
                  </Link>
                )}

                {(b.bookingStatus === 'PENDING' || b.bookingStatus === 'FAILED') && (
                  <Link
                    to={`/passenger/payment/${b._id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    <CreditCard className="w-4 h-4" />
                    {b.bookingStatus === 'FAILED' ? 'Retry Payment' : 'Pay Now'}
                  </Link>
                )}

                {b.bookingStatus !== 'CANCELLED' && b.tripId?.status !== 'completed' && (
                  <button
                    type="button"
                    onClick={() => setCancelTarget(b)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold"
                  >
                    <XCircle className="w-4 h-4" />
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Booking"
        message={`Cancel booking ${cancelTarget?.bookingReference} and release seats ${cancelTarget?.seats?.join(', ')}?`}
        confirmLabel="Cancel Booking"
        danger
        loading={cancelling}
        onConfirm={handleCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
