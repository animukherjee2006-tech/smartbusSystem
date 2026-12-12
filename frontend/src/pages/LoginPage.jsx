import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, Car, User, Eye, EyeOff, LogIn } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getDashboardPath } from '../routes/ProtectedRoute';

const ROLES = [
  { id: 'passenger', label: 'Passenger', icon: User },
  { id: 'driver', label: 'Driver', icon: Car },
  { id: 'admin', label: 'Admin', icon: ShieldCheck },
];

export default function LoginPage() {
  const [roleTab, setRoleTab] = useState('passenger');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login({ email, password, expectedRole: roleTab });
      toast.success(`Welcome back, ${user.name}`);
      const target = location.state?.from?.pathname || getDashboardPath(user.role);
      navigate(target, { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'Unable to sign in. Check your credentials.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoCredentials = (role) => {
    setRoleTab(role);
    setError('');
    if (role === 'admin') {
      setEmail('admin@durgapurtransit.demo');
      setPassword('Admin@123');
    } else if (role === 'driver') {
      setEmail('driver1@durgapurtransit.demo');
      setPassword('Driver@123');
    } else {
      setEmail('passenger1@durgapurtransit.demo');
      setPassword('Passenger@123');
    }
  };

  return (
    <AuthLayout
      title="Sign in to your account"
      subtitle="Smart Public Bus Management System — Durgapur"
    >
      <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl mb-6">
        {ROLES.map((r) => {
          const Icon = r.icon;
          const active = roleTab === r.id;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                setRoleTab(r.id);
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-lg transition-all ${
                active
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {r.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Email address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
          <div className="relative">
            <input
              type={showPass ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm disabled:opacity-60 transition"
        >
          <LogIn className="w-4 h-4" />
          {submitting ? 'Signing in...' : `Sign in as ${roleTab.charAt(0).toUpperCase() + roleTab.slice(1)}`}
        </button>
      </form>

      <div className="mt-5 pt-5 border-t border-slate-200">
        <p className="text-xs font-medium text-slate-500 mb-2">
          Development / Demo Accounts (Seeded):
        </p>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => fillDemoCredentials('passenger')}
            className="text-xs py-1.5 px-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium"
          >
            Demo Passenger
          </button>
          <button
            type="button"
            onClick={() => fillDemoCredentials('driver')}
            className="text-xs py-1.5 px-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium"
          >
            Demo Driver
          </button>
          <button
            type="button"
            onClick={() => fillDemoCredentials('admin')}
            className="text-xs py-1.5 px-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium"
          >
            Demo Admin
          </button>
        </div>
      </div>

      <p className="mt-5 text-center text-sm text-slate-600">
        New passenger?{' '}
        <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-500">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
