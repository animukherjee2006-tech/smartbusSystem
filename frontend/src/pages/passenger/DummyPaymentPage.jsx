import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
  ShieldAlert,
  Smartphone,
  CreditCard,
  Landmark,
  CheckCircle2,
  XCircle,
  RotateCcw,
} from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatTime12h } from '../../utils/formatters';

const METHODS = [
  { id: 'UPI', label: 'UPI', icon: Smartphone },
  { id: 'DEBIT_CARD', label: 'Debit Card', icon: CreditCard },
  { id: 'CREDIT_CARD', label: 'Credit Card', icon: CreditCard },
  { id: 'NET_BANKING', label: 'Net Banking', icon: Landmark },
];

export default function DummyPaymentPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [method, setMethod] = useState('UPI');
  const [processing, setProcessing] = useState(false);
  const [failedState, setFailedState] = useState(null);

  // Ephemeral local test inputs (card number & CVV are NEVER persisted)
  const [upiId, setUpiId] = useState('demo@upi');
  const [cardNumber, setCardNumber] = useState('4111 1111 1111 4242');
  const [cardHolder, setCardHolder] = useState('Demo Passenger');
  const [expiry, setExpiry] = useState('12/28');
  const [cvv, setCvv] = useState('123');
  const [bankName, setBankName] = useState('Demo State Bank of India');

  useEffect(() => {
    api
      .get(`/bookings/${bookingId}`)
      .then((res) => {
        const b = res.data.booking;
        setBooking(b);
        if (b.bookingStatus === 'CONFIRMED') {
          navigate(`/passenger/ticket/${b._id}`, { replace: true });
        }
      })
      .catch((err) => toast.error(err.response?.data?.message || 'Unable to load booking'))
      .finally(() => setLoading(false));
  }, [bookingId]);

  const buildMethodDetails = () => {
    if (method === 'UPI') return { upiId };
    if (method === 'DEBIT_CARD' || method === 'CREDIT_CARD') {
      return { cardNumber, cardHolder, expiry, cvv };
    }
    return { bankName };
  };

  const handleSimulate = async (outcome) => {
    setProcessing(true);
    setFailedState(null);
    try {
      const { data } = await api.post('/payments/simulate', {
        bookingId,
        paymentMethod: method,
        outcome,
        details: buildMethodDetails(),
      });

      if (data.paymentStatus === 'SUCCESS') {
        toast.success('Simulated payment succeeded! Ticket confirmed.');
        navigate(`/passenger/ticket/${bookingId}`, { replace: true });
      } else {
        setBooking(data.booking);
        setFailedState({
          transactionReference: data.payment?.transactionReference,
          message: data.message || 'Simulated payment failed. Ticket is not confirmed.',
        });
        toast.error('Simulated payment failed');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment simulation error');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading payment gateway...</div>;
  }

  if (!booking) {
    return (
      <div className="p-8 text-center text-sm text-slate-600">
        Booking not found.{' '}
        <Link to="/passenger/tickets" className="text-indigo-600 font-semibold">
          Go to My Tickets
        </Link>
      </div>
    );
  }

  if (failedState) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-2xl border border-rose-200 p-8 text-center shadow-sm">
        <div className="mx-auto w-14 h-14 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
          <XCircle className="w-8 h-8" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">Simulated Payment Failed</h1>
        <p className="text-sm text-slate-600 mt-2">{failedState.message}</p>
        <div className="mt-4 p-3 rounded-xl bg-slate-50 text-xs text-slate-600 font-mono">
          Booking: {booking.bookingReference} • Demo Txn: {failedState.transactionReference}
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => setFailedState(null)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
          >
            <RotateCcw className="w-4 h-4" />
            Retry Payment
          </button>
          <Link
            to="/passenger/tickets"
            className="px-5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700"
          >
            My Bookings
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-amber-900">
        <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" />
        <div className="text-sm">
          <span className="font-bold">SIMULATED DUMMY PAYMENT GATEWAY:</span> This interface is strictly for college project demonstration. No real money is charged, and test card numbers/CVVs are never stored.
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Order / Booking Summary */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-4 h-fit">
          <h2 className="text-base font-bold text-slate-900 border-b border-slate-200 pb-3">
            Journey & Fare Summary
          </h2>
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Booking ID</span>
              <span className="font-mono font-bold text-slate-900">{booking.bookingReference}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Bus</span>
              <span className="font-semibold text-slate-800">
                {booking.tripId?.busId?.busNumber} ({booking.tripId?.busId?.busType})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Route</span>
              <span className="font-medium text-right text-slate-800">
                {booking.tripId?.routeId?.source} → {booking.tripId?.routeId?.destination}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Date & Time</span>
              <span className="font-medium text-slate-800">
                {booking.tripId?.journeyDate} • {formatTime12h(booking.tripId?.scheduleId?.departureTime)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Seats ({booking.seatCount})</span>
              <span className="font-semibold text-indigo-600">{booking.seats?.join(', ')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Base Fare (per seat)</span>
              <span>{formatCurrency(booking.baseFare)}</span>
            </div>
            <div className="border-t border-slate-200 pt-3 flex justify-between items-center">
              <span className="font-bold text-slate-900">Total Amount</span>
              <span className="text-xl font-bold text-indigo-600">
                {formatCurrency(booking.totalFare)}
              </span>
            </div>
          </div>
        </div>

        {/* Payment Method & Simulation Controls */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-900">Select Demo Payment Method</h2>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {METHODS.map((m) => {
              const Icon = m.icon;
              const active = method === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border text-xs font-semibold transition ${
                    active
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {m.label}
                </button>
              );
            })}
          </div>

          {method === 'UPI' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Demo UPI ID</label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="demo@upi"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <p className="text-xs text-slate-400 mt-1">Example: demo@upi or passenger@okicici</p>
            </div>
          )}

          {(method === 'DEBIT_CARD' || method === 'CREDIT_CARD') && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Test Card Number (Not stored)
                </label>
                <input
                  type="text"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Expiry</label>
                  <input
                    type="text"
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="col-span-1">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Test CVV</label>
                  <input
                    type="password"
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value)}
                    maxLength={4}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="col-span-1">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Name</label>
                  <input
                    type="text"
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {method === 'NET_BANKING' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Select Demo Bank</label>
              <select
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="Demo State Bank of India">Demo State Bank of India</option>
                <option value="Demo HDFC Bank">Demo HDFC Bank</option>
                <option value="Demo ICICI Bank">Demo ICICI Bank</option>
                <option value="Demo Axis Bank">Demo Axis Bank</option>
              </select>
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={processing}
              onClick={() => handleSimulate('SUCCESS')}
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              {processing ? 'Processing...' : 'Simulate Successful Payment'}
            </button>
            <button
              type="button"
              disabled={processing}
              onClick={() => handleSimulate('FAILED')}
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold shadow-sm disabled:opacity-60"
            >
              <XCircle className="w-4 h-4" />
              {processing ? 'Processing...' : 'Simulate Failed Payment'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
