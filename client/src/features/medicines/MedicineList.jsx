import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { medicineService } from '../../services/medicineService.js';
import { employeeService } from '../../services/employeeService.js';
import { DataTable } from '../../components/common/DataTable.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import {
  Pill,
  Plus,
  Search,
  Package,
  AlertTriangle,
  Clock,
  ArrowRightLeft,
  Calendar,
  Layers,
  History,
  CheckCircle2,
  AlertCircle,
  Eye,
  Warehouse,
  X,
} from 'lucide-react';

export const MedicineList = () => {
  const user = useSelector((state) => state.auth.user);
  const canManage = ['super_admin', 'inventory_manager'].includes(user?.role);
  const [searchParams, setSearchParams] = useSearchParams();

  const [activeMainTab, setActiveMainTab] = useState('inventory'); // 'inventory' | 'transactions' | 'alerts'

  // Medicines state
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0, limit: 10, page: 1 });
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Transactions state
  const [transactions, setTransactions] = useState([]);
  const [transPage, setTransPage] = useState(1);
  const [transPagination, setTransPagination] = useState({ totalPages: 1, total: 0, limit: 15, page: 1 });

  // Alerts state
  const [alerts, setAlerts] = useState(null);

  // Modals state
  const [isAddMedOpen, setIsAddMedOpen] = useState(false);
  const [isBatchOpen, setIsBatchOpen] = useState(false);
  const [isTransactOpen, setIsTransactOpen] = useState(false);
  const [selectedMed, setSelectedMed] = useState(null);
  const [medDetails, setMedDetails] = useState(null);

  const [employees, setEmployees] = useState([]);

  // Forms
  const [medForm, setMedForm] = useState({
    medicineCode: `MED-${Math.floor(100 + Math.random() * 900)}`,
    name: '',
    genericName: '',
    category: 'analgesic',
    manufacturer: '',
    supplier: 'MedPlus Wholesale Supply',
    unit: 'tablets',
    purchasePrice: 0.5,
    storageLocation: 'Pharmacy Shelf A-1',
    minThreshold: 25,
  });

  const [batchForm, setBatchForm] = useState({
    medicineId: '',
    batchNumber: `BATCH-${Date.now().toString().slice(-6)}`,
    manufacturingDate: new Date().toISOString().split('T')[0],
    expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    quantityReceived: 100,
    unitCost: 0.5,
  });

  const [transactForm, setTransactForm] = useState({
    medicineId: '',
    batchNumber: '',
    transactionType: 'issue',
    quantity: 10,
    reason: 'First aid kit clinic replenishment',
    recipientEmployeeId: '',
  });

  const [actionLoading, setActionLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchMedicines = async (currentPage = page, searchQuery = search) => {
    try {
      setLoading(true);
      const res = await medicineService.getMedicines({
        page: currentPage,
        limit: 10,
        search: searchQuery,
        category: categoryFilter,
        status: statusFilter,
      });
      setMedicines(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setErrorMsg('Failed to load medicines.');
    } finally {
      setLoading(false);
    }
  };

  const fetchTransactions = async (currentPage = transPage) => {
    try {
      const res = await medicineService.getTransactions({ page: currentPage, limit: 15 });
      setTransactions(res.data);
      setTransPagination(res.pagination);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAlerts = async () => {
    try {
      const res = await medicineService.getAlerts();
      setAlerts(res);
    } catch (err) {
      console.error(err);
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
    if (activeMainTab === 'inventory') {
      const timer = setTimeout(() => {
        fetchMedicines(1, search);
        setPage(1);
      }, 300);
      return () => clearTimeout(timer);
    } else if (activeMainTab === 'transactions') {
      fetchTransactions(1);
    } else if (activeMainTab === 'alerts') {
      fetchAlerts();
    }
  }, [activeMainTab, search, categoryFilter, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchMedicines(1, search);
    setPage(1);
  };

  const handleOpenAddMedicine = () => {
    setMedForm({
      medicineCode: `MED-${Math.floor(100 + Math.random() * 900)}`,
      name: '',
      genericName: '',
      category: 'analgesic',
      manufacturer: '',
      supplier: 'MedPlus Wholesale Supply',
      unit: 'tablets',
      purchasePrice: 0.5,
      storageLocation: 'Pharmacy Shelf A-1',
      minThreshold: 25,
    });
    setIsAddMedOpen(true);
  };

  const handleOpenAddBatch = (med) => {
    setBatchForm({
      medicineId: med._id,
      batchNumber: `BATCH-${Date.now().toString().slice(-6)}`,
      manufacturingDate: new Date().toISOString().split('T')[0],
      expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      quantityReceived: 100,
      unitCost: med.purchasePrice || 0.5,
    });
    setSelectedMed(med);
    setIsBatchOpen(true);
  };

  const handleOpenTransact = async (med) => {
    try {
      const empRes = await employeeService.getEmployees({ limit: 100 });
      setEmployees(empRes.data || []);
      setTransactForm({
        medicineId: med._id,
        batchNumber: '',
        transactionType: 'issue',
        quantity: 1,
        reason: 'Authorized issue',
        recipientEmployeeId: empRes.data?.[0]?._id || '',
      });
      setSelectedMed(med);
      setIsTransactOpen(true);
    } catch (err) {
      console.error(err);
    }
  };

  const handleInspectMedicine = async (med) => {
    try {
      setSelectedMed(med);
      const res = await medicineService.getMedicineById(med._id);
      setMedDetails(res);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateMedicineSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setErrorMsg('');
    try {
      await medicineService.createMedicine(medForm);
      setSuccessMsg(`Medicine ${medForm.name} added to pharmacy catalog.`);
      setIsAddMedOpen(false);
      fetchMedicines(1);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to add medicine.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddBatchSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setErrorMsg('');
    try {
      await medicineService.addBatch(batchForm);
      setSuccessMsg(`Batch ${batchForm.batchNumber} received successfully.`);
      setIsBatchOpen(false);
      fetchMedicines(page);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to add batch.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleTransactSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setErrorMsg('');
    try {
      await medicineService.transactStock(transactForm);
      setSuccessMsg(`Inventory ${transactForm.transactionType} completed.`);
      setIsTransactOpen(false);
      fetchMedicines(page);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to process transaction.');
    } finally {
      setActionLoading(false);
    }
  };

  const columns = [
    {
      header: 'Code',
      accessor: 'medicineCode',
      cellClass: 'font-mono font-semibold text-brand-600 dark:text-brand-400',
    },
    {
      header: 'Medicine Name',
      render: (row) => (
        <div>
          <div className="font-semibold text-slate-900 dark:text-white">{row.name}</div>
          <div className="text-[11px] text-slate-400">{row.genericName} • {row.manufacturer}</div>
        </div>
      ),
    },
    {
      header: 'Category',
      render: (row) => (
        <span className="capitalize text-xs text-slate-600 dark:text-slate-300">
          {row.category}
        </span>
      ),
    },
    {
      header: 'Current Stock',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <span className="font-bold text-slate-900 dark:text-white">{row.currentStock}</span>
          <span className="text-[11px] text-slate-400">{row.unit}</span>
          {row.currentStock <= row.minThreshold && (
            <span className="text-[10px] text-amber-600 bg-amber-50 dark:bg-amber-950 px-1 rounded font-semibold">
              Min: {row.minThreshold}
            </span>
          )}
        </div>
      ),
    },
    { header: 'Storage Location', accessor: 'storageLocation' },
    {
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} size="sm" />,
    },
    {
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => handleInspectMedicine(row)}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-brand-600"
            title="Inspect Batches & History"
          >
            <Eye className="w-4 h-4" />
          </button>

          {canManage && (
            <>
              <button
                onClick={() => handleOpenAddBatch(row)}
                className="px-2 py-1 text-xs font-semibold rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-300"
                title="Stock Receipt (New Batch)"
              >
                + Batch
              </button>
              <button
                onClick={() => handleOpenTransact(row)}
                className="px-2 py-1 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-700 dark:text-slate-300"
                title="Stock Transaction"
              >
                Transact
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  const transactionColumns = [
    { header: 'Tx #', accessor: 'transactionNumber', cellClass: 'font-mono text-brand-600' },
    { header: 'Medicine', accessor: 'medicineName' },
    {
      header: 'Type',
      render: (row) => (
        <span className="capitalize px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 dark:bg-slate-800">
          {row.transactionType}
        </span>
      ),
    },
    {
      header: 'Quantity',
      render: (row) => (
        <span className={row.transactionType === 'issue' || row.transactionType === 'disposal' ? 'text-rose-600 font-bold' : 'text-emerald-600 font-bold'}>
          {row.transactionType === 'issue' || row.transactionType === 'disposal' ? '-' : '+'}{row.quantity}
        </span>
      ),
    },
    { header: 'Remaining Balance', accessor: 'remainingStock', cellClass: 'font-semibold' },
    { header: 'Reason / Reference', accessor: 'reason' },
    { header: 'Recipient', render: (row) => row.recipientName || 'Clinic Dispense' },
    { header: 'Performed By', accessor: 'performedByName' },
    { header: 'Date', render: (row) => new Date(row.createdAt).toLocaleDateString() },
  ];

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Pill className="w-5 h-5 text-purple-600" />
            <span>Pharmacy & Medicines Inventory</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Monitor batch-wise stock, track automated low-stock & expiry alerts, and maintain auditable stock movements.
          </p>
        </div>

        {canManage && (
          <button
            onClick={handleOpenAddMedicine}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white shadow-sm transition-colors flex items-center gap-1.5 self-start"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add New Medicine</span>
          </button>
        )}
      </div>

      {/* Main Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 text-xs">
        <button
          onClick={() => setActiveMainTab('inventory')}
          className={`flex items-center gap-1.5 px-4 py-2.5 border-b-2 font-medium transition-colors ${
            activeMainTab === 'inventory'
              ? 'border-brand-600 text-brand-600 dark:text-brand-400 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>Stock Catalog</span>
        </button>

        <button
          onClick={() => setActiveMainTab('transactions')}
          className={`flex items-center gap-1.5 px-4 py-2.5 border-b-2 font-medium transition-colors ${
            activeMainTab === 'transactions'
              ? 'border-brand-600 text-brand-600 dark:text-brand-400 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>Audit Transaction History</span>
        </button>

        <button
          onClick={() => setActiveMainTab('alerts')}
          className={`flex items-center gap-1.5 px-4 py-2.5 border-b-2 font-medium transition-colors ${
            activeMainTab === 'alerts'
              ? 'border-brand-600 text-brand-600 dark:text-brand-400 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
          <span>Expiry & Low Stock Alerts</span>
        </button>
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

      {/* Tab 1: Stock Catalog */}
      {activeMainTab === 'inventory' && (
        <>
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
            <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search medicine name, code, manufacturer..."
                className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    fetchMedicines(1, '');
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
                <option value="all">All Categories</option>
                <option value="analgesic">Analgesic (Pain Relief)</option>
                <option value="antibiotic">Antibiotic</option>
                <option value="antiseptic">Antiseptic & Topical</option>
                <option value="respiratory">Respiratory & Inhalers</option>
                <option value="cardiovascular">Cardiovascular</option>
                <option value="first_aid">First Aid Supplies</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <option value="all">All Stock Statuses</option>
                <option value="in_stock">In Stock</option>
                <option value="low_stock">Low Stock Alert</option>
                <option value="out_of_stock">Out of Stock</option>
              </select>
            </div>
          </div>

          <DataTable
            columns={columns}
            data={medicines}
            loading={loading}
            pagination={pagination}
            onPageChange={(p) => {
              setPage(p);
              fetchMedicines(p);
            }}
            onRowClick={(row) => handleInspectMedicine(row)}
          />
        </>
      )}

      {/* Tab 2: Transactions */}
      {activeMainTab === 'transactions' && (
        <DataTable
          columns={transactionColumns}
          data={transactions}
          loading={false}
          pagination={transPagination}
          onPageChange={(p) => {
            setTransPage(p);
            fetchTransactions(p);
          }}
          emptyMessage="No stock transactions recorded yet."
        />
      )}

      {/* Tab 3: Alerts */}
      {activeMainTab === 'alerts' && alerts && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/80 rounded-2xl p-5 shadow-sm">
            <h3 className="text-sm font-bold text-amber-800 dark:text-amber-300 flex items-center gap-2 mb-3">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>Near-Expiry Medicine Batches (Next 60 Days)</span>
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {alerts.expiringBatches?.length > 0 ? (
                alerts.expiringBatches.map((b) => (
                  <div key={b._id} className="py-2.5 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">{b.medicineId?.name}</div>
                      <div className="text-[11px] text-slate-400">Batch: {b.batchNumber} • {b.availableQuantity} available</div>
                    </div>
                    <div className="text-right">
                      <span className="text-rose-600 font-semibold block">Expires {new Date(b.expiryDate).toLocaleDateString()}</span>
                      <span className="text-[10px] text-slate-400">{b.medicineId?.storageLocation}</span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="py-6 text-slate-400 text-center">No batches near expiry.</p>
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800/80 rounded-2xl p-5 shadow-sm">
            <h3 className="text-sm font-bold text-rose-800 dark:text-rose-300 flex items-center gap-2 mb-3">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>Low-Stock & Depleted Items</span>
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {[...(alerts.lowStock || []), ...(alerts.outOfStock || [])].map((m) => (
                <div key={m._id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">{m.name}</div>
                    <div className="text-[11px] text-slate-400">Min threshold: {m.minThreshold} {m.unit}</div>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-rose-600 block">{m.currentStock} {m.unit}</span>
                    <StatusBadge status={m.status} size="sm" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Inspect Medicine Modal */}
      {selectedMed && medDetails && (
        <Modal
          isOpen={!!selectedMed && !isBatchOpen && !isTransactOpen}
          onClose={() => {
            setSelectedMed(null);
            setMedDetails(null);
          }}
          title={selectedMed.name}
          subtitle={`Code: ${selectedMed.medicineCode} • Generic: ${selectedMed.genericName}`}
          maxWidth="max-w-3xl"
        >
          <div className="space-y-4 text-xs">
            {/* Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
              <div>
                <span className="text-slate-400 block text-[11px]">Current Stock</span>
                <span className="font-bold text-base text-brand-600">{selectedMed.currentStock} {selectedMed.unit}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Min Threshold</span>
                <span className="font-semibold">{selectedMed.minThreshold} {selectedMed.unit}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Unit Price</span>
                <span className="font-semibold">${selectedMed.purchasePrice?.toFixed(2)}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Location</span>
                <span className="font-semibold">{selectedMed.storageLocation}</span>
              </div>
            </div>

            {/* Batches Table */}
            <div>
              <h4 className="font-bold uppercase tracking-wider text-slate-400 text-xs mb-2">Tracked Batches</h4>
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
                {medDetails.batches?.map((b) => (
                  <div key={b._id} className="p-3 flex items-center justify-between">
                    <div>
                      <span className="font-mono font-semibold">{b.batchNumber}</span>
                      <span className="text-slate-400 block text-[11px]">Mfg: {b.manufacturingDate ? new Date(b.manufacturingDate).toLocaleDateString() : 'N/A'}</span>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-slate-900 dark:text-white">{b.availableQuantity} / {b.quantityReceived}</span>
                      <span className="text-[11px] text-rose-500 block">Exp: {new Date(b.expiryDate).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Add Medicine Modal */}
      {isAddMedOpen && (
        <Modal
          isOpen={isAddMedOpen}
          onClose={() => setIsAddMedOpen(false)}
          title="Add New Medicine to Pharmacy Catalog"
          maxWidth="max-w-2xl"
        >
          <form onSubmit={handleCreateMedicineSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Medicine Code</label>
                <input
                  type="text"
                  required
                  value={medForm.medicineCode}
                  onChange={(e) => setMedForm({ ...medForm, medicineCode: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Medicine Commercial Name</label>
                <input
                  type="text"
                  required
                  value={medForm.name}
                  onChange={(e) => setMedForm({ ...medForm, name: e.target.value })}
                  placeholder="e.g. Paracetamol 500mg"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Generic Chemical Name</label>
                <input
                  type="text"
                  required
                  value={medForm.genericName}
                  onChange={(e) => setMedForm({ ...medForm, genericName: e.target.value })}
                  placeholder="e.g. Acetaminophen"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Category</label>
                <select
                  value={medForm.category}
                  onChange={(e) => setMedForm({ ...medForm, category: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="analgesic">Analgesic</option>
                  <option value="antibiotic">Antibiotic</option>
                  <option value="antiseptic">Antiseptic</option>
                  <option value="cardiovascular">Cardiovascular</option>
                  <option value="first_aid">First Aid</option>
                  <option value="respiratory">Respiratory</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Unit of Measurement</label>
                <select
                  value={medForm.unit}
                  onChange={(e) => setMedForm({ ...medForm, unit: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="tablets">Tablets</option>
                  <option value="strips">Strips</option>
                  <option value="bottles">Bottles</option>
                  <option value="tubes">Tubes</option>
                  <option value="injections">Injections</option>
                  <option value="boxes">Boxes</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Min Alert Threshold</label>
                <input
                  type="number"
                  min="1"
                  value={medForm.minThreshold}
                  onChange={(e) => setMedForm({ ...medForm, minThreshold: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Purchase Unit Price ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={medForm.purchasePrice}
                  onChange={(e) => setMedForm({ ...medForm, purchasePrice: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Manufacturer</label>
                <input
                  type="text"
                  required
                  value={medForm.manufacturer}
                  onChange={(e) => setMedForm({ ...medForm, manufacturer: e.target.value })}
                  placeholder="e.g. Apex Pharmaceuticals"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Storage Location</label>
                <input
                  type="text"
                  value={medForm.storageLocation}
                  onChange={(e) => setMedForm({ ...medForm, storageLocation: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAddMedOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white"
              >
                {actionLoading ? 'Saving...' : 'Add Medicine'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Add Batch Modal */}
      {isBatchOpen && selectedMed && (
        <Modal
          isOpen={isBatchOpen}
          onClose={() => setIsBatchOpen(false)}
          title={`Stock Receipt: New Batch for ${selectedMed.name}`}
          maxWidth="max-w-md"
        >
          <form onSubmit={handleAddBatchSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Batch Number</label>
              <input
                type="text"
                required
                value={batchForm.batchNumber}
                onChange={(e) => setBatchForm({ ...batchForm, batchNumber: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Manufacturing Date</label>
                <input
                  type="date"
                  value={batchForm.manufacturingDate}
                  onChange={(e) => setBatchForm({ ...batchForm, manufacturingDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Expiry Date</label>
                <input
                  type="date"
                  required
                  value={batchForm.expiryDate}
                  onChange={(e) => setBatchForm({ ...batchForm, expiryDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Quantity Received ({selectedMed.unit})</label>
              <input
                type="number"
                min="1"
                required
                value={batchForm.quantityReceived}
                onChange={(e) => setBatchForm({ ...batchForm, quantityReceived: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsBatchOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white"
              >
                {actionLoading ? 'Recording...' : 'Add Stock Batch'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Stock Transaction Modal */}
      {isTransactOpen && selectedMed && (
        <Modal
          isOpen={isTransactOpen}
          onClose={() => setIsTransactOpen(false)}
          title={`Stock Movement: ${selectedMed.name}`}
          subtitle={`Current Available Stock: ${selectedMed.currentStock} ${selectedMed.unit}`}
          maxWidth="max-w-md"
        >
          <form onSubmit={handleTransactSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Transaction Type</label>
              <select
                value={transactForm.transactionType}
                onChange={(e) => setTransactForm({ ...transactForm, transactionType: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                <option value="issue">Issue to Employee/Clinic</option>
                <option value="return">Return to Stock</option>
                <option value="adjustment">Audited Stock Adjustment</option>
                <option value="disposal">Expired Stock Disposal</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Quantity ({selectedMed.unit})</label>
              <input
                type="number"
                min="1"
                required
                value={transactForm.quantity}
                onChange={(e) => setTransactForm({ ...transactForm, quantity: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>

            {transactForm.transactionType === 'issue' && (
              <div>
                <label className="block text-xs font-semibold mb-1">Recipient Employee</label>
                <select
                  value={transactForm.recipientEmployeeId}
                  onChange={(e) => setTransactForm({ ...transactForm, recipientEmployeeId: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="">Clinic / First Aid Station</option>
                  {employees.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.firstName} {emp.lastName} ({emp.employeeId})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1">Reason / Reference Documentation</label>
              <input
                type="text"
                required
                value={transactForm.reason}
                onChange={(e) => setTransactForm({ ...transactForm, reason: e.target.value })}
                placeholder="Reason is strictly required for audit trails..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsTransactOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white"
              >
                {actionLoading ? 'Processing...' : 'Record Transaction'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
