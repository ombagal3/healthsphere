import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { visitService } from '../../services/visitService.js';
import { employeeService } from '../../services/employeeService.js';
import { medicineService } from '../../services/medicineService.js';
import { DataTable } from '../../components/common/DataTable.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import {
  Stethoscope,
  Plus,
  Search,
  Eye,
  AlertTriangle,
  Clock,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Pill,
  ShieldAlert,
  X,
} from 'lucide-react';

export const MedicalVisitList = () => {
  const user = useSelector((state) => state.auth.user);
  const isClinical = ['super_admin', 'doctor', 'nurse'].includes(user?.role);
  const [searchParams, setSearchParams] = useSearchParams();

  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0, limit: 10, page: 1 });
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [typeFilter, setTypeFilter] = useState('all');
  const [followUpFilter, setFollowUpFilter] = useState('all');

  // Modals
  const [selectedVisit, setSelectedVisit] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [medicines, setMedicines] = useState([]);

  const [actionLoading, setActionLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Form state
  const [formData, setFormData] = useState({
    employeeId: '',
    visitDate: new Date().toISOString().split('T')[0],
    visitType: 'routine',
    symptoms: '',
    bloodPressure: '120/80',
    temperature: 98.6,
    diagnosis: '',
    clinicalNotes: '',
    treatmentGiven: '',
    dispenseMedicineId: '',
    dispenseQuantity: 0,
    followUpRequired: false,
    nextVisitDate: '',
    occupationalInjuryReported: false,
    injuryLocation: '',
    injurySeverity: 'minor',
  });

  const fetchVisits = async (currentPage = page, searchQuery = search) => {
    try {
      setLoading(true);
      const res = await visitService.getVisits({
        page: currentPage,
        limit: 10,
        search: searchQuery,
        visitType: typeFilter,
        followUpStatus: followUpFilter,
      });
      setVisits(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setErrorMsg('Failed to load medical visits.');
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
      fetchVisits(1, search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, typeFilter, followUpFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchVisits(1, search);
    setPage(1);
  };

  const handleOpenCreateModal = async () => {
    try {
      const [empRes, medRes] = await Promise.all([
        employeeService.getEmployees({ limit: 100 }),
        medicineService.getMedicines({ limit: 100 }),
      ]);
      setEmployees(empRes.data || []);
      setMedicines(medRes.data || []);
      if (empRes.data?.length > 0) {
        setFormData((prev) => ({ ...prev, employeeId: empRes.data[0]._id }));
      }
      setIsFormOpen(true);
    } catch (err) {
      setErrorMsg('Failed to fetch employee or pharmacy data.');
    }
  };

  const handleCreateVisit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setErrorMsg('');

    try {
      const prescribedMedicines = [];
      if (formData.dispenseMedicineId && Number(formData.dispenseQuantity) > 0) {
        const med = medicines.find((m) => m._id === formData.dispenseMedicineId);
        prescribedMedicines.push({
          medicineId: formData.dispenseMedicineId,
          medicineName: med ? med.name : 'Prescribed Item',
          dosage: 'Standard Dosage',
          quantityDispensed: Number(formData.dispenseQuantity),
        });
      }

      const payload = {
        employeeId: formData.employeeId,
        visitDate: formData.visitDate,
        visitType: formData.visitType,
        symptoms: formData.symptoms,
        vitals: {
          bloodPressure: formData.bloodPressure,
          temperature: Number(formData.temperature),
        },
        diagnosis: formData.diagnosis,
        clinicalNotes: formData.clinicalNotes,
        treatmentGiven: formData.treatmentGiven,
        prescribedMedicines,
        followUpRequired: formData.followUpRequired,
        nextVisitDate: formData.followUpRequired ? formData.nextVisitDate : undefined,
        occupationalInjuryReported: formData.occupationalInjuryReported,
        injuryDetails: formData.occupationalInjuryReported
          ? {
              locationOnBody: formData.injuryLocation,
              severity: formData.injurySeverity,
            }
          : undefined,
      };

      await visitService.createVisit(payload);
      setSuccessMsg('Medical visit logged successfully. Dispensed medicines deducted from pharmacy.');
      setIsFormOpen(false);
      fetchVisits(1);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to record medical visit.');
    } finally {
      setActionLoading(false);
    }
  };

  const columns = [
    {
      header: 'Visit #',
      accessor: 'visitNumber',
      cellClass: 'font-mono font-semibold text-brand-600 dark:text-brand-400',
    },
    {
      header: 'Employee',
      render: (row) => (
        <div>
          <div className="font-semibold text-slate-900 dark:text-white">{row.employeeName}</div>
          <div className="text-[11px] text-slate-400">{row.employeeCode}</div>
        </div>
      ),
    },
    {
      header: 'Date & Time',
      render: (row) => new Date(row.visitDate).toLocaleDateString(),
    },
    {
      header: 'Visit Type',
      render: (row) => (
        <span className="capitalize text-xs font-medium text-slate-700 dark:text-slate-300">
          {row.visitType?.replace('_', ' ')}
        </span>
      ),
    },
    {
      header: 'Symptoms / Complaint',
      render: (row) => <span className="line-clamp-1 max-w-xs">{row.symptoms}</span>,
    },
    {
      header: 'Injury',
      render: (row) =>
        row.occupationalInjuryReported ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-full border border-rose-200 dark:border-rose-800">
            <AlertTriangle className="w-3 h-3" />
            Injury
          </span>
        ) : (
          <span className="text-slate-400 text-xs">No</span>
        ),
    },
    {
      header: 'Follow-Up',
      render: (row) => (
        <span className="capitalize text-[11px] font-medium text-slate-600 dark:text-slate-400">
          {row.followUpStatus?.replace('_', ' ')}
        </span>
      ),
    },
    {
      header: 'Actions',
      render: (row) => (
        <button
          onClick={() => setSelectedVisit(row)}
          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-brand-600 transition-colors"
          title="View Visit Details"
        >
          <Eye className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Stethoscope className="w-5 h-5 text-indigo-600" />
            <span>Occupational Medical Visits</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Log consultations, first aid treatments, workplace injuries, and follow-up schedules.
          </p>
        </div>

        {isClinical && (
          <button
            onClick={handleOpenCreateModal}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white shadow-sm transition-colors flex items-center gap-1.5 self-start"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Record Medical Visit</span>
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
            placeholder="Search visit #, employee name or code..."
            className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                fetchVisits(1, '');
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
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
          >
            <option value="all">All Visit Types</option>
            <option value="routine">Routine</option>
            <option value="first_aid">First Aid</option>
            <option value="work_injury">Work Injury</option>
            <option value="chronic_followup">Chronic Follow-Up</option>
            <option value="consultation">Consultation</option>
            <option value="emergency">Emergency</option>
          </select>

          <select
            value={followUpFilter}
            onChange={(e) => setFollowUpFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
          >
            <option value="all">All Follow-Up Statuses</option>
            <option value="pending">Pending Follow-Up</option>
            <option value="completed">Completed</option>
            <option value="missed">Missed</option>
            <option value="not_required">Not Required</option>
          </select>
        </div>
      </div>

      {/* Visits Table */}
      <DataTable
        columns={columns}
        data={visits}
        loading={loading}
        pagination={pagination}
        onPageChange={(p) => {
          setPage(p);
          fetchVisits(p);
        }}
        onRowClick={(row) => setSelectedVisit(row)}
      />

      {/* Visit Detail Modal */}
      {selectedVisit && (
        <Modal
          isOpen={!!selectedVisit}
          onClose={() => setSelectedVisit(null)}
          title={`Medical Visit — ${selectedVisit.visitNumber}`}
          subtitle={`${selectedVisit.employeeName} (${selectedVisit.employeeCode}) • Attending: ${selectedVisit.clinicianName}`}
          maxWidth="max-w-2xl"
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
              <div>
                <span className="text-slate-400 block text-[11px]">Visit Date</span>
                <span className="font-semibold">{new Date(selectedVisit.visitDate).toLocaleString()}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Visit Type</span>
                <span className="font-semibold capitalize">{selectedVisit.visitType?.replace('_', ' ')}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Follow-Up Status</span>
                <span className="font-semibold capitalize">{selectedVisit.followUpStatus?.replace('_', ' ')}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Reported Symptoms:</span>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">{selectedVisit.symptoms}</p>
            </div>

            {selectedVisit.diagnosis ? (
              <div className="space-y-3">
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Clinical Diagnosis:</span>
                  <p className="text-slate-600 dark:text-slate-400 leading-relaxed">{selectedVisit.diagnosis}</p>
                </div>
                {selectedVisit.treatmentGiven && (
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Treatment Rendered:</span>
                    <p className="text-slate-600 dark:text-slate-400 leading-relaxed">{selectedVisit.treatmentGiven}</p>
                  </div>
                )}
              </div>
            ) : selectedVisit._clinicalNotesRedacted ? (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-[11px]">
                Clinical diagnoses are redacted for administrative roles under data privacy regulations.
              </div>
            ) : null}

            {selectedVisit.occupationalInjuryReported && selectedVisit.injuryDetails && (
              <div className="p-3 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50/40 dark:bg-rose-950/20">
                <span className="font-bold text-rose-800 dark:text-rose-300 block mb-1 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Occupational Injury Record
                </span>
                <div className="grid grid-cols-2 gap-2 text-[11px] text-rose-900 dark:text-rose-200">
                  <div>Body Location: <span className="font-semibold">{selectedVisit.injuryDetails.locationOnBody}</span></div>
                  <div>Severity: <span className="font-semibold capitalize">{selectedVisit.injuryDetails.severity}</span></div>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* New Medical Visit Modal */}
      {isFormOpen && (
        <Modal
          isOpen={isFormOpen}
          onClose={() => setIsFormOpen(false)}
          title="Record Occupational Medical Visit"
          subtitle="Document symptoms, provide first aid / consultation, and dispense pharmacy supplies"
          maxWidth="max-w-3xl"
        >
          <form onSubmit={handleCreateVisit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Employee</label>
                <select
                  value={formData.employeeId}
                  onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  required
                >
                  {employees.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.firstName} {emp.lastName} ({emp.employeeId})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Visit Type</label>
                <select
                  value={formData.visitType}
                  onChange={(e) => setFormData({ ...formData, visitType: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="routine">Routine</option>
                  <option value="first_aid">First Aid</option>
                  <option value="work_injury">Work Injury</option>
                  <option value="chronic_followup">Chronic Follow-Up</option>
                  <option value="consultation">Consultation</option>
                  <option value="emergency">Emergency</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Visit Date</label>
                <input
                  type="date"
                  value={formData.visitDate}
                  onChange={(e) => setFormData({ ...formData, visitDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Reported Symptoms / Chief Complaint</label>
              <textarea
                rows={2}
                value={formData.symptoms}
                onChange={(e) => setFormData({ ...formData, symptoms: e.target.value })}
                placeholder="Describe presenting symptoms, onset, and employee remarks..."
                className="w-full p-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Diagnosis (Confidential)</label>
                <input
                  type="text"
                  value={formData.diagnosis}
                  onChange={(e) => setFormData({ ...formData, diagnosis: e.target.value })}
                  placeholder="e.g. Superficial abrasion forearm"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Treatment Rendered</label>
                <input
                  type="text"
                  value={formData.treatmentGiven}
                  onChange={(e) => setFormData({ ...formData, treatmentGiven: e.target.value })}
                  placeholder="e.g. Chlorhexidine wash, sterile non-adherent dressing applied"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            {/* Dispense Medicine from Pharmacy (auto-decrements inventory) */}
            <div className="p-3 rounded-xl border border-purple-200 dark:border-purple-800 bg-purple-50/30 dark:bg-purple-950/20">
              <span className="text-xs font-semibold text-purple-900 dark:text-purple-300 flex items-center gap-1.5 mb-2">
                <Pill className="w-3.5 h-3.5" />
                Dispense Medicine from Pharmacy Inventory
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <select
                    value={formData.dispenseMedicineId}
                    onChange={(e) => setFormData({ ...formData, dispenseMedicineId: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option value="">No medication dispensed</option>
                    {medicines.map((m) => (
                      <option key={m._id} value={m._id}>
                        {m.name} ({m.currentStock} {m.unit} in stock)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <input
                    type="number"
                    min="0"
                    placeholder="Quantity"
                    value={formData.dispenseQuantity}
                    onChange={(e) => setFormData({ ...formData, dispenseQuantity: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>
            </div>

            {/* Occupational Injury Check */}
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
              <label className="flex items-center gap-2 cursor-pointer mb-2">
                <input
                  type="checkbox"
                  checked={formData.occupationalInjuryReported}
                  onChange={(e) => setFormData({ ...formData, occupationalInjuryReported: e.target.checked })}
                  className="rounded text-brand-600 focus:ring-brand-500"
                />
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Report as Workplace / Occupational Injury Incident
                </span>
              </label>

              {formData.occupationalInjuryReported && (
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Body Location</label>
                    <input
                      type="text"
                      placeholder="e.g. Right knee, left forearm"
                      value={formData.injuryLocation}
                      onChange={(e) => setFormData({ ...formData, injuryLocation: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Severity</label>
                    <select
                      value={formData.injurySeverity}
                      onChange={(e) => setFormData({ ...formData, injurySeverity: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    >
                      <option value="minor">Minor (First aid on-site)</option>
                      <option value="moderate">Moderate (Restricted duty)</option>
                      <option value="severe">Severe (Hospital transfer)</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white"
              >
                {actionLoading ? 'Recording...' : 'Record Visit'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
