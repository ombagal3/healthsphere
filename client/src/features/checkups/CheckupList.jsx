import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { checkupService } from '../../services/checkupService.js';
import { employeeService } from '../../services/employeeService.js';
import { DataTable } from '../../components/common/DataTable.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import {
  CalendarCheck,
  Plus,
  Search,
  CheckCircle,
  Clock,
  Building,
  User,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Award,
  X,
} from 'lucide-react';

export const CheckupList = () => {
  const user = useSelector((state) => state.auth.user);
  const canManage = ['super_admin', 'doctor', 'nurse'].includes(user?.role);
  const canAssessFitness = ['super_admin', 'doctor'].includes(user?.role);
  const [searchParams, setSearchParams] = useSearchParams();

  const [activeMainTab, setActiveMainTab] = useState('checkups'); // 'checkups' | 'fitness'

  // Checkups state
  const [checkups, setCheckups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0, limit: 10, page: 1 });
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  // Fitness assessments state
  const [fitnessList, setFitnessList] = useState([]);
  const [loadingFitness, setLoadingFitness] = useState(false);

  // Modals state
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [isCompleteOpen, setIsCompleteOpen] = useState(false);
  const [isFitnessOpen, setIsFitnessOpen] = useState(false);
  const [selectedCheckup, setSelectedCheckup] = useState(null);

  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([
    'Industrial Operations',
    'Occupational Health Clinic',
    'Logistics & Warehousing',
    'Research & Laboratory',
    'Human Resources',
    'Facilities & Waste Ops',
  ]);

  const [scheduleData, setScheduleData] = useState({
    employeeId: '',
    department: 'Industrial Operations',
    scheduleForDepartment: false,
    checkupType: 'annual',
    scheduledDate: new Date().toISOString().split('T')[0],
    timeSlot: '09:00 - 10:00 AM',
    healthCenter: 'OHC Main Campus',
    recurringInterval: 'annual',
    notes: '',
  });

  const [completeData, setCompleteData] = useState({
    status: 'completed',
    outcomeSummary: 'Examination completed. Fit for general duty.',
    fitnessStatus: 'fit',
  });

  const [fitnessData, setFitnessData] = useState({
    employeeId: '',
    fitnessOutcome: 'fit',
    workRestrictions: 'None. Certified for full operational duties.',
    reviewDate: '',
    purpose: 'routine_fitness',
    notes: '',
  });

  const [actionLoading, setActionLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchCheckups = async (currentPage = page, searchQuery = search) => {
    try {
      setLoading(true);
      const res = await checkupService.getCheckups({
        page: currentPage,
        limit: 10,
        search: searchQuery,
        status: statusFilter,
        checkupType: typeFilter,
      });
      setCheckups(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setErrorMsg('Failed to load checkups.');
    } finally {
      setLoading(false);
    }
  };

  const fetchFitnessList = async () => {
    try {
      setLoadingFitness(true);
      const res = await checkupService.getFitnessAssessments({});
      setFitnessList(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingFitness(false);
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
    if (activeMainTab === 'checkups') {
      const timer = setTimeout(() => {
        fetchCheckups(1, search);
        setPage(1);
      }, 300);
      return () => clearTimeout(timer);
    } else {
      fetchFitnessList();
    }
  }, [activeMainTab, search, statusFilter, typeFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchCheckups(1, search);
    setPage(1);
  };

  const handleOpenScheduleModal = async () => {
    try {
      const res = await employeeService.getEmployees({ limit: 100 });
      setEmployees(res.data || []);
      if (res.data?.length > 0) {
        setScheduleData((prev) => ({ ...prev, employeeId: res.data[0]._id }));
      }
      setIsScheduleOpen(true);
    } catch (err) {
      setErrorMsg('Failed to load employee list.');
    }
  };

  const handleOpenFitnessModal = async () => {
    try {
      const res = await employeeService.getEmployees({ limit: 100 });
      setEmployees(res.data || []);
      if (res.data?.length > 0) {
        setFitnessData((prev) => ({ ...prev, employeeId: res.data[0]._id }));
      }
      setIsFitnessOpen(true);
    } catch (err) {
      setErrorMsg('Failed to load employee list.');
    }
  };

  const handleScheduleSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setErrorMsg('');

    try {
      await checkupService.scheduleCheckup(scheduleData);
      setSuccessMsg('Checkup schedule saved successfully.');
      setIsScheduleOpen(false);
      fetchCheckups(1);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to schedule checkup.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCompleteSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCheckup) return;
    setActionLoading(true);

    try {
      await checkupService.updateCheckupStatus(selectedCheckup._id, completeData);
      setSuccessMsg(`Checkup ${selectedCheckup.checkupNumber} marked as ${completeData.status}.`);
      setIsCompleteOpen(false);
      setSelectedCheckup(null);
      fetchCheckups(page);
    } catch (err) {
      setErrorMsg('Failed to update checkup status.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleFitnessSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);

    try {
      await checkupService.assessFitness(fitnessData);
      setSuccessMsg('Work fitness decision recorded successfully.');
      setIsFitnessOpen(false);
      fetchFitnessList();
    } catch (err) {
      setErrorMsg('Failed to record fitness assessment.');
    } finally {
      setActionLoading(false);
    }
  };

  const checkupColumns = [
    {
      header: 'Checkup #',
      accessor: 'checkupNumber',
      cellClass: 'font-mono font-semibold text-brand-600 dark:text-brand-400',
    },
    {
      header: 'Employee',
      render: (row) => (
        <div>
          <div className="font-semibold text-slate-900 dark:text-white">{row.employeeName}</div>
          <div className="text-[11px] text-slate-400">{row.employeeCode} • {row.department}</div>
        </div>
      ),
    },
    {
      header: 'Scheduled Date',
      render: (row) => (
        <div>
          <div className="font-medium text-slate-800 dark:text-slate-200">
            {new Date(row.scheduledDate).toLocaleDateString()}
          </div>
          <div className="text-[11px] text-slate-400">{row.timeSlot}</div>
        </div>
      ),
    },
    {
      header: 'Checkup Type',
      render: (row) => (
        <span className="capitalize text-xs font-medium text-slate-700 dark:text-slate-300">
          {row.checkupType?.replace('_', ' ')}
        </span>
      ),
    },
    { header: 'Health Center', accessor: 'healthCenter' },
    {
      header: 'Compliance Summary',
      render: (row) => <span className="line-clamp-1 max-w-xs text-xs">{row.outcomeSummary}</span>,
    },
    {
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} size="sm" />,
    },
    {
      header: 'Action',
      render: (row) => (
        canManage ? (
          <button
            onClick={() => {
              setSelectedCheckup(row);
              setCompleteData({
                status: row.status === 'completed' ? 'completed' : 'completed',
                outcomeSummary: row.outcomeSummary || 'Examination completed. Fit for duty.',
                fitnessStatus: row.fitnessStatus || 'fit',
              });
              setIsCompleteOpen(true);
            }}
            className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-brand-600 dark:text-brand-400"
          >
            Update Outcome
          </button>
        ) : null
      ),
    },
  ];

  const fitnessColumns = [
    {
      header: 'Assessment #',
      accessor: 'assessmentNumber',
      cellClass: 'font-mono font-semibold text-brand-600 dark:text-brand-400',
    },
    {
      header: 'Employee',
      render: (row) => (
        <div>
          <div className="font-semibold text-slate-900 dark:text-white">{row.employeeName}</div>
          <div className="text-[11px] text-slate-400">{row.employeeCode} • {row.department}</div>
        </div>
      ),
    },
    {
      header: 'Assessment Date',
      render: (row) => new Date(row.assessmentDate).toLocaleDateString(),
    },
    {
      header: 'Outcome',
      render: (row) => <StatusBadge status={row.fitnessOutcome} size="sm" />,
    },
    {
      header: 'Permitted Work Restrictions',
      render: (row) => <span className="text-xs text-slate-700 dark:text-slate-300">{row.workRestrictions || 'None'}</span>,
    },
    {
      header: 'Review Date',
      render: (row) => (row.reviewDate ? new Date(row.reviewDate).toLocaleDateString() : '—'),
    },
    {
      header: 'Clinician',
      accessor: 'approvingClinicianName',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-brand-600" />
            <span>Health Checkups & Occupational Fitness</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Manage annual, periodic and hazardous exposure medical surveillance checkups and duty-fitness decisions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canManage && (
            <button
              onClick={handleOpenScheduleModal}
              className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white shadow-sm transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Schedule Checkup</span>
            </button>
          )}

          {canAssessFitness && (
            <button
              onClick={handleOpenFitnessModal}
              className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-teal-600 hover:bg-teal-700 text-white shadow-sm transition-colors flex items-center gap-1.5"
            >
              <Award className="w-3.5 h-3.5" />
              <span>Record Fitness</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 text-xs">
        <button
          onClick={() => setActiveMainTab('checkups')}
          className={`flex items-center gap-1.5 px-4 py-2.5 border-b-2 font-medium transition-colors ${
            activeMainTab === 'checkups'
              ? 'border-brand-600 text-brand-600 dark:text-brand-400 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <CalendarCheck className="w-3.5 h-3.5" />
          <span>Scheduled Checkups Registry</span>
        </button>

        <button
          onClick={() => setActiveMainTab('fitness')}
          className={`flex items-center gap-1.5 px-4 py-2.5 border-b-2 font-medium transition-colors ${
            activeMainTab === 'fitness'
              ? 'border-brand-600 text-brand-600 dark:text-brand-400 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          <span>Work Fitness Decisions & Restrictions</span>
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

      {activeMainTab === 'checkups' ? (
        <>
          {/* Filters Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
            <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search checkup #, employee..."
                className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    fetchCheckups(1, '');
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
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <option value="all">All Statuses</option>
                <option value="scheduled">Scheduled</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
                <option value="missed">Missed</option>
              </select>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <option value="all">All Checkup Types</option>
                <option value="annual">Annual Health Check</option>
                <option value="pre_employment">Pre-Employment</option>
                <option value="hazardous_exposure">Hazardous Exposure</option>
                <option value="executive">Executive</option>
                <option value="periodic">Periodic</option>
              </select>
            </div>
          </div>

          <DataTable
            columns={checkupColumns}
            data={checkups}
            loading={loading}
            pagination={pagination}
            onPageChange={(p) => {
              setPage(p);
              fetchCheckups(p);
            }}
          />
        </>
      ) : (
        <DataTable
          columns={fitnessColumns}
          data={fitnessList}
          loading={loadingFitness}
          emptyMessage="No work fitness assessments recorded."
        />
      )}

      {/* Schedule Checkup Modal */}
      {isScheduleOpen && (
        <Modal
          isOpen={isScheduleOpen}
          onClose={() => setIsScheduleOpen(false)}
          title="Schedule Occupational Health Checkup"
          subtitle="Configure recurring interval, select individual employee or schedule department-wide batch"
          maxWidth="max-w-2xl"
        >
          <form onSubmit={handleScheduleSubmit} className="space-y-4">
            <div className="p-3 bg-brand-50/50 dark:bg-brand-950/20 rounded-xl border border-brand-200/60 dark:border-brand-800/60">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={scheduleData.scheduleForDepartment}
                  onChange={(e) => setScheduleData({ ...scheduleData, scheduleForDepartment: e.target.checked })}
                  className="rounded text-brand-600"
                />
                <span className="text-xs font-semibold text-brand-900 dark:text-brand-300">
                  Department Batch Mode: Schedule for all active employees in selected department
                </span>
              </label>
            </div>

            {scheduleData.scheduleForDepartment ? (
              <div>
                <label className="block text-xs font-semibold mb-1">Target Department</label>
                <select
                  value={scheduleData.department}
                  onChange={(e) => setScheduleData({ ...scheduleData, department: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  {departments.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold mb-1">Select Employee</label>
                <select
                  value={scheduleData.employeeId}
                  onChange={(e) => setScheduleData({ ...scheduleData, employeeId: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  required
                >
                  {employees.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.firstName} {emp.lastName} ({emp.employeeId}) • {emp.department}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Checkup Type</label>
                <select
                  value={scheduleData.checkupType}
                  onChange={(e) => setScheduleData({ ...scheduleData, checkupType: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="annual">Annual Health Check</option>
                  <option value="pre_employment">Pre-Employment Screening</option>
                  <option value="hazardous_exposure">Hazardous Exposure Surveillance</option>
                  <option value="executive">Executive Health Evaluation</option>
                  <option value="periodic">Periodic Review</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Scheduled Date</label>
                <input
                  type="date"
                  value={scheduleData.scheduledDate}
                  onChange={(e) => setScheduleData({ ...scheduleData, scheduledDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Time Slot</label>
                <input
                  type="text"
                  value={scheduleData.timeSlot}
                  onChange={(e) => setScheduleData({ ...scheduleData, timeSlot: e.target.value })}
                  placeholder="e.g. 09:00 - 10:00 AM"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Assigned Health Center</label>
                <select
                  value={scheduleData.healthCenter}
                  onChange={(e) => setScheduleData({ ...scheduleData, healthCenter: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="OHC Main Campus">OHC Main Campus</option>
                  <option value="OHC Logistics Hub">OHC Logistics Hub</option>
                  <option value="OHC Manufacturing Unit 1">OHC Manufacturing Unit 1</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <button
                type="button"
                onClick={() => setIsScheduleOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white"
              >
                {actionLoading ? 'Scheduling...' : 'Save Schedule'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Complete Checkup Modal */}
      {isCompleteOpen && selectedCheckup && (
        <Modal
          isOpen={isCompleteOpen}
          onClose={() => setIsCompleteOpen(false)}
          title={`Update Outcome — ${selectedCheckup.checkupNumber}`}
          subtitle={`Employee: ${selectedCheckup.employeeName}`}
          maxWidth="max-w-md"
        >
          <form onSubmit={handleCompleteSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Appointment Status</label>
              <select
                value={completeData.status}
                onChange={(e) => setCompleteData({ ...completeData, status: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                <option value="completed">Completed</option>
                <option value="confirmed">Confirmed</option>
                <option value="scheduled">Scheduled</option>
                <option value="missed">Missed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Work Fitness Status</label>
              <select
                value={completeData.fitnessStatus}
                onChange={(e) => setCompleteData({ ...completeData, fitnessStatus: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                <option value="fit">Fit for Duty</option>
                <option value="fit_with_restrictions">Fit w/ Restrictions</option>
                <option value="temporarily_unfit">Temporarily Unfit</option>
                <option value="permanently_unfit">Permanently Unfit</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Compliance Outcome Summary (Visible to HR)</label>
              <textarea
                rows={3}
                value={completeData.outcomeSummary}
                onChange={(e) => setCompleteData({ ...completeData, outcomeSummary: e.target.value })}
                className="w-full p-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                required
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCompleteOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white"
              >
                {actionLoading ? 'Saving...' : 'Save Outcome'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Record Fitness Decision Modal */}
      {isFitnessOpen && (
        <Modal
          isOpen={isFitnessOpen}
          onClose={() => setIsFitnessOpen(false)}
          title="Formal Work Fitness Assessment"
          subtitle="Authorized physician certification of employee occupational duty capability"
          maxWidth="max-w-2xl"
        >
          <form onSubmit={handleFitnessSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Employee</label>
              <select
                value={fitnessData.employeeId}
                onChange={(e) => setFitnessData({ ...fitnessData, employeeId: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                required
              >
                {employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.firstName} {emp.lastName} ({emp.employeeId}) • {emp.department}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Fitness Outcome</label>
                <select
                  value={fitnessData.fitnessOutcome}
                  onChange={(e) => setFitnessData({ ...fitnessData, fitnessOutcome: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="fit">Fit for Duty</option>
                  <option value="fit_with_restrictions">Fit with Work Restrictions</option>
                  <option value="temporarily_unfit">Temporarily Unfit</option>
                  <option value="permanently_unfit">Permanently Unfit</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Review Date</label>
                <input
                  type="date"
                  value={fitnessData.reviewDate}
                  onChange={(e) => setFitnessData({ ...fitnessData, reviewDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Permitted Work Restrictions</label>
              <textarea
                rows={2}
                value={fitnessData.workRestrictions}
                onChange={(e) => setFitnessData({ ...fitnessData, workRestrictions: e.target.value })}
                placeholder="Detail ergonomic or physical lifting/shift restrictions..."
                className="w-full p-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                required
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsFitnessOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-teal-600 hover:bg-teal-700 text-white"
              >
                {actionLoading ? 'Recording...' : 'Certify Fitness Decision'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
