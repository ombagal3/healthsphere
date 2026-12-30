import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setCredentials } from '../../app/authSlice.js';
import { authService } from '../../services/authService.js';
import { Shield, Stethoscope, UserCheck, Users, Package, User, Trash2 } from 'lucide-react';

const DEMO_ROLES = [
  { label: 'Super Admin', email: 'admin@healthsphere.local', password: 'Admin123!', icon: Shield, role: 'super_admin' },
  { label: 'Doctor', email: 'doctor@healthsphere.local', password: 'Doctor123!', icon: Stethoscope, role: 'doctor' },
  { label: 'Nurse', email: 'nurse@healthsphere.local', password: 'Nurse123!', icon: UserCheck, role: 'nurse' },
  { label: 'HR Manager', email: 'hr@healthsphere.local', password: 'HrManager123!', icon: Users, role: 'hr' },
  { label: 'Inventory', email: 'inventory@healthsphere.local', password: 'Inventory123!', icon: Package, role: 'inventory_manager' },
  { label: 'Employee', email: 'employee@healthsphere.local', password: 'Employee123!', icon: User, role: 'employee' },
  { label: 'Waste Staff', email: 'waste@healthsphere.local', password: 'WasteStaff123!', icon: Trash2, role: 'waste_staff' },
];

export const QuickRoleSwitcher = ({ compact = false }) => {
  const dispatch = useDispatch();
  const currentRole = useSelector((state) => state.auth.user?.role);

  const handleSwitch = async (roleItem) => {
    try {
      const data = await authService.login({
        email: roleItem.email,
        password: roleItem.password,
      });
      dispatch(setCredentials(data));
      window.location.reload(); // Refresh session views cleanly
    } catch (err) {
      console.error('Role switch failed:', err);
    }
  };

  return (
    <div className="flex items-center gap-1.5 overflow-x-auto py-1 scrollbar-none">
      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider shrink-0 mr-1 hidden sm:inline">
        Demo Roles:
      </span>
      {DEMO_ROLES.map((r) => {
        const Icon = r.icon;
        const isActive = currentRole === r.role;
        return (
          <button
            key={r.role}
            onClick={() => handleSwitch(r)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all shrink-0 border ${
              isActive
                ? 'bg-brand-600 text-white border-brand-700 shadow-sm'
                : 'bg-white/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
            title={`Switch to ${r.label}`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{r.label}</span>
          </button>
        );
      })}
    </div>
  );
};
