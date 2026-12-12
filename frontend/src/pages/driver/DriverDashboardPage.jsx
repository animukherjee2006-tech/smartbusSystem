import { useEffect, useRef, useState } from 'react';
import {
  Bus,
  MapPin,
  Play,
  Square,
  Navigation,
  AlertTriangle,
  Clock,
  UserCheck,
} from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import RouteMap from '../../components/RouteMap';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { formatTime12h } from '../../utils/formatters';

export default function DriverDashboardPage() {
  const [driver, setDriver] = useState(null);
  const [trips, setTrips] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [loading, setLoading] = useState(true);

  const [gpsSharing, setGpsSharing] = useState(false);
  const [gpsStatusMsg, setGpsStatusMsg] = useState('');
  const [gpsError, setGpsError] = useState('');
  const [lastCoords, setLastCoords] = useState(null);
  const watchIdRef = useRef(null);

  const { toast } = useToast();

  const loadDriverData = async () => {
    setLoading(true);
    try {
      const [dRes, tRes] = await Promise.all([
        api.get('/drivers/me'),
        api.get('/trips/driver/my-trips'),
      ]);
      setDriver(dRes.data.driver);
      const tList = tRes.data.trips || [];
      setTrips(tList);
      if (tList.length > 0) {
        const activeOrFirst = tList.find((t) => t.status === 'in-progress') || tList[0];
        setSelectedTrip(activeOrFirst);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load driver dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDriverData();
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const stopGpsWatch = () => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setGpsSharing(false);
  };

  const handleStartTrip = async (tripId) => {
    try {
      const { data } = await api.patch(`/trips/${tripId}/start`);
      toast.success('Trip started');
      setTrips((prev) => prev.map((t) => (t._id === tripId ? data.trip : t)));
      setSelectedTrip(data.trip);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to start trip');
    }
  };

  const handleEndTrip = async (tripId) => {
    try {
      stopGpsWatch();
      const { data } = await api.patch(`/trips/${tripId}/end`);
      toast.success('Trip completed');
      setTrips((prev) => prev.map((t) => (t._id === tripId ? data.trip : t)));
      setSelectedTrip(data.trip);
      setLastCoords(null);
      setGpsStatusMsg('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to end trip');
    }
  };

  const startGpsSharing = (trip) => {
    setGpsError('');
    setGpsStatusMsg('');

    if (!('geolocation' in navigator)) {
      setGpsError('Browser geolocation is not supported on this device. No GPS coordinates fabricated.');
      return;
    }

    setGpsSharing(true);
    setGpsStatusMsg('Requesting real browser GPS permission...');

    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const { latitude, longitude, speed } = pos.coords;
        const coords = {
          latitude,
          longitude,
          speed: speed ?? null,
          updatedAt: new Date().toISOString(),
        };
        setLastCoords(coords);
        setGpsError('');
        setGpsStatusMsg(
          `Sharing real GPS (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`
        );
        try {
          await api.post('/location/update', {
            tripId: trip._id,
            latitude,
            longitude,
            speed: speed ?? null,
          });
        } catch (err) {
          setGpsError(err.response?.data?.message || 'Failed to push GPS update to server');
        }
      },
      (err) => {
        stopGpsWatch();
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError(
            'GPS permission denied by browser. Please allow location access to share live bus coordinates.'
          );
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setGpsError('GPS position unavailable from this device/browser.');
        } else {
          setGpsError(`GPS error: ${err.message}`);
        }
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
    );
  };

  if (loading) return <TableSkeleton rows={5} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Driver Operations Dashboard</h1>
        <p className="text-sm text-slate-500">
          View your assigned bus, daily schedule, trip controls, and real browser GPS sharing
        </p>
      </div>

      {/* Driver & Assigned Bus Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase">
            <UserCheck className="w-4 h-4 text-indigo-600" />
            Driver Profile
          </div>
          <div className="mt-2 font-bold text-slate-900">{driver?.userId?.name}</div>
          <div className="text-xs text-slate-500 mt-0.5">License: {driver?.licenseNumber}</div>
          <div className="mt-2">
            <StatusBadge status={driver?.availability} />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase">
            <Bus className="w-4 h-4 text-sky-600" />
            Assigned Bus
          </div>
          {driver?.assignedBus ? (
            <>
              <div className="mt-2 font-bold text-slate-900">
                {driver.assignedBus.busNumber} ({driver.assignedBus.busType})
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                Reg: {driver.assignedBus.registrationNumber} • {driver.assignedBus.capacity} seats
              </div>
            </>
          ) : (
            <div className="mt-2 text-sm text-slate-500">No default bus assigned</div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase">
            <MapPin className="w-4 h-4 text-emerald-600" />
            Assigned Route
          </div>
          {driver?.assignedBus?.assignedRoute ? (
            <>
              <div className="mt-2 font-bold text-slate-900">
                {driver.assignedBus.assignedRoute.routeCode}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {driver.assignedBus.assignedRoute.routeName}
              </div>
            </>
          ) : (
            <div className="mt-2 text-sm text-slate-500">Route shown per scheduled trip below</div>
          )}
        </div>
      </div>

      {/* Upcoming Trips & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-3">
          <h2 className="text-base font-bold text-slate-900">Daily Schedule & Upcoming Trips</h2>
          {trips.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 text-sm text-slate-500">
              No trips scheduled for today or upcoming dates.
            </div>
          ) : (
            trips.map((trip) => (
              <div
                key={trip._id}
                onClick={() => setSelectedTrip(trip)}
                className={`cursor-pointer bg-white rounded-2xl border p-4 transition ${
                  selectedTrip?._id === trip._id
                    ? 'border-indigo-600 ring-2 ring-indigo-100'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold text-xs">
                        {trip.busId?.busNumber}
                      </span>
                      <span className="text-xs font-medium text-slate-500">{trip.journeyDate}</span>
                      <StatusBadge status={trip.status} />
                    </div>
                    <h3 className="font-bold text-slate-900 mt-1.5">{trip.routeId?.routeName}</h3>
                    <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {formatTime12h(trip.scheduleId?.departureTime)} –{' '}
                        {formatTime12h(trip.scheduleId?.arrivalTime)}
                      </span>
                      <span>Booked: {trip.bookedSeats?.length || 0} seats</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2" onClick={(e) => e.stopPropagation()}>
                    {trip.status === 'scheduled' && (
                      <button
                        type="button"
                        onClick={() => handleStartTrip(trip._id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Start Trip
                      </button>
                    )}
                    {trip.status === 'in-progress' && (
                      <button
                        type="button"
                        onClick={() => handleEndTrip(trip._id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                      >
                        <Square className="w-3.5 h-3.5" />
                        End Trip
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Route Map & Browser GPS Controls */}
        <div className="lg:col-span-6 space-y-4">
          {selectedTrip && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Route & Stops: {selectedTrip.routeId?.routeCode}
                  </h2>
                  <p className="text-xs text-slate-500">{selectedTrip.routeId?.routeName}</p>
                </div>

                {selectedTrip.status === 'in-progress' && (
                  <div>
                    {!gpsSharing ? (
                      <button
                        type="button"
                        onClick={() => startGpsSharing(selectedTrip)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        Share Browser GPS
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={stopGpsWatch}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 text-white text-xs font-semibold"
                      >
                        Stop GPS Sharing
                      </button>
                    )}
                  </div>
                )}
              </div>

              {gpsStatusMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
                  {gpsStatusMsg}
                </div>
              )}

              {gpsError && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                  <span>{gpsError}</span>
                </div>
              )}

              <RouteMap
                stops={selectedTrip.routeId?.stops || []}
                liveLocation={lastCoords}
                busNumber={selectedTrip.busId?.busNumber}
                heightClass="h-72"
              />

              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold text-slate-500 uppercase">Route Stops</h3>
                <div className="flex flex-wrap gap-2">
                  {(selectedTrip.routeId?.stops || []).map((st) => (
                    <span
                      key={st.sequence}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-medium text-slate-700"
                    >
                      {st.sequence}. {st.stopId?.stopName}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
