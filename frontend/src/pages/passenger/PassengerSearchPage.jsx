import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Bus, Clock, MapPin, ArrowRight, IndianRupee } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import EmptyState from '../../components/EmptyState';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { formatCurrency, formatTime12h, todayISO } from '../../utils/formatters';

export default function PassengerSearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [stops, setStops] = useState([]);
  const [source, setSource] = useState(searchParams.get('source') || '');
  const [destination, setDestination] = useState(searchParams.get('destination') || '');
  const [date, setDate] = useState(searchParams.get('date') || todayISO());

  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchTrips = async (s, d, dt) => {
    setLoading(true);
    try {
      const { data } = await api.get('/trips/search', {
        params: {
          source: s || undefined,
          destination: d || undefined,
          date: dt || todayISO(),
        },
      });
      setTrips(data.trips || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to search buses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api.get('/stops').then((res) => setStops(res.data.stops || [])).catch(() => {});
    fetchTrips(
      searchParams.get('source') || '',
      searchParams.get('destination') || '',
      searchParams.get('date') || todayISO()
    );
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    const params = {};
    if (source.trim()) params.source = source.trim();
    if (destination.trim()) params.destination = destination.trim();
    params.date = date;
    setSearchParams(params);
    fetchTrips(source.trim(), destination.trim(), date);
  };

  const handleShowAllToday = () => {
    setSource('');
    setDestination('');
    const today = todayISO();
    setDate(today);
    setSearchParams({ date: today });
    fetchTrips('', '', today);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Search Available Buses</h1>
        <p className="text-sm text-slate-500">
          Find Durgapur public buses by source stop, destination stop, and journey date
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-5 grid grid-cols-1 md:grid-cols-4 gap-4"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Source Stop</label>
          <input
            list="passenger-stops"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder="e.g. Durgapur Railway Station"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Destination Stop</label>
          <input
            list="passenger-stops"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="e.g. Benachity Bazaar"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Journey Date</label>
          <input
            type="date"
            required
            min={todayISO()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div className="flex items-end gap-2">
          <button
            type="submit"
            className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm"
          >
            <Search className="w-4 h-4" />
            Search
          </button>
          <button
            type="button"
            onClick={handleShowAllToday}
            className="py-2.5 px-3 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            All
          </button>
        </div>
        <datalist id="passenger-stops">
          {stops.map((s) => (
            <option key={s._id} value={s.stopName} />
          ))}
        </datalist>
      </form>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : trips.length === 0 ? (
        <EmptyState
          icon={Bus}
          title="No matching buses found"
          description="Try clearing the stop filter or picking another Durgapur stop pair."
          action={
            <button
              type="button"
              onClick={handleShowAllToday}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
            >
              Show All Active Schedules
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {trips.map((trip) => (
            <div
              key={trip._id}
              className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-indigo-300 transition shadow-xs"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 font-bold text-xs">
                      {trip.bus?.busNumber}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-semibold text-xs">
                      {trip.bus?.busType}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-600 font-mono text-xs">
                      {trip.route?.routeCode}
                    </span>
                    {trip.status === 'in-progress' && (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                        Trip In Progress
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg font-bold text-slate-900">
                    {trip.route?.source} → {trip.route?.destination}
                  </h3>

                  <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-slate-400" />
                      {formatTime12h(trip.departureTime)} – {formatTime12h(trip.arrivalTime)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-slate-400" />
                      {trip.route?.stops?.length || 0} stops • {trip.route?.distance} km
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-5 border-t lg:border-t-0 pt-3 lg:pt-0 border-slate-100">
                  <div>
                    <div className="text-xs text-slate-500">Fare per seat</div>
                    <div className="text-xl font-bold text-slate-900 flex items-center">
                      <IndianRupee className="w-4 h-4" />
                      {trip.fare}
                    </div>
                    <div
                      className={`text-xs font-semibold mt-0.5 ${
                        trip.availableSeats > 5 ? 'text-emerald-600' : 'text-amber-600'
                      }`}
                    >
                      {trip.availableSeats} / {trip.capacity} seats left
                    </div>
                  </div>

                  <Link
                    to={`/passenger/trips/${trip._id}`}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-xs"
                  >
                    Book Now
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
