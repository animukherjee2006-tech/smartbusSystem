import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bus,
  Users,
  MapPin,
  Ticket,
  IndianRupee,
  Activity,
  UserCheck,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { CardSkeleton } from '../../components/LoadingSkeleton';
import StatusBadge from '../../components/StatusBadge';
import { formatCurrency } from '../../utils/formatters';

export default function AdminOverviewPage() {
  const [data, setData] = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    Promise.all([api.get('/reports/overview'), api.get('/bookings')])
      .then(([repRes, bookRes]) => {
        setData(repRes.data);
        setRecentBookings((bookRes.data.bookings || []).slice(0, 6));
      })
      .catch((err) => {
        toast.error(err.response?.data?.message || 'Failed to load admin overview');
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <CardSkeleton count={4} />
        <CardSkeleton count={3} />
      </div>
    );
  }

  const stats = data?.stats || {};
  const cards = [
    { label: 'Total Buses', value: stats.totalBuses ?? 0, sub: `${stats.activeBuses ?? 0} active`, icon: Bus, tone: 'bg-indigo-50 text-indigo-600' },
    { label: 'Total Drivers', value: stats.totalDrivers ?? 0, sub: 'Registered staff', icon: UserCheck, tone: 'bg-sky-50 text-sky-600' },
    { label: 'Passengers', value: stats.totalPassengers ?? 0, sub: 'Registered accounts', icon: Users, tone: 'bg-violet-50 text-violet-600' },
    { label: 'Total Routes', value: stats.totalRoutes ?? 0, sub: 'Durgapur network', icon: MapPin, tone: 'bg-amber-50 text-amber-600' },
    { label: 'Active Buses', value: stats.activeBuses ?? 0, sub: 'Ready for dispatch', icon: Activity, tone: 'bg-emerald-50 text-emerald-600' },
    { label: 'Total Bookings', value: stats.totalBookings ?? 0, sub: `${stats.confirmedBookings ?? 0} confirmed`, icon: Ticket, tone: 'bg-pink-50 text-pink-600' },
    {
      label: "Today's Demo Revenue",
      value: formatCurrency(stats.todayRevenue),
      sub: `${stats.todaySuccessPayments ?? 0} successful today`,
      icon: IndianRupee,
      tone: 'bg-emerald-50 text-emerald-700',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="text-sm text-slate-500">
            Centralized Durgapur Smart Public Bus operations overview
          </p>
        </div>
        <Link
          to="/admin/schedules"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
        >
          Manage Schedules
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  {c.label}
                </span>
                <span className={`p-2 rounded-xl ${c.tone}`}>
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-3 text-2xl font-bold text-slate-900">{c.value}</div>
              <div className="mt-1 text-xs text-slate-500">{c.sub}</div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="text-base font-bold text-slate-900 mb-4">Popular Routes (Confirmed Bookings)</h2>
          {data?.popularRoutes?.length ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.popularRoutes}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="routeCode" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="bookings" fill="#4f46e5" radius={[6, 6, 0, 0]} name="Bookings" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-12 text-center">
              No confirmed bookings yet. Bookings will appear here once passengers complete demo payments.
            </p>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">Recent Bookings</h2>
            <Link to="/admin/bookings" className="text-xs font-semibold text-indigo-600 hover:underline">
              View all
            </Link>
          </div>
          {recentBookings.length === 0 ? (
            <p className="text-sm text-slate-500 py-12 text-center">No bookings recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-500 border-b border-slate-200">
                    <th className="pb-2 font-semibold">Ref</th>
                    <th className="pb-2 font-semibold">Passenger</th>
                    <th className="pb-2 font-semibold">Amount</th>
                    <th className="pb-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentBookings.map((b) => (
                    <tr key={b._id}>
                      <td className="py-2.5 font-mono text-xs font-semibold text-slate-800">
                        {b.bookingReference}
                      </td>
                      <td className="py-2.5 text-slate-700">{b.passengerId?.name}</td>
                      <td className="py-2.5 font-medium">{formatCurrency(b.totalFare)}</td>
                      <td className="py-2.5">
                        <StatusBadge status={b.bookingStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
