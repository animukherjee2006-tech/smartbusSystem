import { useEffect, useState } from 'react';
import { Plus, CalendarClock, Power, Trash2, X } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import EmptyState from '../../components/EmptyState';
import { formatCurrency, formatTime12h } from '../../utils/formatters';

export default function AdminSchedulesPage() {
  const [schedules, setSchedules] = useState([]);
  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    busId: '',
    routeId: '',
    driverId: '',
    departureTime: '08:30',
    arrivalTime: '09:15',
    fare: 25,
  });
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const loadData = async () => {
    setLoading(true);
    try {
      const [sRes, bRes, rRes, dRes] = await Promise.all([
        api.get('/schedules'),
        api.get('/buses'),
        api.get('/routes'),
        api.get('/drivers'),
      ]);
      setSchedules(sRes.data.schedules || []);
      setBuses(bRes.data.buses || []);
      setRoutes(rRes.data.routes || []);
      setDrivers(dRes.data.drivers || []);
    } catch {
      toast.error('Failed to load schedules');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/schedules', {
        ...form,
        fare: Number(form.fare),
      });
      toast.success('Schedule created');
      setModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create schedule');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id) => {
    try {
      const { data } = await api.patch(`/schedules/${id}/toggle`);
      toast.success(data.message);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update schedule');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/schedules/${id}`);
      toast.success('Schedule deleted');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to delete schedule');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Schedule Management</h1>
          <p className="text-sm text-slate-500">Assign buses, routes, drivers, departure times, and ticket fares</p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-xs"
        >
          <Plus className="w-4 h-4" />
          Add Schedule
        </button>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : schedules.length === 0 ? (
        <EmptyState icon={CalendarClock} title="No schedules created" description="Create a schedule linking a bus, route, and driver." />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Route</th>
                  <th className="px-5 py-3.5">Bus</th>
                  <th className="px-5 py-3.5">Driver</th>
                  <th className="px-5 py-3.5">Timings</th>
                  <th className="px-5 py-3.5">Fare</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {schedules.map((sch) => (
                  <tr key={sch._id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">{sch.routeId?.routeCode}</div>
                      <div className="text-xs text-slate-500">{sch.routeId?.source} → {sch.routeId?.destination}</div>
                    </td>
                    <td className="px-5 py-3.5 font-medium">{sch.busId?.busNumber} ({sch.busId?.busType})</td>
                    <td className="px-5 py-3.5 text-slate-700">{sch.driverId?.userId?.name}</td>
                    <td className="px-5 py-3.5 text-slate-700">
                      {formatTime12h(sch.departureTime)} – {formatTime12h(sch.arrivalTime)}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-900">{formatCurrency(sch.fare)}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={sch.isActive ? 'active' : 'inactive'} label={sch.isActive ? 'Enabled' : 'Disabled'} />
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => handleToggle(sch._id)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                        title={sch.isActive ? 'Disable schedule' : 'Enable schedule'}
                      >
                        <Power className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(sch._id)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                        title="Delete schedule"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">Create Schedule</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Route</label>
                <select
                  required
                  value={form.routeId}
                  onChange={(e) => setForm({ ...form, routeId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="">-- Select route --</option>
                  {routes.map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.routeCode} — {r.routeName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Bus</label>
                  <select
                    required
                    value={form.busId}
                    onChange={(e) => setForm({ ...form, busId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="">-- Select bus --</option>
                    {buses.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.busNumber} ({b.busType})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Driver</label>
                  <select
                    required
                    value={form.driverId}
                    onChange={(e) => setForm({ ...form, driverId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="">-- Select driver --</option>
                    {drivers.map((d) => (
                      <option key={d._id} value={d._id}>
                        {d.userId?.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Departure</label>
                  <input
                    type="time"
                    required
                    value={form.departureTime}
                    onChange={(e) => setForm({ ...form, departureTime: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Arrival</label>
                  <input
                    type="time"
                    required
                    value={form.arrivalTime}
                    onChange={(e) => setForm({ ...form, arrivalTime: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Fare (₹)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={form.fare}
                    onChange={(e) => setForm({ ...form, fare: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">
                  {saving ? 'Saving...' : 'Create Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
