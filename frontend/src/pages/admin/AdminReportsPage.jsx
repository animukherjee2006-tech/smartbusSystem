import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { CardSkeleton } from '../../components/LoadingSkeleton';
import { formatCurrency } from '../../utils/formatters';

export default function AdminReportsPage() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    api
      .get('/reports/overview')
      .then((res) => setReport(res.data))
      .catch((err) => toast.error(err.response?.data?.message || 'Failed to load reports'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <CardSkeleton count={4} />;

  const s = report?.stats || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reports & Analytics</h1>
        <p className="text-sm text-slate-500">
          Simulated demo payment revenue, route popularity, and bus seat utilization
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs font-semibold text-slate-500 uppercase">Total Bookings</div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{s.totalBookings ?? 0}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs font-semibold text-slate-500 uppercase">Successful Demo Payments</div>
          <div className="mt-2 text-2xl font-bold text-emerald-700">{s.successfulDemoPayments ?? 0}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs font-semibold text-slate-500 uppercase">Total Demo Revenue</div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{formatCurrency(s.totalRevenue)}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs font-semibold text-slate-500 uppercase">Today's Demo Revenue</div>
          <div className="mt-2 text-2xl font-bold text-indigo-600">{formatCurrency(s.todayRevenue)}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="text-base font-bold text-slate-900 mb-4">7-Day Demo Revenue Trend</h2>
          {report?.revenueTrend?.length ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={report.revenueTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="_id" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="revenue" stroke="#4f46e5" strokeWidth={2.5} name="Revenue (₹)" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-14 text-center">No successful demo payments recorded yet.</p>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="text-base font-bold text-slate-900 mb-4">Bus Utilization (Seats Sold)</h2>
          {report?.busUtilization?.length ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.busUtilization}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="busNumber" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="seatsBooked" fill="#0ea5e9" radius={[6, 6, 0, 0]} name="Seats Sold" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-14 text-center">No bus utilization data yet.</p>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <h2 className="text-base font-bold text-slate-900 mb-4">Popular Routes Breakdown</h2>
        {report?.popularRoutes?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                <tr>
                  <th className="pb-2.5">Code</th>
                  <th className="pb-2.5">Route Name</th>
                  <th className="pb-2.5">Bookings</th>
                  <th className="pb-2.5">Seats Sold</th>
                  <th className="pb-2.5">Demo Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.popularRoutes.map((r) => (
                  <tr key={r._id}>
                    <td className="py-2.5 font-mono text-xs font-bold text-indigo-600">{r.routeCode}</td>
                    <td className="py-2.5 font-medium text-slate-900">{r.routeName}</td>
                    <td className="py-2.5">{r.bookings}</td>
                    <td className="py-2.5">{r.seatsSold}</td>
                    <td className="py-2.5 font-semibold">{formatCurrency(r.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-slate-500">No route booking statistics available yet.</p>
        )}
      </div>
    </div>
  );
}
