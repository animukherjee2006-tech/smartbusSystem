import { useEffect, useState } from 'react';
import { Search, Ticket, QrCode, XCircle, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import ConfirmModal from '../../components/ConfirmModal';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import EmptyState from '../../components/EmptyState';
import { formatCurrency } from '../../utils/formatters';

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [verifyCode, setVerifyCode] = useState('');
  const [verifyResult, setVerifyResult] = useState(null);
  const [verifying, setVerifying] = useState(false);

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const { toast } = useToast();

  const loadBookings = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/bookings', {
        params: { search: search || undefined, status: statusFilter || undefined },
      });
      setBookings(data.bookings || []);
    } catch {
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, [statusFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    loadBookings();
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!verifyCode.trim()) return;
    setVerifying(true);
    setVerifyResult(null);
    try {
      let token = verifyCode.trim();
      if (token.startsWith('{')) {
        try {
          const parsed = JSON.parse(token);
          token = parsed.token || parsed.ref || token;
        } catch {
          // Use raw string
        }
      }
      const { data } = await api.get(`/bookings/verify/${encodeURIComponent(token)}`);
      setVerifyResult(data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Ticket verification failed');
    } finally {
      setVerifying(false);
    }
  };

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
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Booking Management & Ticket Verification</h1>
        <p className="text-sm text-slate-500">Search bookings by ID, inspect demo payments, verify QR codes, or cancel trips</p>
      </div>

      {/* QR Ticket Verification Panel */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="flex items-center gap-2 mb-3">
          <QrCode className="w-5 h-5 text-indigo-600" />
          <h2 className="text-base font-bold text-slate-900">Verify Ticket Status</h2>
        </div>
        <form onSubmit={handleVerify} className="flex flex-wrap gap-3">
          <input
            type="text"
            value={verifyCode}
            onChange={(e) => setVerifyCode(e.target.value)}
            placeholder="Enter Booking Reference (e.g. DGP-...) or paste QR token JSON"
            className="flex-1 min-w-[240px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <button
            type="submit"
            disabled={verifying}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
          >
            {verifying ? 'Verifying...' : 'Verify Ticket'}
          </button>
        </form>

        {verifyResult && (
          <div
            className={`mt-4 p-4 rounded-xl border flex flex-wrap items-center justify-between gap-4 ${
              verifyResult.valid
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="text-sm">
                <div className="font-bold">
                  {verifyResult.valid ? 'VALID CONFIRMED TICKET' : `TICKET STATUS: ${verifyResult.ticket?.bookingStatus}`}
                </div>
                <div className="mt-1">
                  Ref: <span className="font-mono font-semibold">{verifyResult.ticket?.bookingReference}</span> • Passenger:{' '}
                  {verifyResult.ticket?.passengerName} • Bus: {verifyResult.ticket?.busNumber} • Seats:{' '}
                  {verifyResult.ticket?.seats?.join(', ')} • Date: {verifyResult.ticket?.journeyDate}
                </div>
              </div>
            </div>
            <StatusBadge status={verifyResult.ticket?.bookingStatus} />
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-3 items-center justify-between">
        <form onSubmit={handleSearch} className="flex items-center gap-2 flex-1 min-w-[220px] max-w-md">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Booking Reference..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <button type="submit" className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-sm font-medium">
            Search
          </button>
        </form>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="">All Statuses</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="PENDING">Pending Payment</option>
          <option value="FAILED">Payment Failed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : bookings.length === 0 ? (
        <EmptyState icon={Ticket} title="No bookings found" description="Bookings created by passengers will appear here." />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Booking ID</th>
                  <th className="px-5 py-3.5">Passenger</th>
                  <th className="px-5 py-3.5">Trip & Seats</th>
                  <th className="px-5 py-3.5">Fare</th>
                  <th className="px-5 py-3.5">Payment</th>
                  <th className="px-5 py-3.5">Ticket Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-slate-900">{b.bookingReference}</td>
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-slate-900">{b.passengerId?.name}</div>
                      <div className="text-xs text-slate-500">{b.passengerId?.phone}</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-slate-800">
                        {b.tripId?.busId?.busNumber} • {b.tripId?.journeyDate}
                      </div>
                      <div className="text-xs text-slate-500">
                        {b.tripId?.routeId?.routeCode} • Seats: {b.seats?.join(', ')}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-semibold">{formatCurrency(b.totalFare)}</td>
                    <td className="px-5 py-3.5">
                      {b.latestPayment ? (
                        <div>
                          <StatusBadge status={b.latestPayment.paymentStatus} />
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {b.latestPayment.paymentMethod} (DUMMY)
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Not attempted</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={b.bookingStatus} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {b.bookingStatus !== 'CANCELLED' && b.tripId?.status !== 'completed' && (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(b)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Booking"
        message={`Cancel booking ${cancelTarget?.bookingReference} and release seats ${cancelTarget?.seats?.join(', ')} back to inventory?`}
        confirmLabel="Confirm Cancellation"
        danger
        loading={cancelling}
        onConfirm={handleCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
