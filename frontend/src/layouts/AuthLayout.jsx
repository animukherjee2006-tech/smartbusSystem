import { Bus } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-2.5 text-white">
          <span className="p-2.5 rounded-xl bg-indigo-600 shadow-lg shadow-indigo-600/30">
            <Bus className="w-6 h-6 text-white" />
          </span>
          <span className="text-xl font-bold tracking-tight">Durgapur Transit</span>
        </Link>
        <h2 className="mt-5 text-2xl font-bold text-white">{title}</h2>
        {subtitle && <p className="mt-1.5 text-sm text-slate-300">{subtitle}</p>}
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-7 px-6 shadow-2xl rounded-2xl border border-slate-200/60 sm:px-8">
          {children}
        </div>
      </div>
    </div>
  );
}
