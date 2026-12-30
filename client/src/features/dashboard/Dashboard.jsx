import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { dashboardService } from '../../services/dashboardService.js';
import { StatCard } from '../../components/common/StatCard.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton.jsx';
import {
  Users,
  UserCheck,
  FileHeart,
  CalendarCheck,
  AlertTriangle,
  Stethoscope,
  Clock,
  Package,
  Cog,
  Trash2,
  Plus,
  ArrowRight,
  ShieldCheck,
  FileText,
  Activity,
  HeartPulse,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

const CHART_COLORS = ['#0284c7', '#14b8a6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#64748b'];

export const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        const res = await dashboardService.getStats();
        setData(res);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard metrics.');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded w-1/4 animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {Array.from({ length: 10 }).map((_, idx) => (
            <div key={idx} className="h-28 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-72 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 animate-pulse" />
          <div className="h-72 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 animate-pulse" />
        </div>
      </div>
    );
  }

  const { kpis, charts, widgets } = data || {};

  return (
    <div className="space-y-6 pb-8">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-brand-900 via-brand-800 to-slate-900 text-white rounded-2xl p-6 shadow-md shadow-brand-900/10">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-white/10 text-teal-300 border border-white/10 mb-2">
            <HeartPulse className="w-3 h-3 text-teal-400" />
            <span>HealthSphere Active Operations</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            Welcome back, {user?.name || 'Practitioner'}
          </h1>
          <p className="text-xs text-slate-300 mt-0.5">
            Role: <span className="font-semibold text-white capitalize">{user?.role?.replace('_', ' ')}</span> • {user?.department || 'Occupational Health Clinic'}
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {['super_admin', 'doctor', 'nurse'].includes(user?.role) && (
            <>
              <button
                onClick={() => navigate('/medical-visits')}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white text-slate-900 hover:bg-slate-100 shadow-sm transition-all flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5 text-brand-600" />
                <span>Record Visit</span>
              </button>
              <button
                onClick={() => navigate('/checkups')}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-brand-600 text-white hover:bg-brand-500 shadow-sm transition-all flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Schedule Checkup</span>
              </button>
            </>
          )}

          {['super_admin', 'inventory_manager'].includes(user?.role) && (
            <button
              onClick={() => navigate('/medicines')}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white text-slate-900 hover:bg-slate-100 shadow-sm transition-all flex items-center gap-1.5"
            >
              <Package className="w-3.5 h-3.5 text-purple-600" />
              <span>Pharmacy Stock</span>
            </button>
          )}

          {['super_admin', 'waste_staff'].includes(user?.role) && (
            <button
              onClick={() => navigate('/waste-management')}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 text-white hover:bg-rose-500 shadow-sm transition-all flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Log Waste</span>
            </button>
          )}
        </div>
      </div>

      {/* 10 KPI Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <StatCard
          title="Total Staff"
          value={kpis?.totalEmployees}
          icon={Users}
          color="blue"
          onClick={() => navigate('/employees')}
          subtitle="Registered staff"
        />
        <StatCard
          title="Active Duty"
          value={kpis?.activeEmployees}
          icon={UserCheck}
          color="emerald"
          onClick={() => navigate('/employees')}
          subtitle="Active workforce"
        />
        <StatCard
          title="Health Records"
          value={kpis?.totalHealthRecords}
          icon={FileHeart}
          color="teal"
          onClick={() => navigate('/health-records')}
          subtitle="Clinical records"
        />
        <StatCard
          title="Checkups Due"
          value={kpis?.checkupsDue}
          icon={CalendarCheck}
          color="blue"
          onClick={() => navigate('/checkups')}
          subtitle="Scheduled"
        />
        <StatCard
          title="Overdue Checkups"
          value={kpis?.overdueCheckups}
          icon={AlertTriangle}
          color="rose"
          onClick={() => navigate('/checkups')}
          subtitle="Action required"
        />
        <StatCard
          title="Monthly Visits"
          value={kpis?.visitsThisMonth}
          icon={Stethoscope}
          color="indigo"
          onClick={() => navigate('/medical-visits')}
          subtitle="This month"
        />
        <StatCard
          title="Low-Stock Meds"
          value={kpis?.lowStockMedicines}
          icon={Package}
          color="amber"
          onClick={() => navigate('/medicines')}
          subtitle="Below safety limit"
        />
        <StatCard
          title="Near Expiry"
          value={kpis?.medicinesNearExpiry}
          icon={Clock}
          color="rose"
          onClick={() => navigate('/medicines')}
          subtitle="Within 60 days"
        />
        <StatCard
          title="Medical Devices"
          value={kpis?.totalEquipment}
          icon={Cog}
          color="purple"
          onClick={() => navigate('/equipment')}
          subtitle="Total assets"
        />
        <StatCard
          title="Waste Tasks"
          value={kpis?.pendingWasteDisposals}
          icon={Trash2}
          color="amber"
          onClick={() => navigate('/waste-management')}
          subtitle="Pending disposal"
        />
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Medical Visits Chart */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Monthly Medical Visits Trend
              </h3>
              <p className="text-xs text-slate-400">Actual consultations and first aid visits</p>
            </div>
            <span className="text-xs font-semibold text-brand-600 bg-brand-50 dark:bg-brand-950 px-2.5 py-1 rounded-full">
              Real DB Data
            </span>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts?.monthlyVisits || []}>
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="visits" fill="#0284c7" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Checkup Status Breakdown Chart */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Checkup Completion Status
              </h3>
              <p className="text-xs text-slate-400">Operational checkup distribution</p>
            </div>
          </div>

          <div className="h-64 flex items-center justify-center">
            {charts?.checkupStatusBreakdown && charts.checkupStatusBreakdown.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.checkupStatusBreakdown}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                  >
                    {charts.checkupStatusBreakdown.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  <Legend
                    formatter={(val) => <span className="text-xs capitalize text-slate-600 dark:text-slate-400">{val}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-xs text-slate-400">No checkup records found.</p>
            )}
          </div>
        </div>

        {/* Medical Waste By Category */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Biomedical Waste Generation (kg)
              </h3>
              <p className="text-xs text-slate-400">Segregated hazardous waste by color category</p>
            </div>
          </div>

          <div className="h-64">
            {charts?.wasteByCategory && charts.wasteByCategory.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.wasteByCategory} layout="vertical">
                  <XAxis type="number" stroke="#94a3b8" fontSize={11} />
                  <YAxis
                    type="category"
                    dataKey="category"
                    stroke="#94a3b8"
                    fontSize={10}
                    tickFormatter={(val) => val.split('_')[0]}
                    width={70}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="quantity" fill="#14b8a6" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No waste generation recorded yet.
              </div>
            )}
          </div>
        </div>

        {/* Medicine Inventory Levels */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Pharmacy Stock vs Safety Threshold
              </h3>
              <p className="text-xs text-slate-400">Current available quantity vs minimum alert level</p>
            </div>
          </div>

          <div className="h-64">
            {charts?.medicineStockLevels && charts.medicineStockLevels.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.medicineStockLevels}>
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickFormatter={(val) => val.slice(0, 10)} />
                  <YAxis stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  <Legend />
                  <Bar dataKey="currentStock" name="Current Stock" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="minThreshold" name="Min Threshold" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No medicine inventory available.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Widgets Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upcoming Checkups Widget */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 text-brand-600" />
              <span>Upcoming Health Checkups</span>
            </h3>
            <Link to="/checkups" className="text-xs text-brand-600 dark:text-brand-400 hover:underline">
              View All
            </Link>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {widgets?.upcomingCheckups && widgets.upcomingCheckups.length > 0 ? (
              widgets.upcomingCheckups.map((chk) => (
                <div key={chk._id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-slate-800 dark:text-slate-200">{chk.employeeName}</div>
                    <div className="text-[11px] text-slate-400">{chk.department} • {chk.timeSlot}</div>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={chk.status} size="sm" />
                    <div className="text-[10px] text-slate-400 mt-1">
                      {new Date(chk.scheduledDate).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 py-6 text-center">No upcoming checkups scheduled.</p>
            )}
          </div>
        </div>

        {/* Recent Medical Visits (Clinical Visibility Guarded) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-teal-600" />
              <span>Recent Medical Visits</span>
            </h3>
            <Link to="/medical-visits" className="text-xs text-brand-600 dark:text-brand-400 hover:underline">
              View All
            </Link>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {widgets?.recentVisits && widgets.recentVisits.length > 0 ? (
              widgets.recentVisits.map((v) => (
                <div key={v._id} className="py-2.5 text-xs">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{v.employeeName}</span>
                    <span className="text-[10px] text-slate-400">{new Date(v.visitDate).toLocaleDateString()}</span>
                  </div>
                  <p className="text-slate-500 dark:text-slate-400 truncate mb-1">
                    {v.diagnosis ? `Dx: ${v.diagnosis}` : v.symptoms}
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 capitalize">
                      {v.visitType?.replace('_', ' ')}
                    </span>
                    <span className="text-[10px] text-slate-400">By {v.clinicianName}</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 py-6 text-center">No recent visits recorded.</p>
            )}
          </div>
        </div>

        {/* Recent Activity Audit Trail */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-brand-600" />
              <span>Recent Audit Events</span>
            </h3>
            <Link to="/audit-logs" className="text-xs text-brand-600 dark:text-brand-400 hover:underline">
              Audit Logs
            </Link>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {widgets?.recentActivity && widgets.recentActivity.length > 0 ? (
              widgets.recentActivity.map((log) => (
                <div key={log._id} className="py-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-semibold text-brand-600 dark:text-brand-400">
                      {log.action}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    By <span className="font-medium text-slate-700 dark:text-slate-300">{log.userName || 'System'}</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 py-6 text-center">No recent activity logged.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
