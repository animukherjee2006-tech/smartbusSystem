import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import RouteMap from '../../components/RouteMap';
import { formatCurrency, formatTime12h, todayISO } from '../../utils/formatters';

export default function RoutesDirectoryPage() {
  const [routes, setRoutes] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    Promise.all([api.get('/routes?activeOnly=true'), api.get('/schedules?activeOnly=true')])
      .then(([rRes, sRes]) => {
        const list = rRes.data.routes || [];
        setRoutes(list);
        setSchedules(sRes.data.schedules || []);
        if (list.length > 0) setSelected(list[0]);
      })
      .catch((err) => toast.error(err.response?.data?.message || 'Failed to load routes'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-center text-sm text-slate-500">Loading Durgapur routes...</div>;

  const routeSchedules = selected
    ? schedules.filter((s) => s.routeId?._id === selected._id)
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Durgapur Bus Routes & Timetable</h1>
        <p className="text-sm text-slate-500">Inspect stops, coordinates, and daily bus timings</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-3">
          {routes.map((r) => (
            <div
              key={r._id}
              onClick={() => setSelected(r)}
              className={`cursor-pointer bg-white rounded-2xl border p-4 transition ${
                selected?._id === r._id
                  ? 'border-indigo-600 ring-2 ring-indigo-100'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono text-xs font-bold">
                {r.routeCode}
              </span>
              <h3 className="font-bold text-slate-900 mt-1">{r.routeName}</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {r.source} → {r.destination} • {r.distance} km
              </p>
            </div>
          ))}
        </div>

        <div className="lg:col-span-7 space-y-4">
          {selected && (
            <>
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h2 className="font-bold text-slate-900">{selected.routeName}</h2>
                  <Link
                    to={`/passenger?source=${encodeURIComponent(selected.source)}&destination=${encodeURIComponent(selected.destination)}&date=${todayISO()}`}
                    className="text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    Book on this route →
                  </Link>
                </div>
                <RouteMap stops={selected.stops || []} heightClass="h-80" />
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <h3 className="text-sm font-bold text-slate-900 mb-3">Daily Timetable</h3>
                {routeSchedules.length === 0 ? (
                  <p className="text-sm text-slate-500">No active schedules on this route.</p>
                ) : (
                  <div className="divide-y divide-slate-100 text-sm">
                    {routeSchedules.map((sch) => (
                      <div key={sch._id} className="py-2.5 flex items-center justify-between">
                        <div>
                          <span className="font-semibold text-slate-900">{sch.busId?.busNumber}</span>{' '}
                          <span className="text-xs text-slate-500">({sch.busId?.busType})</span>
                        </div>
                        <div className="text-slate-700">
                          {formatTime12h(sch.departureTime)} – {formatTime12h(sch.arrivalTime)}
                        </div>
                        <div className="font-semibold text-indigo-600">{formatCurrency(sch.fare)}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
