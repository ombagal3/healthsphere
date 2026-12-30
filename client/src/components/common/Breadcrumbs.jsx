import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

const ROUTE_LABELS = {
  dashboard: 'Dashboard',
  employees: 'Employee Directory',
  'health-records': 'Health Records',
  'medical-visits': 'Medical Visits',
  checkups: 'Health Checkups',
  documents: 'Document Management',
  medicines: 'Medicines Inventory',
  equipment: 'Medical Equipment',
  'waste-management': 'Medical Waste',
  notifications: 'Alerts & Reminders',
  reports: 'Reports & Analytics',
  'audit-logs': 'Audit Logs',
  users: 'User Management',
  settings: 'Settings',
  profile: 'Profile',
};

export const Breadcrumbs = () => {
  const location = useLocation();
  const pathnames = location.pathname.split('/').filter(Boolean);

  if (pathnames.length === 0 || pathnames[0] === 'login') return null;

  return (
    <nav className="flex items-center text-xs text-slate-500 dark:text-slate-400 mb-4" aria-label="Breadcrumb">
      <ol className="inline-flex items-center space-x-1.5">
        <li className="inline-flex items-center">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1 text-slate-500 hover:text-brand-600 dark:hover:text-brand-400 font-medium transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Home</span>
          </Link>
        </li>

        {pathnames.map((segment, idx) => {
          const to = `/${pathnames.slice(0, idx + 1).join('/')}`;
          const isLast = idx === pathnames.length - 1;
          const label = ROUTE_LABELS[segment] || segment;

          return (
            <li key={to} className="inline-flex items-center space-x-1.5">
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              {isLast ? (
                <span className="font-semibold text-slate-900 dark:text-white capitalize">{label}</span>
              ) : (
                <Link
                  to={to}
                  className="font-medium hover:text-brand-600 dark:hover:text-brand-400 capitalize transition-colors"
                >
                  {label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
