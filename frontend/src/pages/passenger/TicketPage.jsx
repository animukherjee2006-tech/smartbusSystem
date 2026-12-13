import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Printer, Download, CheckCircle2, ArrowLeft, Bus } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import { formatCurrency, formatTime12h } from '../../utils/formatters';

export default function TicketPage() {
  const { bookingId } = useParams();
  const [booking, setBooking] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    api
      .get(`/bookings/${bookingId}`)
      .then((res) => {
        setBooking(res.data.booking);
        setPayments(res.data.payments || []);
      })
      .catch((err) => toast.error(err.response?.data?.message || 'Failed to load ticket'))
      .finally(() => setLoading(false));
  }, [bookingId]);

  const handleDownloadTicket = () => {
    if (!booking?.qrCodeDataUrl) return;
    const link = document.createElement('a');
    link.href = booking.qrCodeDataUrl;
    link.download = `ticket-${booking.bookingReference}.png`;
    link.click();
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading digital ticket...</div>;
  }

  if (!booking) {
    return <div className="p-8 text-center text-sm text-slate-600">Ticket not found.</div>;
  }

  const successPayment = payments.find((p) => p.paymentStatus === 'SUCCESS');

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <Link
          to="/passenger/tickets"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to My Tickets
        </Link>

        {booking.bookingStatus === 'CONFIRMED' && (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadTicket}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700"
            >
              <Download className="w-4 h-4" />
              Download QR
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
            >
              <Printer className="w-4 h-4" />
              Print Ticket
            </button>
          </div>
        )}
      </div>

      {booking.bookingStatus === 'CONFIRMED' && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3 text-emerald-900 no-print">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <div className="text-sm">
            <span className="font-bold">Booking Confirmed!</span> Present this QR ticket when boarding your bus.
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-slate-900 text-white px-6 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-indigo-600">
              <Bus className="w-5 h-5" />
            </span>
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-400">
                Durgapur Transit E-Ticket
              </div>
              <div className="text-lg font-bold font-mono">{booking.bookingReference}</div>
            </div>
          </div>
          <StatusBadge status={booking.bookingStatus} />
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-8 grid grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-xs text-slate-500">Passenger Name</div>
              <div className="font-semibold text-slate-900">{booking.passengerId?.name}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Bus Number</div>
              <div className="font-semibold text-slate-900">
                {booking.tripId?.busId?.busNumber} ({booking.tripId?.busId?.busType})
              </div>
            </div>
            <div className="col-span-2">
              <div className="text-xs text-slate-500">Route</div>
              <div className="font-semibold text-slate-900">{booking.tripId?.routeId?.routeName}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Source</div>
              <div className="font-medium text-slate-800">{booking.tripId?.routeId?.source}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Destination</div>
              <div className="font-medium text-slate-800">{booking.tripId?.routeId?.destination}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Journey Date</div>
              <div className="font-semibold text-slate-900">{booking.tripId?.journeyDate}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Departure Time</div>
              <div className="font-semibold text-slate-900">
                {formatTime12h(booking.tripId?.scheduleId?.departureTime)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Seat Numbers</div>
              <div className="font-bold text-indigo-600">{booking.seats?.join(', ')}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Total Fare</div>
              <div className="font-bold text-slate-900">{formatCurrency(booking.totalFare)}</div>
            </div>
            {successPayment && (
              <div className="col-span-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
                Demo Payment Ref: <span className="font-mono">{successPayment.transactionReference}</span> ({successPayment.paymentMethod} • DUMMY)
              </div>
            )}
          </div>

          <div className="md:col-span-4 flex flex-col items-center justify-center border-t md:border-t-0 md:border-l border-slate-200 pt-5 md:pt-0 md:pl-6">
            {booking.qrCodeDataUrl ? (
              <>
                <img
                  src={booking.qrCodeDataUrl}
                  alt={`QR code for ${booking.bookingReference}`}
                  className="w-44 h-44 rounded-xl border border-slate-200 p-2 bg-white"
                />
                <span className="mt-2 text-[11px] font-mono text-slate-400">
                  Opaque Verification QR
                </span>
              </>
            ) : (
              <div className="text-center text-xs text-slate-500 py-8">
                QR code is generated once dummy payment succeeds.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
