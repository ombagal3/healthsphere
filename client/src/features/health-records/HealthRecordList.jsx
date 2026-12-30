import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { healthRecordService } from '../../services/healthRecordService.js';
import { employeeService } from '../../services/employeeService.js';
import { DataTable } from '../../components/common/DataTable.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import {
  FileHeart,
  Plus,
  Search,
  Eye,
  Activity,
  Calendar,
  CheckCircle2,
  AlertCircle,
  FileText,
  User,
  ShieldAlert,
  X,
} from 'lucide-react';

export const HealthRecordList = () => {
  const user = useSelector((state) => state.auth.user);
  const isClinical = ['super_admin', 'doctor', 'nurse'].includes(user?.role);
  const [searchParams, setSearchParams] = useSearchParams();

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0, limit: 10, page: 1 });
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [typeFilter, setTypeFilter] = useState('all');
  const [fitnessFilter, setFitnessFilter] = useState('all');

  // Modals
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [employeesList, setEmployeesList] = useState([]);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [formData, setFormData] = useState({
    employeeId: '',
    recordType: 'annual_checkup',
    examinationDate: new Date().toISOString().split('T')[0],
    bloodPressure: '120/80',
    pulseRate: 72,
    temperature: 98.6,
    weight: 70,
    height: 175,
    spO2: 99,
    clinicalObservations: '',
    relevantMedicalHistory: '',
    treatmentAndMedications: '',
    followUpRecommendations: '',
    fitnessStatus: 'fit',
    permittedWorkRestrictions: '',
    nextRecommendedCheckupDate: '',
  });

  const fetchRecords = async (currentPage = page, searchQuery = search) => {
    try {
      setLoading(true);
      const res = await healthRecordService.getRecords({
        page: currentPage,
        limit: 10,
        search: searchQuery,
        recordType: typeFilter,
        fitnessStatus: fitnessFilter,
      });
      setRecords(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setErrorMsg('Failed to load health records.');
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
      fetchRecords(1, search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, typeFilter, fitnessFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchRecords(1, search);
    setPage(1);
  };

  const handleOpenCreateModal = async () => {
    try {
      const res = await employeeService.getEmployees({ limit: 100 });
      setEmployeesList(res.data || []);
      if (res.data?.length > 0) {
        setFormData((prev) => ({ ...prev, employeeId: res.data[0]._id }));
      }
      setIsFormOpen(true);
    } catch (err) {
      setErrorMsg('Could not fetch employees list for record assignment.');
    }
  };

  const handleCreateRecord = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setErrorMsg('');

    try {
      const payload = {
        employeeId: formData.employeeId,
        recordType: formData.recordType,
        examinationDate: formData.examinationDate,
        vitals: {
          bloodPressure: formData.bloodPressure,
          pulseRate: Number(formData.pulseRate),
          temperature: Number(formData.temperature),
          weight: Number(formData.weight),
          height: Number(formData.height),
          spO2: Number(formData.spO2),
        },
        clinicalObservations: formData.clinicalObservations,
        relevantMedicalHistory: formData.relevantMedicalHistory,
        treatmentAndMedications: formData.treatmentAndMedications,
        followUpRecommendations: formData.followUpRecommendations,
        fitnessStatus: formData.fitnessStatus,
        permittedWorkRestrictions: formData.permittedWorkRestrictions,
        nextRecommendedCheckupDate: formData.nextRecommendedCheckupDate || undefined,
      };

      await healthRecordService.createRecord(payload);
      setSuccessMsg('Health record created successfully.');
      setIsFormOpen(false);
      fetchRecords(1);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to create record.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleViewDetails = async (rec) => {
    try {
      const data = await healthRecordService.getRecordById(rec._id);
      setSelectedRecord(data.data);
    } catch (err) {
      console.error(err);
    }
  };

  const columns = [
    {
      header: 'Record #',
      accessor: 'recordNumber',
      cellClass: 'font-mono font-semibold text-brand-600 dark:text-brand-400',
    },
    {
      header: 'Employee',
      render: (row) => (
        <div>
          <div className="font-semibold text-slate-900 dark:text-white">
            {row.employeeId?.firstName} {row.employeeId?.lastName}
          </div>
          <div className="text-[11px] text-slate-400">{row.employeeCode} • {row.employeeId?.department}</div>
        </div>
      ),
    },
    {
      header: 'Exam Date',
      render: (row) => new Date(row.examinationDate).toLocaleDateString(),
    },
    {
      header: 'Record Type',
      render: (row) => (
        <span className="capitalize text-xs font-medium text-slate-600 dark:text-slate-300">
          {row.recordType?.replace('_', ' ')}
        </span>
      ),
    },
    {
      header: 'Clinician',
      accessor: 'clinicianName',
    },
    {
      header: 'Work Fitness Outcome',
      render: (row) => <StatusBadge status={row.fitnessStatus} size="sm" />,
    },
    {
      header: 'Actions',
      render: (row) => (
        <button
          onClick={() => handleViewDetails(row)}
          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-brand-600 transition-colors"
          title="View Medical Observations & History"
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
            <FileHeart className="w-5 h-5 text-teal-600" />
            <span>Employee Health Records</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Confidential medical examination histories, surveillance assessments, and work fitness outcomes.
          </p>
        </div>

        {isClinical && (
          <button
            onClick={handleOpenCreateModal}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white shadow-sm transition-colors flex items-center gap-1.5 self-start"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Health Record</span>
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
            placeholder="Search record #, employee code, doctor..."
            className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                fetchRecords(1, '');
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
            <option value="all">All Record Types</option>
            <option value="annual_checkup">Annual Checkup</option>
            <option value="pre_employment">Pre-Employment</option>
            <option value="periodic">Periodic Surveillance</option>
            <option value="audiometry">Audiometry</option>
            <option value="spirometry">Spirometry</option>
            <option value="ergonomic">Ergonomic</option>
          </select>

          <select
            value={fitnessFilter}
            onChange={(e) => setFitnessFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
          >
            <option value="all">All Fitness Outcomes</option>
            <option value="fit">Fit for Duty</option>
            <option value="fit_with_restrictions">Fit w/ Restrictions</option>
            <option value="temporarily_unfit">Temporarily Unfit</option>
          </select>
        </div>
      </div>

      {/* Records Table */}
      <DataTable
        columns={columns}
        data={records}
        loading={loading}
        pagination={pagination}
        onPageChange={(p) => {
          setPage(p);
          fetchRecords(p);
        }}
        onRowClick={(row) => handleViewDetails(row)}
      />

      {/* Record View Modal */}
      {selectedRecord && (
        <Modal
          isOpen={!!selectedRecord}
          onClose={() => setSelectedRecord(null)}
          title={`Clinical Health Record — ${selectedRecord.recordNumber}`}
          subtitle={`Employee: ${selectedRecord.employeeId?.firstName} ${selectedRecord.employeeId?.lastName} (${selectedRecord.employeeCode})`}
          maxWidth="max-w-3xl"
        >
          <div className="space-y-4">
            {/* Vitals Cards */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-brand-600" />
                <span>Recorded Physiological Vitals</span>
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 block text-[11px]">Blood Pressure</span>
                  <span className="font-semibold">{selectedRecord.vitals?.bloodPressure || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Pulse Rate</span>
                  <span className="font-semibold">{selectedRecord.vitals?.pulseRate ? `${selectedRecord.vitals.pulseRate} bpm` : '—'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Weight / Height</span>
                  <span className="font-semibold">{selectedRecord.vitals?.weight} kg / {selectedRecord.vitals?.height} cm</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">SpO2 Blood Oxygen</span>
                  <span className="font-semibold">{selectedRecord.vitals?.spO2 ? `${selectedRecord.vitals.spO2}%` : '—'}</span>
                </div>
              </div>
            </div>

            {/* Confidential Notes (Doctors & Nurses) */}
            {selectedRecord.clinicalObservations ? (
              <div className="space-y-3">
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block mb-1">
                    Clinical Observations & Findings:
                  </span>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {selectedRecord.clinicalObservations}
                  </p>
                </div>

                {selectedRecord.treatmentAndMedications && (
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block mb-1">
                      Treatment & Follow-up Recommendations:
                    </span>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {selectedRecord.treatmentAndMedications}
                    </p>
                  </div>
                )}
              </div>
            ) : selectedRecord._clinicalNotesRedacted ? (
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold block mb-0.5">Clinical Privacy Protection</span>
                  <span>
                    Detailed clinical diagnoses and observation notes are accessible exclusively by authorized occupational health doctors and nursing personnel.
                  </span>
                </div>
              </div>
            ) : null}

            {/* Fitness Status & Restrictions */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Duty Fitness Decision</span>
                <StatusBadge status={selectedRecord.fitnessStatus} size="sm" />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                <span className="font-semibold text-slate-700 dark:text-slate-200">Restrictions: </span>
                {selectedRecord.permittedWorkRestrictions || 'None. Authorized for full duty.'}
              </p>
              {selectedRecord.nextRecommendedCheckupDate && (
                <p className="text-[11px] text-slate-400 mt-2">
                  Next Recommended Checkup: {new Date(selectedRecord.nextRecommendedCheckupDate).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* New Health Record Modal */}
      {isFormOpen && (
        <Modal
          isOpen={isFormOpen}
          onClose={() => setIsFormOpen(false)}
          title="Create Employee Clinical Health Record"
          subtitle="Record comprehensive vitals, clinical observations, and work-fitness assessment"
          maxWidth="max-w-3xl"
        >
          <form onSubmit={handleCreateRecord} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Employee</label>
                <select
                  value={formData.employeeId}
                  onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  required
                >
                  {employeesList.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.firstName} {emp.lastName} ({emp.employeeId})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Record Type</label>
                <select
                  value={formData.recordType}
                  onChange={(e) => setFormData({ ...formData, recordType: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="annual_checkup">Annual Checkup</option>
                  <option value="pre_employment">Pre-Employment</option>
                  <option value="periodic">Periodic Surveillance</option>
                  <option value="audiometry">Audiometry Screening</option>
                  <option value="spirometry">Spirometry Lung Function</option>
                  <option value="ergonomic">Ergonomic Evaluation</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Examination Date</label>
                <input
                  type="date"
                  value={formData.examinationDate}
                  onChange={(e) => setFormData({ ...formData, examinationDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  required
                />
              </div>
            </div>

            {/* Vitals Grid */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-2">Physiological Vitals</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">BP (mmHg)</label>
                  <input
                    type="text"
                    value={formData.bloodPressure}
                    onChange={(e) => setFormData({ ...formData, bloodPressure: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    placeholder="120/80"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Pulse (bpm)</label>
                  <input
                    type="number"
                    value={formData.pulseRate}
                    onChange={(e) => setFormData({ ...formData, pulseRate: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Weight (kg)</label>
                  <input
                    type="number"
                    value={formData.weight}
                    onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Height (cm)</label>
                  <input
                    type="number"
                    value={formData.height}
                    onChange={(e) => setFormData({ ...formData, height: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Clinical Observations & Findings (Confidential)</label>
              <textarea
                rows={3}
                value={formData.clinicalObservations}
                onChange={(e) => setFormData({ ...formData, clinicalObservations: e.target.value })}
                placeholder="Detailed medical notes and physical examination findings..."
                className="w-full p-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Work Fitness Decision</label>
                <select
                  value={formData.fitnessStatus}
                  onChange={(e) => setFormData({ ...formData, fitnessStatus: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="fit">Fit for Duty</option>
                  <option value="fit_with_restrictions">Fit with Restrictions</option>
                  <option value="temporarily_unfit">Temporarily Unfit</option>
                  <option value="permanently_unfit">Permanently Unfit</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Next Recommended Checkup</label>
                <input
                  type="date"
                  value={formData.nextRecommendedCheckupDate}
                  onChange={(e) => setFormData({ ...formData, nextRecommendedCheckupDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Permitted Work Restrictions (if any)</label>
              <input
                type="text"
                value={formData.permittedWorkRestrictions}
                onChange={(e) => setFormData({ ...formData, permittedWorkRestrictions: e.target.value })}
                placeholder="e.g. Limit manual lifting to 15kg for 2 weeks; wear vibration-damping gloves"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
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
                {actionLoading ? 'Recording...' : 'Create Health Record'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
