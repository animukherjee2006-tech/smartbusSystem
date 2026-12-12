import { useEffect, useState } from 'react';
import { Plus, MapPin, Pencil, Trash2, ArrowUp, ArrowDown, X } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import RouteMap from '../../components/RouteMap';
import StatusBadge from '../../components/StatusBadge';
import { TableSkeleton } from '../../components/LoadingSkeleton';

export default function AdminRoutesPage() {
  const [routes, setRoutes] = useState([]);
  const [stops, setStops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRoute, setSelectedRoute] = useState(null);

  const [stopModal, setStopModal] = useState(false);
  const [stopForm, setStopForm] = useState({
    stopName: '',
    code: '',
    latitude: '23.5378',
    longitude: '87.3036',
    address: 'Durgapur, West Bengal',
  });

  const [routeModal, setRouteModal] = useState(false);
  const [editingRoute, setEditingRoute] = useState(null);
  const [routeForm, setRouteForm] = useState({
    routeName: '',
    routeCode: '',
    source: '',
    destination: '',
    distance: 10,
    stops: [],
  });
  const [pickStopId, setPickStopId] = useState('');
  const [saving, setSaving] = useState(false);

  const { toast } = useToast();

  const loadData = async () => {
    setLoading(true);
    try {
      const [rRes, sRes] = await Promise.all([api.get('/routes'), api.get('/stops')]);
      const rList = rRes.data.routes || [];
      setRoutes(rList);
      setStops(sRes.data.stops || []);
      if (rList.length > 0 && !selectedRoute) {
        setSelectedRoute(rList[0]);
      } else if (selectedRoute) {
        const refreshed = rList.find((r) => r._id === selectedRoute._id);
        setSelectedRoute(refreshed || rList[0] || null);
      }
    } catch {
      toast.error('Failed to load routes and stops');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateStop = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/stops', {
        ...stopForm,
        latitude: Number(stopForm.latitude),
        longitude: Number(stopForm.longitude),
      });
      toast.success('Bus stop created');
      setStopModal(false);
      setStopForm({ stopName: '', code: '', latitude: '23.5378', longitude: '87.3036', address: 'Durgapur, West Bengal' });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create stop');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteStop = async (id) => {
    try {
      await api.delete(`/stops/${id}`);
      toast.success('Stop deleted');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete stop');
    }
  };

  const openCreateRoute = () => {
    setEditingRoute(null);
    setRouteForm({
      routeName: '',
      routeCode: '',
      source: '',
      destination: '',
      distance: 10,
      stops: [],
    });
    setRouteModal(true);
  };

  const openEditRoute = (r) => {
    setEditingRoute(r);
    setRouteForm({
      routeName: r.routeName,
      routeCode: r.routeCode,
      source: r.source,
      destination: r.destination,
      distance: r.distance,
      stops: (r.stops || []).map((st, i) => ({
        stopId: st.stopId?._id || st.stopId,
        stopName: st.stopId?.stopName || 'Stop',
        sequence: i + 1,
        distanceFromStart: st.distanceFromStart || 0,
        estimatedMinutes: st.estimatedMinutes || 0,
      })),
    });
    setRouteModal(true);
  };

  const addStopToRouteForm = () => {
    if (!pickStopId) return;
    const stopObj = stops.find((s) => s._id === pickStopId);
    if (!stopObj) return;
    if (routeForm.stops.some((s) => s.stopId === pickStopId)) {
      toast.warning('Stop already in route sequence');
      return;
    }
    setRouteForm((prev) => ({
      ...prev,
      stops: [
        ...prev.stops,
        {
          stopId: stopObj._id,
          stopName: stopObj.stopName,
          sequence: prev.stops.length + 1,
          distanceFromStart: prev.stops.length * 2.5,
          estimatedMinutes: prev.stops.length * 8,
        },
      ],
    }));
    setPickStopId('');
  };

  const moveStop = (index, dir) => {
    const next = [...routeForm.stops];
    const swapIdx = index + dir;
    if (swapIdx < 0 || swapIdx >= next.length) return;
    [next[index], next[swapIdx]] = [next[swapIdx], next[index]];
    setRouteForm({
      ...routeForm,
      stops: next.map((s, idx) => ({ ...s, sequence: idx + 1 })),
    });
  };

  const removeStopFromRoute = (index) => {
    const next = routeForm.stops.filter((_, i) => i !== index).map((s, idx) => ({ ...s, sequence: idx + 1 }));
    setRouteForm({ ...routeForm, stops: next });
  };

  const handleSaveRoute = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        routeName: routeForm.routeName,
        routeCode: routeForm.routeCode,
        source: routeForm.source,
        destination: routeForm.destination,
        distance: Number(routeForm.distance),
        stops: routeForm.stops.map((s, idx) => ({
          stopId: s.stopId,
          sequence: idx + 1,
          distanceFromStart: Number(s.distanceFromStart || 0),
          estimatedMinutes: Number(s.estimatedMinutes || 0),
        })),
      };
      if (editingRoute) {
        await api.put(`/routes/${editingRoute._id}`, payload);
        toast.success('Route updated successfully');
      } else {
        await api.post('/routes', payload);
        toast.success('Route created successfully');
      }
      setRouteModal(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save route');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRoute = async (id) => {
    try {
      const { data } = await api.delete(`/routes/${id}`);
      toast.success(data.message);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete route');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Routes & Bus Stops</h1>
          <p className="text-sm text-slate-500">Configure Durgapur stops, coordinates, and ordered route paths</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setStopModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700"
          >
            <MapPin className="w-4 h-4" />
            Add Stop
          </button>
          <button
            type="button"
            onClick={openCreateRoute}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Create Route
          </button>
        </div>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-3">
            {routes.map((r) => (
              <div
                key={r._id}
                onClick={() => setSelectedRoute(r)}
                className={`cursor-pointer bg-white rounded-2xl border p-4 transition ${
                  selectedRoute?._id === r._id
                    ? 'border-indigo-500 ring-2 ring-indigo-100'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-mono text-xs font-bold">
                        {r.routeCode}
                      </span>
                      <StatusBadge status={r.isActive ? 'active' : 'inactive'} />
                    </div>
                    <h3 className="font-bold text-slate-900 mt-1.5">{r.routeName}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {r.source} → {r.destination} • {r.distance} km • {r.stops?.length || 0} stops
                    </p>
                  </div>
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => openEditRoute(r)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteRoute(r._id)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <h2 className="text-sm font-bold text-slate-900 mb-3">
                {selectedRoute ? `Route Map: ${selectedRoute.routeName}` : 'Select a route to preview map'}
              </h2>
              <RouteMap stops={selectedRoute?.stops || []} heightClass="h-80" />
              {selectedRoute?.stops?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {selectedRoute.stops.map((st) => (
                    <span
                      key={st.sequence}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-medium text-slate-700"
                    >
                      <span className="font-bold text-indigo-600">{st.sequence}.</span>
                      {st.stopId?.stopName}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <h2 className="text-sm font-bold text-slate-900 mb-3">Registered Bus Stops ({stops.length})</h2>
              <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 text-sm">
                {stops.map((s) => (
                  <div key={s._id} className="py-2 flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-slate-800">{s.stopName}</span>{' '}
                      <span className="text-xs font-mono text-slate-500">({s.code})</span>
                      <div className="text-xs text-slate-400">
                        {s.latitude.toFixed(4)}, {s.longitude.toFixed(4)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteStop(s._id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      title="Delete unused stop"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Stop Modal */}
      {stopModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">Add Bus Stop</h2>
              <button type="button" onClick={() => setStopModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateStop} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Stop Name</label>
                <input
                  type="text"
                  required
                  value={stopForm.stopName}
                  onChange={(e) => setStopForm({ ...stopForm, stopName: e.target.value })}
                  placeholder="Recol Park"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Stop Code</label>
                <input
                  type="text"
                  required
                  value={stopForm.code}
                  onChange={(e) => setStopForm({ ...stopForm, code: e.target.value })}
                  placeholder="RCL-PK"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Latitude</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={stopForm.latitude}
                    onChange={(e) => setStopForm({ ...stopForm, latitude: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Longitude</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={stopForm.longitude}
                    onChange={(e) => setStopForm({ ...stopForm, longitude: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
                <input
                  type="text"
                  value={stopForm.address}
                  onChange={(e) => setStopForm({ ...stopForm, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setStopModal(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">
                  {saving ? 'Saving...' : 'Add Stop'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create/Edit Route Modal */}
      {routeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                {editingRoute ? 'Edit Route' : 'Create Route'}
              </h2>
              <button type="button" onClick={() => setRouteModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveRoute} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Route Name</label>
                  <input
                    type="text"
                    required
                    value={routeForm.routeName}
                    onChange={(e) => setRouteForm({ ...routeForm, routeName: e.target.value })}
                    placeholder="City Centre - Steel Township"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Route Code</label>
                  <input
                    type="text"
                    required
                    value={routeForm.routeCode}
                    onChange={(e) => setRouteForm({ ...routeForm, routeCode: e.target.value })}
                    placeholder="DGP-R5"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Source</label>
                  <input
                    type="text"
                    required
                    value={routeForm.source}
                    onChange={(e) => setRouteForm({ ...routeForm, source: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Destination</label>
                  <input
                    type="text"
                    required
                    value={routeForm.destination}
                    onChange={(e) => setRouteForm({ ...routeForm, destination: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Distance (km)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.5"
                    required
                    value={routeForm.distance}
                    onChange={(e) => setRouteForm({ ...routeForm, distance: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4">
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Configure Stop Sequence
                </label>
                <div className="flex gap-2 mb-3">
                  <select
                    value={pickStopId}
                    onChange={(e) => setPickStopId(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="">-- Select a stop to append --</option>
                    {stops.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.stopName} ({s.code})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={addStopToRouteForm}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 text-white text-sm font-semibold"
                  >
                    Add Stop
                  </button>
                </div>

                {routeForm.stops.length > 0 && (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {routeForm.stops.map((st, idx) => (
                      <div key={st.stopId} className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 text-sm">
                        <span className="font-medium text-slate-800">
                          {idx + 1}. {st.stopName}
                        </span>
                        <div className="flex items-center gap-1">
                          <button type="button" onClick={() => moveStop(idx, -1)} className="p-1 text-slate-500 hover:text-slate-800">
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button type="button" onClick={() => moveStop(idx, 1)} className="p-1 text-slate-500 hover:text-slate-800">
                            <ArrowDown className="w-4 h-4" />
                          </button>
                          <button type="button" onClick={() => removeStopFromRoute(idx)} className="p-1 text-rose-500 hover:text-rose-700">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setRouteModal(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">
                  {saving ? 'Saving...' : 'Save Route'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
