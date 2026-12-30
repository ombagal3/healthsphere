import React from 'react';
import { NavLink } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  LayoutDashboard,
  Users,
  FileHeart,
  Stethoscope,
  CalendarCheck,
  FolderLock,
  Pill,
  Cog,
  Trash2,
  Bell,
  BarChart3,
  ShieldAlert,
  UserCog,
  Settings,
  ChevronLeft,
  ChevronRight,
  HeartPulse,
} from 'lucide-react';

const NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['*'] },
  { path: '/employees', label: 'Employee Directory', icon: Users, roles: ['super_admin', 'doctor', 'nurse', 'hr'] },
  { path: '/health-records', label: 'Health Records', icon: FileHeart, roles: ['super_admin', 'doctor', 'nurse', 'hr', 'employee'] },
  { path: '/medical-visits', label: 'Medical Visits', icon: Stethoscope, roles: ['super_admin', 'doctor', 'nurse', 'employee'] },
  { path: '/checkups', label: 'Health Checkups', icon: CalendarCheck, roles: ['super_admin', 'doctor', 'nurse', 'hr', 'employee'] },
  { path: '/documents', label: 'Document Management', icon: FolderLock, roles: ['*'] },
  { path: '/medicines', label: 'Medicines Inventory', icon: Pill, roles: ['super_admin', 'inventory_manager', 'doctor', 'nurse'] },
  { path: '/equipment', label: 'Medical Equipment', icon: Cog, roles: ['super_admin', 'inventory_manager', 'doctor', 'nurse'] },
  { path: '/waste-management', label: 'Medical Waste', icon: Trash2, roles: ['super_admin', 'waste_staff', 'doctor', 'nurse'] },
  { path: '/notifications', label: 'Alerts & Reminders', icon: Bell, roles: ['*'] },
  { path: '/reports', label: 'Reports & Analytics', icon: BarChart3, roles: ['super_admin', 'doctor', 'hr', 'inventory_manager'] },
  { path: '/audit-logs', label: 'Audit Logs', icon: ShieldAlert, roles: ['super_admin'] },
  { path: '/users', label: 'User Management', icon: UserCog, roles: ['super_admin'] },
  { path: '/settings', label: 'Settings', icon: Settings, roles: ['super_admin'] },
];

export const Sidebar = ({ isCollapsed, onToggleCollapse, isMobileOpen, onCloseMobile }) => {
  const user = useSelector((state) => state.auth.user);
  const userRole = user?.role || 'employee';

  const permittedNav = NAV_ITEMS.filter(
    (item) => item.roles.includes('*') || item.roles.includes(userRole)
  );

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 transition-all duration-300">
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-slate-100 dark:border-slate-800/80 shrink-0">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 via-brand-500 to-teal-400 flex items-center justify-center text-white shadow-md shadow-brand-500/20 shrink-0">
            <HeartPulse className="w-5 h-5 animate-pulse" />
          </div>
          {!isCollapsed && (
            <div className="flex flex-col">
              <span className="font-bold text-sm tracking-tight text-slate-900 dark:text-white leading-none">
                HealthSphere
              </span>
              <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 tracking-wider uppercase mt-1">
                Occupational Health
              </span>
            </div>
          )}
        </div>

        {/* Desktop Collapse Toggle */}
        <button
          onClick={onToggleCollapse}
          className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation List */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {permittedNav.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all group ${
                  isActive
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300 shadow-sm border border-brand-200/60 dark:border-brand-800/60 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                }`
              }
              title={isCollapsed ? item.label : undefined}
            >
              <Icon className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
              {!isCollapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
          );
        })}
      </div>

      {/* Bottom role indicator badge */}
      {!isCollapsed && (
        <div className="p-3 border-t border-slate-100 dark:border-slate-800/80 text-[11px] text-slate-400 dark:text-slate-500 flex items-center justify-between">
          <span>Active Role</span>
          <span className="font-semibold text-brand-600 dark:text-brand-400 capitalize">
            {userRole.replace('_', ' ')}
          </span>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block fixed left-0 top-0 bottom-0 z-40 transition-all duration-300 ${
          isCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onCloseMobile} />
          <div className="fixed left-0 top-0 bottom-0 w-64 z-50 shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
