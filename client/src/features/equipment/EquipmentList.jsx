import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { equipmentService } from '../../services/equipmentService.js';
import { employeeService } from '../../services/employeeService.js';
import { DataTable } from '../../components/common/DataTable.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import {
  Cog,
  Plus,
  Search,
  Wrench,
  Calendar,
  Share2,
  RotateCcw,
  Clock,
  CheckCircle2,
  AlertCircle,
  Eye,
  Sliders,
  X,
} from 'lucide-react';

export const EquipmentList = () => {
  const user = useSelector((state) => state.auth.user);
  const canManage = ['super_admin', 'inventory_manager'].includes(user?.role);
  const [searchParams, setSearchParams] = useSearchParams();

  const [equipment, setEquipment] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0, limit: 10, page: 1 });
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modals state
  const [selectedEq, setSelectedEq] = useState(null);
  const [eqDetails, setEqDetails] = useState(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isMntOpen, setIsMntOpen] = useState(false);
  const [isAllocateOpen, setIsAllocateOpen] = useState(false);

  const [employees, setEmployees] = useState([]);

  // Form states
  const [addForm, setAddForm] = useState({
    equipmentCode: `EQ-${Math.floor(100 + Math.random() * 900)}`,
    name: '',
    category: 'diagnostic',
    manufacturer: '',
    model: '',
    serialNumber: `SN-${Date.now().toString().slice(-6)}`,
    assignedLocation: 'Main Clinic Exam Room 1',
    maintenanceSchedule: 'biannual',
    purchaseCost: 1200,
    nextMaintenanceDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    calibrationDueDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  });

  const [mntForm, setMntForm] = useState({
    maintenanceType: 'preventive',
    performedDate: new Date().toISOString().split('T')[0],
    serviceProvider: 'Certified Biomedical Tech LLC',
    findings: 'Sensor calibrated and electrical safety test passed.',
    partsReplaced: 'None',
    cost: 150,
    nextDueDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    status: 'completed',
  });

  const [allocForm, setAllocForm] = useState({
    employeeId: '',
    department: 'Industrial Operations',
    purpose: 'On-site clinical monitoring duty',
    returnDate: '',
  });

  const [actionLoading, setActionLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchEquipment = async (currentPage = page, searchQuery = search) => {
    try {
      setLoading(true);
      const res = await equipmentService.getEquipment({
        page: currentPage,
        limit: 10,
        search: searchQuery,
        category: categoryFilter,
        status: statusFilter,
      });
      setEquipment(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setErrorMsg('Failed to load equipment catalog.');
    } finally {
      setLoading(false);
    }
  };

  // Sync state if URL search query changes
  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null && q !== search) {
      setSearch(q);
    }
  }, [searchParams]);

  // Debounced search on typing or filter changes
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEquipment(1, search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, categoryFilter, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchEquipment(1, search);
    setPage(1);
  };

  const handleInspectEquipment = async (eq) => {
    try {
      setSelectedEq(eq);
      const res = await equipmentService.getEquipmentById(eq._id);
      setEqDetails(res);
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenAllocate = async (eq) => {
    try {
      const res = await employeeService.getEmployees({ limit: 100 });
      setEmployees(res.data || []);
      setAllocForm({
        employeeId: res.data?.[0]?._id || '',
        department: eq.assignedLocation || 'Industrial Operations',
        purpose: 'Workplace health screening',
        returnDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      });
      setSelectedEq(eq);
      setIsAllocateOpen(true);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setErrorMsg('');
    try {
      await equipmentService.createEquipment(addForm);
      setSuccessMsg(`Equipment ${addForm.name} added to asset register.`);
      setIsAddOpen(false);
      fetchEquipment(1);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to add equipment.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleMntSubmit = async (e) => {
    e.preventDefault();
    if (!selectedEq) return;
    setActionLoading(true);
    setErrorMsg('');
    try {
      await equipmentService.recordMaintenance(selectedEq._id, mntForm);
      setSuccessMsg(`Maintenance logged for ${selectedEq.name}. Status updated.`);
      setIsMntOpen(false);
      fetchEquipment(page);
    } catch (err) {
      setErrorMsg('Failed to record maintenance.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAllocateSubmit = async (e) => {
    e.preventDefault();
    if (!selectedEq) return;
    setActionLoading(true);
    setErrorMsg('');
    try {
      await equipmentService.allocateEquipment(selectedEq._id, allocForm);
      setSuccessMsg(`${selectedEq.name} allocated successfully.`);
      setIsAllocateOpen(false);
      fetchEquipment(page);
    } catch (err) {
      setErrorMsg('Failed to allocate equipment.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReturnEquipment = async (eq) => {
    if (!window.confirm(`Mark ${eq.name} as returned and available for use?`)) return;
    try {
      await equipmentService.returnEquipment(eq._id, {});
      setSuccessMsg(`${eq.name} is now returned and available.`);
      fetchEquipment(page);
    } catch (err) {
      setErrorMsg('Failed to return equipment.');
    }
  };

  const columns = [
    {
      header: 'Asset Code',
      accessor: 'equipmentCode',
      cellClass: 'font-mono font-semibold text-brand-600 dark:text-brand-400',
    },
    {
      header: 'Device Name',
      render: (row) => (
        <div>
          <div className="font-semibold text-slate-900 dark:text-white">{row.name}</div>
          <div className="text-[11px] text-slate-400">{row.manufacturer} • SN: {row.serialNumber}</div>
        </div>
      ),
    },
    {
      header: 'Category',
      render: (row) => (
        <span className="capitalize text-xs text-slate-600 dark:text-slate-300">
          {row.category?.replace('_', ' ')}
        </span>
      ),
    },
    { header: 'Assigned Location', accessor: 'assignedLocation' },
    {
      header: 'Next Maintenance',
      render: (row) => {
        const isOverdue = row.nextMaintenanceDate && new Date(row.nextMaintenanceDate) < new Date();
        return (
          <span className={`text-xs ${isOverdue ? 'text-rose-600 font-bold' : 'text-slate-600 dark:text-slate-300'}`}>
            {row.nextMaintenanceDate ? new Date(row.nextMaintenanceDate).toLocaleDateString() : 'N/A'}
          </span>
        );
      },
    },
    {
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} size="sm" />,
    },
    {
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => handleInspectEquipment(row)}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-brand-600"
            title="Inspect Maintenance Log"
          >
            <Eye className="w-4 h-4" />
          </button>

          {canManage && (
            <>
              <button
                onClick={() => {
                  setSelectedEq(row);
                  setIsMntOpen(true);
                }}
                className="px-2 py-1 text-xs font-semibold rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                title="Log Maintenance"
              >
                Service
              </button>

              {row.status === 'in_use' ? (
                <button
                  onClick={() => handleReturnEquipment(row)}
                  className="px-2 py-1 text-xs font-semibold rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                  title="Process Return"
                >
                  Return
                </button>
              ) : (
                <button
                  onClick={() => handleOpenAllocate(row)}
                  className="px-2 py-1 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-700 dark:text-slate-300"
                  title="Allocate Device"
                >
                  Allocate
                </button>
              )}
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Cog className="w-5 h-5 text-purple-600" />
            <span>Medical Equipment & Asset Management</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Track diagnostic devices, defibrillators, spirometers, calibration due dates, and maintenance logs.
          </p>
        </div>

        {canManage && (
          <button
            onClick={() => {
              setAddForm({
                equipmentCode: `EQ-${Math.floor(100 + Math.random() * 900)}`,
                name: '',
                category: 'diagnostic',
                manufacturer: '',
                model: '',
                serialNumber: `SN-${Date.now().toString().slice(-6)}`,
                assignedLocation: 'Main Clinic Exam Room 1',
                maintenanceSchedule: 'biannual',
                purchaseCost: 1200,
                nextMaintenanceDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                calibrationDueDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
              });
              setIsAddOpen(true);
            }}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white shadow-sm transition-colors flex items-center gap-1.5 self-start"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Register Equipment</span>
          </button>
        )}
      </div>

      {/* Messages */}
      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Filters Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search device name, code, serial number..."
            className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                fetchEquipment(1, '');
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </form>

        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
          >
            <option value="all">All Device Categories</option>
            <option value="diagnostic">Diagnostic Devices</option>
            <option value="emergency_rescue">Emergency & AED</option>
            <option value="monitoring">Monitoring Stations</option>
            <option value="therapeutic">Therapeutic</option>
            <option value="sterilization">Sterilization</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
          >
            <option value="all">All Device Statuses</option>
            <option value="available">Available</option>
            <option value="in_use">In Use</option>
            <option value="under_maintenance">Under Maintenance</option>
            <option value="out_of_service">Out of Service</option>
          </select>
        </div>
      </div>

      {/* Equipment Table */}
      <DataTable
        columns={columns}
        data={equipment}
        loading={loading}
        pagination={pagination}
        onPageChange={(p) => {
          setPage(p);
          fetchEquipment(p);
        }}
        onRowClick={(row) => handleInspectEquipment(row)}
      />

      {/* Equipment Detail & Maintenance History Modal */}
      {selectedEq && eqDetails && (
        <Modal
          isOpen={!!selectedEq && !isMntOpen && !isAllocateOpen}
          onClose={() => {
            setSelectedEq(null);
            setEqDetails(null);
          }}
          title={selectedEq.name}
          subtitle={`Asset Code: ${selectedEq.equipmentCode} • Category: ${selectedEq.category?.replace('_', ' ')}`}
          maxWidth="max-w-3xl"
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
              <div>
                <span className="text-slate-400 block text-[11px]">Manufacturer</span>
                <span className="font-semibold">{selectedEq.manufacturer}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Serial Number</span>
                <span className="font-mono font-semibold">{selectedEq.serialNumber}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Calibration Due</span>
                <span className="font-semibold">
                  {selectedEq.calibrationDueDate ? new Date(selectedEq.calibrationDueDate).toLocaleDateString() : 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Status</span>
                <StatusBadge status={selectedEq.status} size="sm" />
              </div>
            </div>

            <div>
              <h4 className="font-bold uppercase tracking-wider text-slate-400 text-xs mb-2">
                Maintenance & Calibration History
              </h4>
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
                {eqDetails.maintenanceHistory?.length > 0 ? (
                  eqDetails.maintenanceHistory.map((m) => (
                    <div key={m._id} className="p-3 flex items-center justify-between">
                      <div>
                        <span className="font-semibold text-slate-800 dark:text-slate-200 capitalize">
                          {m.maintenanceType?.replace('_', ' ')} • {m.serviceProvider}
                        </span>
                        <p className="text-slate-500 mt-0.5">{m.findings}</p>
                        <span className="text-[11px] text-slate-400">Performed: {new Date(m.performedDate).toLocaleDateString()}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-slate-900 dark:text-white">${m.cost?.toFixed(2)}</span>
                        <span className="text-[11px] text-slate-400 block">Next: {new Date(m.nextDueDate).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="p-4 text-center text-slate-400">No previous maintenance records.</p>
                )}
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Add Equipment Modal */}
      {isAddOpen && (
        <Modal
          isOpen={isAddOpen}
          onClose={() => setIsAddOpen(false)}
          title="Register Medical Device or Asset"
          maxWidth="max-w-2xl"
        >
          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Asset Code</label>
                <input
                  type="text"
                  required
                  value={addForm.equipmentCode}
                  onChange={(e) => setAddForm({ ...addForm, equipmentCode: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Equipment Name</label>
                <input
                  type="text"
                  required
                  value={addForm.name}
                  onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                  placeholder="e.g. Welch Allyn Digital Otoscope"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Category</label>
                <select
                  value={addForm.category}
                  onChange={(e) => setAddForm({ ...addForm, category: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="diagnostic">Diagnostic</option>
                  <option value="emergency_rescue">Emergency & Rescue</option>
                  <option value="monitoring">Monitoring Station</option>
                  <option value="therapeutic">Therapeutic</option>
                  <option value="sterilization">Sterilization</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Manufacturer</label>
                <input
                  type="text"
                  required
                  value={addForm.manufacturer}
                  onChange={(e) => setAddForm({ ...addForm, manufacturer: e.target.value })}
                  placeholder="e.g. Welch Allyn / Zoll Medical"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Serial Number</label>
                <input
                  type="text"
                  required
                  value={addForm.serialNumber}
                  onChange={(e) => setAddForm({ ...addForm, serialNumber: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Assigned Location</label>
                <input
                  type="text"
                  value={addForm.assignedLocation}
                  onChange={(e) => setAddForm({ ...addForm, assignedLocation: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Next Maintenance Due</label>
                <input
                  type="date"
                  value={addForm.nextMaintenanceDate}
                  onChange={(e) => setAddForm({ ...addForm, nextMaintenanceDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Calibration Due Date</label>
                <input
                  type="date"
                  value={addForm.calibrationDueDate}
                  onChange={(e) => setAddForm({ ...addForm, calibrationDueDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white"
              >
                {actionLoading ? 'Saving...' : 'Register Device'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Record Maintenance Modal */}
      {isMntOpen && selectedEq && (
        <Modal
          isOpen={isMntOpen}
          onClose={() => setIsMntOpen(false)}
          title={`Log Maintenance & Calibration: ${selectedEq.name}`}
          maxWidth="max-w-md"
        >
          <form onSubmit={handleMntSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Maintenance Type</label>
              <select
                value={mntForm.maintenanceType}
                onChange={(e) => setMntForm({ ...mntForm, maintenanceType: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                <option value="preventive">Preventive Maintenance</option>
                <option value="calibration">Precision Calibration</option>
                <option value="corrective">Corrective Repair</option>
                <option value="safety_inspection">Safety Inspection</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Service Provider / Technician</label>
              <input
                type="text"
                required
                value={mntForm.serviceProvider}
                onChange={(e) => setMntForm({ ...mntForm, serviceProvider: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Findings & Assessment Notes</label>
              <textarea
                rows={3}
                required
                value={mntForm.findings}
                onChange={(e) => setMntForm({ ...mntForm, findings: e.target.value })}
                className="w-full p-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Cost ($)</label>
                <input
                  type="number"
                  value={mntForm.cost}
                  onChange={(e) => setMntForm({ ...mntForm, cost: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Next Due Date</label>
                <input
                  type="date"
                  value={mntForm.nextDueDate}
                  onChange={(e) => setMntForm({ ...mntForm, nextDueDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsMntOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-amber-600 hover:bg-amber-700 text-white"
              >
                {actionLoading ? 'Recording...' : 'Save Maintenance Log'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Allocate Equipment Modal */}
      {isAllocateOpen && selectedEq && (
        <Modal
          isOpen={isAllocateOpen}
          onClose={() => setIsAllocateOpen(false)}
          title={`Allocate Equipment: ${selectedEq.name}`}
          maxWidth="max-w-md"
        >
          <form onSubmit={handleAllocateSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Assign to Employee</label>
              <select
                value={allocForm.employeeId}
                onChange={(e) => setAllocForm({ ...allocForm, employeeId: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                {employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.firstName} {emp.lastName} ({emp.employeeId}) • {emp.department}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Allocation Purpose</label>
              <input
                type="text"
                required
                value={allocForm.purpose}
                onChange={(e) => setAllocForm({ ...allocForm, purpose: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Expected Return Date</label>
              <input
                type="date"
                value={allocForm.returnDate}
                onChange={(e) => setAllocForm({ ...allocForm, returnDate: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAllocateOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white"
              >
                {actionLoading ? 'Allocating...' : 'Allocate Device'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
