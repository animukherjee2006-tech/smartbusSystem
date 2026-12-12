import { useState } from 'react';
import { QrCode, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import { formatCurrency } from '../../utils/formatters';

export default function DriverTicketVerifyPage() {
  const [input, setInput] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      let token = input.trim();
      if (token.startsWith('{')) {
        try {
          const parsed = JSON.parse(token);
          token = parsed.token || parsed.ref || token;
        } catch {
          // keep raw string
        }
      }
      const { data } = await api.get(`/bookings/verify/${encodeURIComponent(token)}`);
      setResult(data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Ticket not found or invalid');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Verify Passenger Ticket</h1>
        <p className="text-sm text-slate-500">
          Validate passenger boarding tickets using Booking Reference or QR verification token
        </p>
      </div>

      <form onSubmit={handleVerify} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <QrCode className="w-5 h-5 text-indigo-600" />
          Ticket Lookup
        </div>
        <input
          type="text"
          required
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Enter Booking Reference (e.g. DGP-...) or QR JSON"
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
        >
          {loading ? 'Checking...' : 'Validate Ticket'}
        </button>
      </form>

      {result && (
        <div
          className={`rounded-2xl border p-6 space-y-3 ${
            result.valid ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              {result.valid ? 'Valid Confirmed Ticket' : 'Ticket Not Confirmed'}
            </div>
            <StatusBadge status={result.ticket?.bookingStatus} />
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm pt-2">
            <div>
              <span className="text-xs text-slate-500 block">Booking Ref</span>
              <span className="font-mono font-bold">{result.ticket?.bookingReference}</span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Passenger</span>
              <span className="font-semibold">{result.ticket?.passengerName}</span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Bus & Date</span>
              <span>{result.ticket?.busNumber} • {result.ticket?.journeyDate}</span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Seats & Fare</span>
              <span>
                {result.ticket?.seats?.join(', ')} ({formatCurrency(result.ticket?.totalFare)})
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
