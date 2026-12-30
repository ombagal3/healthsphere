import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from './components/common/AppLayout.jsx';
import { ProtectedRoute } from './components/common/ProtectedRoute.jsx';

// Auth Features
import { Login } from './features/auth/Login.jsx';
import { ForgotPassword } from './features/auth/ForgotPassword.jsx';
import { ResetPassword } from './features/auth/ResetPassword.jsx';
import { Profile } from './features/auth/Profile.jsx';

// Feature Modules
import { Dashboard } from './features/dashboard/Dashboard.jsx';
import { EmployeeList } from './features/employees/EmployeeList.jsx';
import { HealthRecordList } from './features/health-records/HealthRecordList.jsx';
import { MedicalVisitList } from './features/medical-visits/MedicalVisitList.jsx';
import { CheckupList } from './features/checkups/CheckupList.jsx';
import { DocumentList } from './features/documents/DocumentList.jsx';
import { MedicineList } from './features/medicines/MedicineList.jsx';
import { EquipmentList } from './features/equipment/EquipmentList.jsx';
import WasteList from './features/waste-management/WasteList.jsx';
import NotificationCenter from './features/notifications/NotificationCenter.jsx';
import ReportsPage from './features/reports/ReportsPage.jsx';
import AuditLogList from './features/audit-logs/AuditLogList.jsx';
import UserManagement from './features/users/UserManagement.jsx';
import SettingsPage from './features/settings/SettingsPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Authentication Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Protected Application Workspace */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            {/* Root redirects to dashboard */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            {/* Dashboard & Profile */}
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/profile" element={<Profile />} />

            {/* Employee Directory */}
            <Route element={<ProtectedRoute allowedRoles={['super_admin', 'doctor', 'nurse', 'hr']} />}>
              <Route path="/employees" element={<EmployeeList />} />
            </Route>

            {/* Clinical Health Records */}
            <Route element={<ProtectedRoute allowedRoles={['super_admin', 'doctor', 'nurse', 'hr', 'employee']} />}>
              <Route path="/health-records" element={<HealthRecordList />} />
            </Route>

            {/* Medical Visits */}
            <Route element={<ProtectedRoute allowedRoles={['super_admin', 'doctor', 'nurse', 'employee']} />}>
              <Route path="/medical-visits" element={<MedicalVisitList />} />
            </Route>

            {/* Checkups & Scheduling */}
            <Route element={<ProtectedRoute allowedRoles={['super_admin', 'doctor', 'nurse', 'hr', 'employee']} />}>
              <Route path="/checkups" element={<CheckupList />} />
            </Route>

            {/* Document Management System (DMS) */}
            <Route path="/documents" element={<DocumentList />} />

            {/* Medicine Inventory */}
            <Route element={<ProtectedRoute allowedRoles={['super_admin', 'inventory_manager', 'doctor', 'nurse']} />}>
              <Route path="/medicines" element={<MedicineList />} />
            </Route>

            {/* Medical Equipment */}
            <Route element={<ProtectedRoute allowedRoles={['super_admin', 'inventory_manager', 'doctor', 'nurse']} />}>
              <Route path="/equipment" element={<EquipmentList />} />
            </Route>

            {/* Biomedical Waste */}
            <Route element={<ProtectedRoute allowedRoles={['super_admin', 'waste_staff', 'doctor', 'nurse']} />}>
              <Route path="/waste-management" element={<WasteList />} />
            </Route>

            {/* Notification Center */}
            <Route path="/notifications" element={<NotificationCenter />} />

            {/* Reports & Analytics */}
            <Route element={<ProtectedRoute allowedRoles={['super_admin', 'doctor', 'hr', 'inventory_manager']} />}>
              <Route path="/reports" element={<ReportsPage />} />
            </Route>

            {/* Super Admin Audit Logs */}
            <Route element={<ProtectedRoute allowedRoles={['super_admin']} />}>
              <Route path="/audit-logs" element={<AuditLogList />} />
            </Route>

            {/* User Administration */}
            <Route element={<ProtectedRoute allowedRoles={['super_admin']} />}>
              <Route path="/users" element={<UserManagement />} />
            </Route>

            {/* System Settings */}
            <Route element={<ProtectedRoute allowedRoles={['super_admin']} />}>
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
          </Route>
        </Route>

        {/* Catch-all route */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
