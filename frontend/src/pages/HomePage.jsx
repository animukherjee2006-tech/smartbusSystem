import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bus, Search, MapPin, ShieldCheck, QrCode, Navigation, ArrowRight } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath } from '../routes/ProtectedRoute';
import { todayISO } from '../utils/formatters';

export default function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stops, setStops] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [source, setSource] = useState('Durgapur Railway Station');
  const [destination, setDestination] = useState('Benachity Bazaar');
  const [date, setDate] = useState(todayISO());

  useEffect(() => {
    Promise.all([api.get('/stops'), api.get('/routes?activeOnly=true')])
      .then(([sRes, rRes]) => {
        setStops(sRes.data.stops || []);
        setRoutes(rRes.data.routes || []);
      })
      .catch(() => {});
  }, []);

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const qs = new URLSearchParams({ source, destination, date }).toString();
    navigate(`/passenger?${qs}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-indigo-600 text-white">
              <Bus className="w-5 h-5" />
            </span>
            <div>
              <span className="font-bold text-slate-900 text-base">Durgapur Transit</span>
              <span className="hidden sm:inline ml-2 text-xs font-medium text-slate-500">
                Smart Public Bus System
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to={getDashboardPath(user.role)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
              >
                Go to {user.role.charAt(0).toUpperCase() + user.role.slice(1)} Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white py-14 px-4">
        <div className="max-w-5xl mx-auto text-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-semibold mb-4">
            <MapPin className="w-3.5 h-3.5" />
            Durgapur, West Bengal — Centralized Public Bus Platform
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-tight">
            Smart Public Bus Booking & Fleet Management
          </h1>
          <p className="mt-4 text-slate-300 max-w-2xl mx-auto text-sm sm:text-base">
            Search Durgapur bus schedules, inspect interactive stop routes on OpenStreetMap, reserve seats atomically, simulate demo payments, and generate instant QR tickets.
          </p>

          <form
            onSubmit={handleQuickSearch}
            className="mt-8 bg-white text-slate-900 p-4 rounded-2xl shadow-2xl grid grid-cols-1 md:grid-cols-4 gap-3 text-left"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">From Stop</label>
              <input
                list="home-stops"
                required
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="e.g. Durgapur Railway Station"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">To Stop</label>
              <input
                list="home-stops"
                required
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="e.g. Benachity Bazaar"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Journey Date</label>
              <input
                type="date"
                required
                min={todayISO()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm"
              >
                <Search className="w-4 h-4" />
                Search Buses
              </button>
            </div>
            <datalist id="home-stops">
              {stops.map((s) => (
                <option key={s._id} value={s.stopName} />
              ))}
            </datalist>
          </form>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 w-full">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <QrCode className="w-8 h-8 text-indigo-600 mb-3" />
            <h3 className="font-bold text-slate-900">Instant QR Tickets</h3>
            <p className="text-sm text-slate-600 mt-1">
              Opaque cryptographic verification tokens rendered as printable and downloadable QR tickets.
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <Navigation className="w-8 h-8 text-emerald-600 mb-3" />
            <h3 className="font-bold text-slate-900">Driver Trip & GPS Sync</h3>
            <p className="text-sm text-slate-600 mt-1">
              Drivers start and end assigned trips and broadcast real browser GPS coordinates over Socket.io.
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <ShieldCheck className="w-8 h-8 text-sky-600 mb-3" />
            <h3 className="font-bold text-slate-900">Role-Based Portals</h3>
            <p className="text-sm text-slate-600 mt-1">
              Dedicated dashboards for Admins, Drivers, and Passengers backed by JWT and MongoDB.
            </p>
          </div>
        </div>

        <h2 className="text-xl font-bold text-slate-900 mb-4">Active Durgapur Bus Routes</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {routes.map((r) => (
            <div key={r._id} className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between gap-4">
              <div>
                <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-mono text-xs font-bold">
                  {r.routeCode}
                </span>
                <h3 className="font-bold text-slate-900 mt-1">{r.routeName}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {r.source} → {r.destination} • {r.distance} km • {r.stops?.length || 0} stops
                </p>
              </div>
              <Link
                to={`/passenger?source=${encodeURIComponent(r.source)}&destination=${encodeURIComponent(r.destination)}&date=${todayISO()}`}
                className="shrink-0 px-3.5 py-2 rounded-xl border border-indigo-200 text-indigo-700 hover:bg-indigo-50 text-xs font-semibold"
              >
                Check Buses
              </Link>
            </div>
          ))}
        </div>
      </section>

      <footer className="bg-white border-t border-slate-200 py-5 text-center text-xs text-slate-500">
        Smart Public Bus Management System (College Project Submission) • Simulated Demo Payments Only
      </footer>
    </div>
  );
}
