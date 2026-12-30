import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { setCredentials } from '../../app/authSlice.js';
import { authService } from '../../services/authService.js';
import { HeartPulse, Lock, Mail, ArrowRight, Shield, Stethoscope, UserCheck, Users, Package, User, Trash2 } from 'lucide-react';

export const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const navigate = useNavigate();
  const dispatch = useDispatch();
  const location = useLocation();

  const isExpired = new URLSearchParams(location.search).get('expired');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await authService.login({ email, password });
      // update credentials
      localStorage.setItem('healthsphere_user', JSON.stringify(data.user));
      localStorage.setItem('healthsphere_token', data.token);
      navigate('/dashboard');
      window.location.reload();
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = async (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
    setLoading(true);

    try {
      const data = await authService.login({ email: demoEmail, password: demoPass });
      localStorage.setItem('healthsphere_user', JSON.stringify(data.user));
      localStorage.setItem('healthsphere_token', data.token);
      navigate('/dashboard');
      window.location.reload();
    } catch (err) {
      setError(err.response?.data?.message || 'Demo login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-brand-50/20 to-teal-50/30 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-brand-600 via-brand-500 to-teal-400 flex items-center justify-center text-white shadow-xl shadow-brand-500/25">
            <HeartPulse className="w-8 h-8 animate-pulse" />
          </div>
        </div>
        <h2 className="mt-4 text-center text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          HealthSphere
        </h2>
        <p className="mt-1 text-center text-xs text-slate-500 dark:text-slate-400">
          Occupational Health & Healthcare Management Platform
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white dark:bg-slate-900 py-8 px-6 sm:px-10 shadow-xl shadow-slate-200/50 dark:shadow-none border border-slate-200/80 dark:border-slate-800 rounded-3xl">
          {isExpired && (
            <div className="mb-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-700 dark:text-amber-300">
              Your previous session has expired. Please log in again to continue.
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Work Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@healthsphere.local"
                  className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-[11px] font-medium text-brand-600 dark:text-brand-400 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 shadow-md shadow-brand-500/20 focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-50 transition-all cursor-pointer"
            >
              <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Demo Login Switcher */}
          <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 text-center uppercase tracking-wider mb-3">
              One-Click Demo Role Login
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleQuickDemoLogin('admin@healthsphere.local', 'Admin123!')}
                className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-brand-500 dark:hover:border-brand-500 hover:bg-slate-50 dark:hover:bg-slate-800 text-left text-xs transition-colors"
              >
                <Shield className="w-4 h-4 text-brand-600 shrink-0" />
                <div>
                  <div className="font-semibold text-slate-800 dark:text-slate-200">Super Admin</div>
                  <div className="text-[10px] text-slate-400">Full System Access</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemoLogin('doctor@healthsphere.local', 'Doctor123!')}
                className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-teal-500 dark:hover:border-teal-500 hover:bg-slate-50 dark:hover:bg-slate-800 text-left text-xs transition-colors"
              >
                <Stethoscope className="w-4 h-4 text-teal-600 shrink-0" />
                <div>
                  <div className="font-semibold text-slate-800 dark:text-slate-200">Doctor</div>
                  <div className="text-[10px] text-slate-400">Clinical & Fitness</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemoLogin('nurse@healthsphere.local', 'Nurse123!')}
                className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-indigo-500 hover:bg-slate-50 dark:hover:bg-slate-800 text-left text-xs transition-colors"
              >
                <UserCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                <div>
                  <div className="font-semibold text-slate-800 dark:text-slate-200">Nurse</div>
                  <div className="text-[10px] text-slate-400">Visits & Vitals</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemoLogin('hr@healthsphere.local', 'HrManager123!')}
                className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-amber-500 dark:hover:border-amber-500 hover:bg-slate-50 dark:hover:bg-slate-800 text-left text-xs transition-colors"
              >
                <Users className="w-4 h-4 text-amber-600 shrink-0" />
                <div>
                  <div className="font-semibold text-slate-800 dark:text-slate-200">HR Manager</div>
                  <div className="text-[10px] text-slate-400">Compliance & Directory</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemoLogin('inventory@healthsphere.local', 'Inventory123!')}
                className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-purple-500 dark:hover:border-purple-500 hover:bg-slate-50 dark:hover:bg-slate-800 text-left text-xs transition-colors"
              >
                <Package className="w-4 h-4 text-purple-600 shrink-0" />
                <div>
                  <div className="font-semibold text-slate-800 dark:text-slate-200">Inventory Mgr</div>
                  <div className="text-[10px] text-slate-400">Pharmacy & Assets</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemoLogin('waste@healthsphere.local', 'WasteStaff123!')}
                className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-rose-500 dark:hover:border-rose-500 hover:bg-slate-50 dark:hover:bg-slate-800 text-left text-xs transition-colors"
              >
                <Trash2 className="w-4 h-4 text-rose-600 shrink-0" />
                <div>
                  <div className="font-semibold text-slate-800 dark:text-slate-200">Waste Staff</div>
                  <div className="text-[10px] text-slate-400">BMW Lifecycle</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemoLogin('employee@healthsphere.local', 'Employee123!')}
                className="col-span-2 flex items-center justify-center gap-2 p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-500 hover:bg-slate-50 dark:hover:bg-slate-800 text-center text-xs transition-colors"
              >
                <User className="w-4 h-4 text-blue-600 shrink-0" />
                <div>
                  <div className="font-semibold text-slate-800 dark:text-slate-200">Employee Portal</div>
                  <div className="text-[10px] text-slate-400">Self Records & Appointments</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
