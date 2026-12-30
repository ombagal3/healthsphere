import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Trash2,
  Plus,
  RefreshCw,
  Search,
  Filter,
  ArrowRight,
  ShieldAlert,
  CheckCircle2,
  Clock,
  Truck,
  FileCheck,
  AlertTriangle,
  History,
  Info,
  X,
} from 'lucide-react';
import { wasteService } from '../../services/wasteService.js';
import DataTable from '../../components/common/DataTable.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Modal from '../../components/common/Modal.jsx';
import LoadingSkeleton from '../../components/common/LoadingSkeleton.jsx';

const WASTE_STEPS = [
  { key: 'generated', label: '1. Generated', icon: Trash2 },
  { key: 'segregated', label: '2. Segregated', icon: Filter },
  { key: 'stored', label: '3. Stored', icon: Clock },
  { key: 'ready_for_collection', label: '4. Ready for Collection', icon: AlertTriangle },
  { key: 'transferred', label: '5. Transferred', icon: Truck },
  { key: 'disposed', label: '6. Disposed', icon: CheckCircle2 },
  { key: 'closed', label: '7. Closed', icon: FileCheck },
];

const CATEGORY_COLORS = {
  yellow: { bg: 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800', desc: 'Infectious & Anatomical Waste' },
  red: { bg: 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800', desc: 'Contaminated Plastics & Tubing' },
  white: { bg: 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600', desc: 'Sharps & Needles' },
  blue: { bg: 'bg-sky-100 text-sky-800 border-sky-300 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800', desc: 'Glassware & Metallic Implants' },
  cytotoxic: { bg: 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800', desc: 'Cytotoxic Drugs & Chemicals' },
};

export default function WasteList() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  const [searchParams, setSearchParams] = useSearchParams();

  // Filters
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [isLifecycleOpen, setIsLifecycleOpen] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Form states
  const [formData, setFormData] = useState({
    category: 'yellow',
    description: '',
    sourceDepartment: 'OHC Clinical Ward',
    quantity: '',
    unit: 'kg',
    segregationStatus: 'properly_segregated',
    storageLocation: 'Hazardous Waste Storage Bay 1',
  });

  const [transitionData, setTransitionData] = useState({
    notes: '',
    transferDetails: {
      authorizedCollector: 'EcoSafe Biomedical Solutions',
      manifestNumber: '',
      vehicleNumber: '',
    },
    disposalDetails: {
      method: 'High-Temperature Incineration',
      facilityName: 'Central Biohazard Treatment Plant',
      certificateReference: '',
    },
  });

  const fetchRecords = async (searchQuery = search) => {
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await wasteService.getWasteRecords({
        page,
        limit: 10,
        search: searchQuery,
        category: categoryFilter,
        currentStatus: statusFilter,
      });
      setRecords(res.data || []);
      setTotalPages(res.pagination?.totalPages || 1);
      setTotalRecords(res.pagination?.total || 0);

      // fetch stats
      const statsRes = await wasteService.getWasteStats();
      setStats(statsRes.data || null);
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load biomedical waste tracking records.');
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
      fetchRecords(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [page, search, categoryFilter, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchRecords(search);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setErrorMsg('');
      await wasteService.createWasteRecord({
        ...formData,
        quantity: parseFloat(formData.quantity),
      });
      setIsCreateOpen(false);
      setSuccessMsg('Biomedical waste logged successfully with generated tracking ID.');
      setFormData({
        category: 'yellow',
        description: '',
        sourceDepartment: 'OHC Clinical Ward',
        quantity: '',
        unit: 'kg',
        segregationStatus: 'properly_segregated',
        storageLocation: 'Hazardous Waste Storage Bay 1',
      });
      fetchRecords();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to log waste record.');
    }
  };

  const getNextStep = (currentStatus) => {
    const idx = WASTE_STEPS.findIndex((s) => s.key === currentStatus);
    if (idx !== -1 && idx < WASTE_STEPS.length - 1) {
      return WASTE_STEPS[idx + 1].key;
    }
    return null;
  };

  const handleAdvanceLifecycle = async (e) => {
    e.preventDefault();
    if (!selectedRecord) return;
    const nextStatus = getNextStep(selectedRecord.currentStatus);
    if (!nextStatus) return;

    try {
      setIsTransitioning(true);
      setErrorMsg('');

      const payload = {
        targetStatus: nextStatus,
        notes: transitionData.notes,
      };

      if (nextStatus === 'transferred') {
        payload.transferDetails = transitionData.transferDetails;
      } else if (nextStatus === 'disposed') {
        payload.disposalDetails = transitionData.disposalDetails;
      }

      await wasteService.transitionWasteStatus(selectedRecord._id, payload);

      setSuccessMsg(`Record ${selectedRecord.wasteTrackingNumber} advanced to ${nextStatus.toUpperCase()}!`);
      setIsLifecycleOpen(false);
      fetchRecords();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to advance waste lifecycle.');
    } finally {
      setIsTransitioning(false);
    }
  };

  const columns = [
    {
      header: 'Tracking No.',
      accessor: 'wasteTrackingNumber',
      cell: (row) => (
        <span className="font-mono text-sm font-semibold text-primary-600 dark:text-primary-400">
          {row.wasteTrackingNumber}
        </span>
      ),
    },
    {
      header: 'Category & Stream',
      cell: (row) => {
        const cat = CATEGORY_COLORS[row.category] || { bg: 'bg-slate-100', desc: row.category };
        return (
          <div className="flex flex-col">
            <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${cat.bg} capitalize w-fit`}>
              {row.category}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
              {cat.desc}
            </span>
          </div>
        );
      },
    },
    {
      header: 'Quantity',
      cell: (row) => (
        <span className="font-semibold text-slate-800 dark:text-slate-100">
          {row.quantity} <span className="text-xs font-normal text-slate-500">{row.unit}</span>
        </span>
      ),
    },
    {
      header: 'Source Dept',
      accessor: 'sourceDepartment',
    },
    {
      header: 'Storage Bay',
      accessor: 'storageLocation',
      cell: (row) => (
        <span className="text-xs text-slate-600 dark:text-slate-300">
          {row.storageLocation || 'N/A'}
        </span>
      ),
    },
    {
      header: 'Lifecycle Status',
      cell: (row) => <StatusBadge status={row.currentStatus} />,
    },
    {
      header: 'Logged Date',
      cell: (row) => (
        <span className="text-xs text-slate-500">
          {new Date(row.generatedDate || row.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      header: 'Actions',
      cell: (row) => (
        <button
          onClick={() => {
            setSelectedRecord(row);
            setTransitionData({
              notes: '',
              transferDetails: {
                authorizedCollector: row.transferDetails?.authorizedCollector || 'EcoSafe Biomedical Solutions',
                manifestNumber: row.transferDetails?.manifestNumber || `MAN-${Date.now().toString().slice(-6)}`,
                vehicleNumber: row.transferDetails?.vehicleNumber || 'MH-12-AQ-4491',
              },
              disposalDetails: {
                method: row.disposalDetails?.method || 'High-Temperature Incineration',
                facilityName: row.disposalDetails?.facilityName || 'Central Biohazard Treatment Plant',
                certificateReference: row.disposalDetails?.certificateReference || `CERT-${Date.now().toString().slice(-6)}`,
              },
            });
            setIsLifecycleOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 dark:text-primary-300 dark:bg-primary-950/50 dark:hover:bg-primary-900/50 rounded-lg transition-colors"
        >
          <History className="w-3.5 h-3.5" />
          Lifecycle & Audit
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Trash2 className="w-7 h-7 text-primary-600 dark:text-primary-400" />
            Biomedical Waste Lifecycle Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Track and audit bio-hazardous waste through its mandatory 7-stage chain of custody from generation to disposal.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchRecords}
            className="p-2 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-850"
            title="Refresh records"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium rounded-lg shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            Log New Waste
          </button>
        </div>
      </div>

      {/* Alerts */}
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

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-850 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-medium text-slate-500">Total Logged</span>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {stats?.totalRecords || totalRecords}
          </p>
          <span className="text-xs text-slate-400">All registered batches</span>
        </div>
        <div className="bg-white dark:bg-slate-850 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-medium text-amber-600 dark:text-amber-400">In Storage Bays</span>
          <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
            {stats?.inStorage || 0}
          </p>
          <span className="text-xs text-slate-400">Awaiting collection handover</span>
        </div>
        <div className="bg-white dark:bg-slate-850 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-medium text-sky-600 dark:text-sky-400">In Transit / Transferred</span>
          <p className="text-2xl font-bold text-sky-600 dark:text-sky-400 mt-1">
            {stats?.transferred || 0}
          </p>
          <span className="text-xs text-slate-400">With authorized vendor</span>
        </div>
        <div className="bg-white dark:bg-slate-850 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Disposed & Closed</span>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {stats?.disposed || 0}
          </p>
          <span className="text-xs text-slate-400">Verified certification</span>
        </div>
      </div>

      {/* Color Stream Guide */}
      <div className="bg-slate-50 dark:bg-slate-900/60 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 flex flex-wrap gap-3 items-center justify-between text-xs">
        <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
          <Info className="w-4 h-4 text-primary-500" />
          Segregation Streams:
        </span>
        {Object.entries(CATEGORY_COLORS).map(([key, item]) => (
          <span key={key} className={`px-2.5 py-1 rounded-md border font-medium ${item.bg}`}>
            <span className="capitalize font-bold">{key}:</span> {item.desc}
          </span>
        ))}
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-slate-850 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row gap-4 items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search tracking #, dept, staff..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-8 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                fetchRecords('');
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </form>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Category:</span>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm text-slate-700 dark:text-slate-200"
            >
              <option value="all">All Categories</option>
              <option value="yellow">Yellow (Infectious)</option>
              <option value="red">Red (Plastics)</option>
              <option value="white">White (Sharps)</option>
              <option value="blue">Blue (Glassware)</option>
              <option value="cytotoxic">Cytotoxic</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm text-slate-700 dark:text-slate-200"
            >
              <option value="all">All Steps</option>
              {WASTE_STEPS.map((s) => (
                <option key={s.key} value={s.key}>{s.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Table */}
      {loading ? (
        <LoadingSkeleton count={6} />
      ) : (
        <DataTable
          columns={columns}
          data={records}
          pagination={{
            page,
            totalPages,
            total: totalRecords,
            onPageChange: (newPage) => setPage(newPage),
          }}
          emptyMessage="No biomedical waste records found matching filter criteria."
        />
      )}

      {/* Log New Waste Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Log New Biomedical Waste Record"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Waste Category & Stream *
            </label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm"
              required
            >
              <option value="yellow">Yellow — Infectious & Anatomical Waste</option>
              <option value="red">Red — Contaminated Plastics & IV Tubing</option>
              <option value="white">White — Needles, Scalpels & Contaminated Sharps</option>
              <option value="blue">Blue — Glass Ampoules & Metallic Implants</option>
              <option value="cytotoxic">Cytotoxic — Chemotherapy & Expired Cytotoxic Drugs</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Quantity *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm"
                placeholder="e.g. 4.5"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Unit
              </label>
              <select
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm"
              >
                <option value="kg">Kilograms (kg)</option>
                <option value="liters">Liters (L)</option>
                <option value="bags">Puncturable Proof Bags</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Source Department / Clinic Area *
            </label>
            <input
              type="text"
              required
              value={formData.sourceDepartment}
              onChange={(e) => setFormData({ ...formData, sourceDepartment: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm"
              placeholder="e.g. OHC Ward A, Pathology Lab, First Aid Station"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Designated Storage Bay / Room
            </label>
            <input
              type="text"
              value={formData.storageLocation}
              onChange={(e) => setFormData({ ...formData, storageLocation: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm"
              placeholder="e.g. Hazardous Bay 1, Cold Storage Container 3"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Description / Contents
            </label>
            <textarea
              rows={2}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm"
              placeholder="e.g. Soiled cotton bandages, blood collection vials, used syringes..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              className="px-4 py-2 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-sm font-medium"
            >
              Generate Waste Record
            </button>
          </div>
        </form>
      </Modal>

      {/* Lifecycle Stepper & Transition Modal */}
      {selectedRecord && (
        <Modal
          isOpen={isLifecycleOpen}
          onClose={() => setIsLifecycleOpen(false)}
          title={`Chain-of-Custody Lifecycle: ${selectedRecord.wasteTrackingNumber}`}
          maxWidth="max-w-3xl"
        >
          <div className="space-y-6">
            {/* Record Overview */}
            <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-lg flex items-center justify-between text-xs">
              <div>
                <span className="text-slate-500">Category: </span>
                <span className="font-semibold capitalize text-slate-800 dark:text-slate-200">
                  {selectedRecord.category} ({selectedRecord.quantity} {selectedRecord.unit})
                </span>
              </div>
              <div>
                <span className="text-slate-500">Origin: </span>
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {selectedRecord.sourceDepartment}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Current Status: </span>
                <StatusBadge status={selectedRecord.currentStatus} />
              </div>
            </div>

            {/* Stepper Visualization */}
            <div>
              <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-3">
                Mandatory 7-Stage Progression
              </h3>
              <div className="relative flex items-center justify-between">
                {WASTE_STEPS.map((step, idx) => {
                  const currentIdx = WASTE_STEPS.findIndex((s) => s.key === selectedRecord.currentStatus);
                  const isCompleted = idx < currentIdx;
                  const isCurrent = idx === currentIdx;
                  const StepIcon = step.icon;

                  return (
                    <div key={step.key} className="flex flex-col items-center z-10 flex-1">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all ${
                          isCompleted
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : isCurrent
                            ? 'bg-primary-600 border-primary-600 text-white ring-4 ring-primary-100 dark:ring-primary-950'
                            : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-400'
                        }`}
                      >
                        <StepIcon className="w-4 h-4" />
                      </div>
                      <span className={`text-[11px] text-center mt-2 font-medium leading-tight ${
                        isCurrent
                          ? 'text-primary-600 dark:text-primary-400 font-bold'
                          : isCompleted
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-400'
                      }`}>
                        {step.label.split('. ')[1]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Advance to Next Step Form */}
            {selectedRecord.currentStatus !== 'closed' ? (
              <form onSubmit={handleAdvanceLifecycle} className="p-4 bg-primary-50/50 dark:bg-primary-950/20 border border-primary-200 dark:border-primary-900 rounded-xl space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-primary-900 dark:text-primary-200 flex items-center gap-2">
                    <ArrowRight className="w-4 h-4" />
                    Next Authorized Step: {getNextStep(selectedRecord.currentStatus)?.toUpperCase().replace(/_/g, ' ')}
                  </h4>
                  <span className="text-xs text-primary-700 dark:text-primary-300">
                    Step {WASTE_STEPS.findIndex((s) => s.key === selectedRecord.currentStatus) + 2} of 7
                  </span>
                </div>

                {/* Additional conditional inputs based on target status */}
                {getNextStep(selectedRecord.currentStatus) === 'transferred' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white dark:bg-slate-900 p-3 rounded-lg border border-primary-100 dark:border-primary-950">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Authorized Collector *
                      </label>
                      <input
                        type="text"
                        required
                        value={transitionData.transferDetails.authorizedCollector}
                        onChange={(e) =>
                          setTransitionData({
                            ...transitionData,
                            transferDetails: { ...transitionData.transferDetails, authorizedCollector: e.target.value },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded text-xs bg-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Manifest Number *
                      </label>
                      <input
                        type="text"
                        required
                        value={transitionData.transferDetails.manifestNumber}
                        onChange={(e) =>
                          setTransitionData({
                            ...transitionData,
                            transferDetails: { ...transitionData.transferDetails, manifestNumber: e.target.value },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded text-xs bg-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Authorized Vehicle No.
                      </label>
                      <input
                        type="text"
                        value={transitionData.transferDetails.vehicleNumber}
                        onChange={(e) =>
                          setTransitionData({
                            ...transitionData,
                            transferDetails: { ...transitionData.transferDetails, vehicleNumber: e.target.value },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded text-xs bg-transparent"
                      />
                    </div>
                  </div>
                )}

                {getNextStep(selectedRecord.currentStatus) === 'disposed' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white dark:bg-slate-900 p-3 rounded-lg border border-primary-100 dark:border-primary-950">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Disposal Method *
                      </label>
                      <input
                        type="text"
                        required
                        value={transitionData.disposalDetails.method}
                        onChange={(e) =>
                          setTransitionData({
                            ...transitionData,
                            disposalDetails: { ...transitionData.disposalDetails, method: e.target.value },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded text-xs bg-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Treatment Facility *
                      </label>
                      <input
                        type="text"
                        required
                        value={transitionData.disposalDetails.facilityName}
                        onChange={(e) =>
                          setTransitionData({
                            ...transitionData,
                            disposalDetails: { ...transitionData.disposalDetails, facilityName: e.target.value },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded text-xs bg-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Disposal Certificate Ref
                      </label>
                      <input
                        type="text"
                        value={transitionData.disposalDetails.certificateReference}
                        onChange={(e) =>
                          setTransitionData({
                            ...transitionData,
                            disposalDetails: { ...transitionData.disposalDetails, certificateReference: e.target.value },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded text-xs bg-transparent"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Transition Verification Notes
                  </label>
                  <input
                    type="text"
                    value={transitionData.notes}
                    onChange={(e) => setTransitionData({ ...transitionData, notes: e.target.value })}
                    placeholder="e.g. Weigh-in verified against manifest, loaded in refrigerated vehicle"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-xs"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isTransitioning}
                    className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-xs font-medium flex items-center gap-2 shadow-sm transition-colors"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                    {isTransitioning ? 'Verifying & Saving...' : 'Advance Lifecycle Stage'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-lg flex items-center gap-2 text-emerald-800 dark:text-emerald-300 text-xs">
                <CheckCircle2 className="w-4 h-4" />
                This biomedical waste batch is fully disposed, verified, and officially closed.
              </div>
            )}

            {/* Audit History Timeline */}
            <div>
              <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                Chain of Custody Audit Trail
              </h3>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {selectedRecord.lifecycleHistory?.map((event, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-xs flex items-start justify-between"
                  >
                    <div>
                      <span className="font-semibold capitalize text-slate-800 dark:text-slate-200">
                        {event.status?.replace(/_/g, ' ')}
                      </span>
                      <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                        {event.notes || 'No comments'}
                      </p>
                      <span className="text-[10px] text-slate-400">
                        Logged by: {event.userName || 'System Staff'}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 whitespace-nowrap ml-2">
                      {new Date(event.timestamp).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsLifecycleOpen(false)}
                className="px-4 py-2 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
