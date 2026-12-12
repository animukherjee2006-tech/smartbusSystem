import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, Bus, Clock, MapPin, Navigation, Ticket } from 'lucide-react';
import api from '../../services/api';
import { getSocket } from '../../services/socket';
import { useToast } from '../../context/ToastContext';
import RouteMap from '../../components/RouteMap';
import SeatSelector from '../../components/SeatSelector';
import StatusBadge from '../../components/StatusBadge';
import { formatCurrency, formatTime12h } from '../../utils/formatters';

export default function TripDetailsPage() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [trip, setTrip] = useState(null);
  const [liveLocation, setLiveLocation] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/trips/${tripId}`)
      .then((res) => {
        setTrip(res.data.trip);
        setLiveLocation(res.data.trip.liveLocation || null);
      })
      .catch(() => toast.error('Failed to load trip details'))
      .finally(() => setLoading(false));

    const socket = getSocket();
    socket.emit('trip:join', tripId);

    const onLocation = (payload) => {
      if (payload.tripId === tripId) {
        setLiveLocation(payload);
      }
    };
    const onStatus = (payload) => {
      if (payload.tripId === tripId) {
        setTrip((prev) => (prev ? { ...prev, status: payload.status } : prev));
      }
    };

    socket.on('location:update', onLocation);
    socket.on('trip:status', onStatus);

    return () => {
      socket.emit('trip:leave', tripId);
      socket.off('location:update', onLocation);
      socket.off('trip:status', onStatus);
    };
  }, [tripId]);

  const toggleSeat = (seatNum) => {
    setSelectedSeats((prev) =>
      prev.includes(seatNum) ? prev.filter((s) => s !== seatNum) : [...prev, seatNum].sort((a, b) => a - b)
    );
  };

  const handleBookSeats = async () => {
    if (selectedSeats.length === 0) {
      toast.warning('Please select at least 1 seat');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post('/bookings', {
        tripId: trip._id,
        seats: selectedSeats,
      });
      toast.success('Seats reserved! Redirecting to simulated payment gateway...');
      navigate(`/passenger/payment/${data.booking._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to reserve selected seats');
      // Refresh trip to show latest booked seats
      const res = await api.get(`/trips/${tripId}`);
      setTrip(res.data.trip);
      setSelectedSeats([]);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading trip & route map...</div>;
  }

  if (!trip) {
    return (
      <div className="p-8 text-center">
        <p className="text-slate-600">Trip not found.</p>
        <Link to="/passenger" className="text-indigo-600 font-semibold text-sm mt-2 inline-block">
          Back to Search
        </Link>
      </div>
    );
  }

  const fare = trip.scheduleId?.fare || 0;
  const totalFare = fare * selectedSeats.length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/passenger"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Search
        </Link>
        <StatusBadge status={trip.status} />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 font-bold text-xs">
                {trip.busId?.busNumber}
              </span>
              <span className="text-xs font-medium text-slate-500">
                {trip.busId?.busType} • {trip.busId?.registrationNumber}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-2">
              {trip.routeId?.routeName}
            </h1>
            <div className="mt-2 flex flex-wrap gap-4 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-slate-400" />
                {trip.journeyDate} • {formatTime12h(trip.scheduleId?.departureTime)} –{' '}
                {formatTime12h(trip.scheduleId?.arrivalTime)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-slate-400" />
                {trip.routeId?.distance} km
              </span>
            </div>
          </div>

          <div className="text-right">
            <div className="text-xs text-slate-500">Ticket Fare</div>
            <div className="text-2xl font-bold text-indigo-600">{formatCurrency(fare)}</div>
            <div className="text-xs text-slate-500">per seat</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <h2 className="text-base font-bold text-slate-900 mb-3">Select Seats</h2>
            <SeatSelector
              capacity={trip.busId?.capacity || 40}
              bookedSeats={trip.bookedSeats || []}
              selectedSeats={selectedSeats}
              onToggleSeat={toggleSeat}
            />

            <div className="mt-4 p-4 rounded-xl bg-indigo-50/70 border border-indigo-100 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-slate-600">
                  Selected Seats ({selectedSeats.length}):{' '}
                  <span className="text-indigo-700">
                    {selectedSeats.length > 0 ? selectedSeats.join(', ') : 'None'}
                  </span>
                </div>
                <div className="text-lg font-bold text-slate-900 mt-0.5">
                  Total: {formatCurrency(totalFare)}
                </div>
              </div>
              <button
                type="button"
                disabled={submitting || selectedSeats.length === 0 || trip.status === 'completed'}
                onClick={handleBookSeats}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-50"
              >
                <Ticket className="w-4 h-4" />
                {submitting ? 'Reserving...' : 'Proceed to Dummy Payment'}
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-slate-900">Route Map & Stops</h2>
              {liveLocation ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                  <Navigation className="w-3.5 h-3.5" />
                  Live GPS Active
                </span>
              ) : (
                <span className="text-xs text-slate-400">
                  {trip.status === 'in-progress' ? 'Waiting for driver GPS...' : 'Bus not sharing live GPS'}
                </span>
              )}
            </div>

            <RouteMap
              stops={trip.routeId?.stops || []}
              liveLocation={liveLocation}
              busNumber={trip.busId?.busNumber}
              heightClass="h-72"
            />

            <div className="mt-4 space-y-2">
              <h3 className="text-xs font-semibold text-slate-500 uppercase">Stop Timetable Sequence</h3>
              <div className="divide-y divide-slate-100">
                {(trip.routeId?.stops || []).map((st) => (
                  <div key={st.sequence} className="py-2 flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold flex items-center justify-center">
                        {st.sequence}
                      </span>
                      <div>
                        <span className="font-semibold text-slate-800">{st.stopId?.stopName}</span>
                        <span className="ml-1.5 text-xs font-mono text-slate-400">({st.stopId?.code})</span>
                      </div>
                    </div>
                    <span className="text-xs text-slate-500">
                      +{st.estimatedMinutes} min • {st.distanceFromStart} km
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
