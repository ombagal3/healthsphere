import React, { useState, useEffect } from 'react';
import {
  Settings,
  Building,
  Save,
  Plus,
  Shield,
  Clock,
  Layers,
  MapPin,
  CheckCircle,
  AlertCircle,
  FileText,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import { settingsService } from '../../services/settingsService.js';
import LoadingSkeleton from '../../components/common/LoadingSkeleton.jsx';
import Modal from '../../components/common/Modal.jsx';

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('organization'); // organization, departments, ohc, thresholds, rbac
  const [settings, setSettings] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [rolePermissions, setRolePermissions] = useState({});
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Department Modal
  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);
  const [deptForm, setDeptForm] = useState({
    name: '',
    code: '',
    description: '',
    headOfDepartment: '',
    location: 'Headquarters',
  });

  const fetchSettings = async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await settingsService.getSettings();
      setSettings(res.settings || {});
      setDepartments(res.departments || []);
      setRolePermissions(res.rolePermissions || {});
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load system settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSaveOrganization = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setErrorMsg('');
      const res = await settingsService.updateSettings({
        name: settings.name,
        code: settings.code,
        contactEmail: settings.contactEmail,
        contactPhone: settings.contactPhone,
        address: settings.address,
        settings: settings.settings,
      });
      setSettings(res.settings);
      setSuccessMsg('Settings saved successfully.');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to update settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateDepartment = async (e) => {
    e.preventDefault();
    try {
      setErrorMsg('');
      await settingsService.createDepartment(deptForm);
      setSuccessMsg(`Department "${deptForm.name}" created successfully.`);
      setIsDeptModalOpen(false);
      setDeptForm({
        name: '',
        code: '',
        description: '',
        headOfDepartment: '',
        location: 'Headquarters',
      });
      fetchSettings();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to create department.');
    }
  };

  if (loading) {
    return <LoadingSkeleton count={6} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Settings className="w-7 h-7 text-primary-600 dark:text-primary-400" />
            Organization & System Configuration
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Configure health centers, warning thresholds, organizational departments, and security policies.
          </p>
        </div>

        <button
          onClick={fetchSettings}
          className="p-2 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-850 self-start sm:self-auto"
          title="Refresh"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Messages */}
      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300 rounded-lg text-sm flex items-center justify-between">
          <span>{successMsg}</span>
          <button onClick={() => setSuccessMsg('')} className="font-bold text-xs">✕</button>
        </div>
      )}
      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300 rounded-lg text-sm flex items-center justify-between">
          <span>{errorMsg}</span>
          <button onClick={() => setErrorMsg('')} className="font-bold text-xs">✕</button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-4">
        <button
          onClick={() => setActiveTab('organization')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'organization'
              ? 'border-primary-600 text-primary-600 dark:text-primary-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Building className="w-4 h-4" />
          General Profile
        </button>
        <button
          onClick={() => setActiveTab('departments')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'departments'
              ? 'border-primary-600 text-primary-600 dark:text-primary-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Layers className="w-4 h-4" />
          Departments ({departments.length})
        </button>
        <button
          onClick={() => setActiveTab('thresholds')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'thresholds'
              ? 'border-primary-600 text-primary-600 dark:text-primary-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Clock className="w-4 h-4" />
          Thresholds & Schedules
        </button>
        <button
          onClick={() => setActiveTab('rbac')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'rbac'
              ? 'border-primary-600 text-primary-600 dark:text-primary-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Shield className="w-4 h-4" />
          Role Permission Matrix
        </button>
      </div>

      {/* TAB 1: ORGANIZATION GENERAL */}
      {activeTab === 'organization' && (
        <form onSubmit={handleSaveOrganization} className="space-y-6">
          <div className="bg-white dark:bg-slate-850 p-6 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              Entity Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Organization Name *
                </label>
                <input
                  type="text"
                  required
                  value={settings?.name || ''}
                  onChange={(e) => setSettings({ ...settings, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Organization Code / Acronym *
                </label>
                <input
                  type="text"
                  required
                  value={settings?.code || ''}
                  onChange={(e) => setSettings({ ...settings, code: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Primary Contact Email
                </label>
                <input
                  type="email"
                  value={settings?.contactEmail || ''}
                  onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Primary Contact Phone
                </label>
                <input
                  type="text"
                  value={settings?.contactPhone || ''}
                  onChange={(e) => setSettings({ ...settings, contactPhone: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="pt-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Headquarters Address
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="Street"
                  value={settings?.address?.street || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      address: { ...settings.address, street: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-xs"
                />
                <input
                  type="text"
                  placeholder="City, State"
                  value={`${settings?.address?.city || ''}, ${settings?.address?.state || ''}`}
                  onChange={(e) => {
                    const [city, state] = e.target.value.split(',');
                    setSettings({
                      ...settings,
                      address: { ...settings.address, city: city?.trim(), state: state?.trim() },
                    });
                  }}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-xs"
                />
                <input
                  type="text"
                  placeholder="Country"
                  value={settings?.address?.country || 'USA'}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      address: { ...settings.address, country: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-xs"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Organization Profile'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: DEPARTMENTS */}
      {activeTab === 'departments' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-xs text-slate-500">
              Manage internal departments and associate employees for targeted occupational checkup cohorts.
            </p>
            <button
              onClick={() => setIsDeptModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-xs font-semibold shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Department
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {departments.map((dept) => (
              <div
                key={dept._id}
                className="bg-white dark:bg-slate-850 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">{dept.name}</h4>
                  <span className="font-mono text-xs font-bold text-primary-600 bg-primary-50 dark:bg-primary-950/60 px-2 py-0.5 rounded">
                    {dept.code}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                  {dept.description || 'No description provided.'}
                </p>
                <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between">
                  <span>Head: {dept.headOfDepartment || 'Unassigned'}</span>
                  <span>{dept.location}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: THRESHOLDS */}
      {activeTab === 'thresholds' && (
        <form onSubmit={handleSaveOrganization} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-850 p-6 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary-600" />
                Pharmacy & Stock Warning Thresholds
              </h3>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Near Expiry Notice Window (Days)
                </label>
                <input
                  type="number"
                  min="7"
                  max="365"
                  value={settings?.settings?.medicineThresholds?.nearExpiryDays || 60}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      settings: {
                        ...settings.settings,
                        medicineThresholds: {
                          ...settings.settings?.medicineThresholds,
                          nearExpiryDays: parseInt(e.target.value, 10),
                        },
                      },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm"
                />
                <span className="text-[11px] text-slate-400 mt-1 block">
                  Batches expiring within this number of days will trigger urgent alerts.
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Default Minimum Low Stock Level
                </label>
                <input
                  type="number"
                  min="1"
                  value={settings?.settings?.medicineThresholds?.lowStockDefault || 20}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      settings: {
                        ...settings.settings,
                        medicineThresholds: {
                          ...settings.settings?.medicineThresholds,
                          lowStockDefault: parseInt(e.target.value, 10),
                        },
                      },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="bg-white dark:bg-slate-850 p-6 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-2">
                <Building className="w-4 h-4 text-primary-600" />
                Configured OHC Centers & Facilities
              </h3>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Occupational Health Centers
                </label>
                <div className="space-y-1.5">
                  {settings?.settings?.occupationalHealthCenters?.map((center, idx) => (
                    <div
                      key={idx}
                      className="p-2 text-xs bg-slate-50 dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-800 font-medium text-slate-800 dark:text-slate-200 flex items-center justify-between"
                    >
                      <span>{center}</span>
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold uppercase">Operational</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Threshold Configurations'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 4: RBAC PERMISSIONS MATRIX */}
      {activeTab === 'rbac' && (
        <div className="bg-white dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          <div className="p-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              Role-Based Access Control (RBAC) Entitlements
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Strictly enforced server-side. Notice: HR users are granted compliance oversight but explicitly denied clinical diagnosis access.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/60 dark:bg-slate-900/60 text-slate-500 uppercase font-semibold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Granted System Permissions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {Object.entries(rolePermissions).map(([role, perms]) => (
                  <tr key={role} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-bold uppercase text-primary-600 dark:text-primary-400 whitespace-nowrap">
                      {role.replace(/_/g, ' ')}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1.5">
                        {perms.map((p) => (
                          <span
                            key={p}
                            className="px-2 py-0.5 rounded font-mono text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                          >
                            {p}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Department Modal */}
      <Modal
        isOpen={isDeptModalOpen}
        onClose={() => setIsDeptModalOpen(false)}
        title="Add Organizational Department"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateDepartment} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Department Name *
            </label>
            <input
              type="text"
              required
              value={deptForm.name}
              onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm"
              placeholder="e.g. Quality Assurance"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Department Code *
            </label>
            <input
              type="text"
              required
              value={deptForm.code}
              onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm"
              placeholder="e.g. QA"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Head of Department
            </label>
            <input
              type="text"
              value={deptForm.headOfDepartment}
              onChange={(e) => setDeptForm({ ...deptForm, headOfDepartment: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm"
              placeholder="e.g. Patricia White"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={deptForm.description}
              onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm"
              placeholder="Operational responsibilities..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setIsDeptModalOpen(false)}
              className="px-4 py-2 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-sm font-semibold"
            >
              Create Department
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
