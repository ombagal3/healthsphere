import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { employeeService } from '../../services/employeeService.js';
import { DataTable } from '../../components/common/DataTable.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { ConfirmationDialog } from '../../components/common/ConfirmationDialog.jsx';
import {
  Users,
  Search,
  Plus,
  Download,
  Upload,
  Eye,
  Edit2,
  Trash2,
  User,
  HeartPulse,
  Stethoscope,
  CalendarCheck,
  FolderLock,
  Cog,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react';

export const EmployeeList = () => {
  const user = useSelector((state) => state.auth.user);
  const canManage = ['super_admin', 'hr'].includes(user?.role);
  const [searchParams, setSearchParams] = useSearchParams();

  // Table state
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0, limit: 10, page: 1 });
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modals state
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formData, setFormData] = useState({
    employeeId: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    department: 'Industrial Operations',
    designation: '',
    workLocation: 'Headquarters',
    workType: 'office',
    joiningDate: new Date().toISOString().split('T')[0],
    bloodGroup: 'O+',
    emergencyContactName: '',
    emergencyContactRelation: '',
    emergencyContactPhone: '',
  });

  const [isImportOpen, setIsImportOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [importStatus, setImportStatus] = useState(null);

  const [archiveTarget, setArchiveTarget] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const fetchEmployees = async (currentPage = page, searchQuery = search) => {
    try {
      setLoading(true);
      const res = await employeeService.getEmployees({
        page: currentPage,
        limit: 10,
        search: searchQuery,
        department: departmentFilter,
        employmentStatus: statusFilter,
      });
      setEmployees(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setErrorMsg('Failed to load employee directory.');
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
      fetchEmployees(1, search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, departmentFilter, statusFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchEmployees(1, search);
    setPage(1);
  };

  // Open profile modal
  const handleViewEmployee = async (emp) => {
    setSelectedEmployee(emp);
    setActiveTab('overview');
    setLoadingDetails(true);
    try {
      const data = await employeeService.getEmployeeById(emp._id);
      setDetailData(data);
    } catch (err) {
      console.error('Error fetching employee details:', err);
    } finally {
      setLoadingDetails(false);
    }
  };

  // Create / Update Submit
  const handleSaveEmployee = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setErrorMsg('');

    try {
      const payload = {
        employeeId: formData.employeeId,
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        department: formData.department,
        designation: formData.designation,
        workLocation: formData.workLocation,
        workType: formData.workType,
        joiningDate: formData.joiningDate,
        bloodGroup: formData.bloodGroup,
        emergencyContact: {
          name: formData.emergencyContactName,
          relationship: formData.emergencyContactRelation,
          phone: formData.emergencyContactPhone,
        },
      };

      if (formData._id) {
        await employeeService.updateEmployee(formData._id, payload);
        setSuccessMsg('Employee profile updated successfully.');
      } else {
        await employeeService.createEmployee(payload);
        setSuccessMsg('New employee created successfully.');
      }

      setIsFormOpen(false);
      fetchEmployees(page);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to save employee.');
    } finally {
      setActionLoading(false);
    }
  };

  // Archive Confirm
  const handleArchiveConfirm = async () => {
    if (!archiveTarget) return;
    setActionLoading(true);
    try {
      await employeeService.archiveEmployee(archiveTarget._id);
      setSuccessMsg('Employee successfully archived.');
      setArchiveTarget(null);
      fetchEmployees(page);
    } catch (err) {
      setErrorMsg('Failed to archive employee.');
    } finally {
      setActionLoading(false);
    }
  };

  // CSV Import
  const handleImportSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setImportStatus(null);
    try {
      const res = await employeeService.importCSV(csvText);
      setImportStatus(res);
      fetchEmployees(1);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'CSV Import failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const columns = [
    {
      header: 'Employee ID',
      accessor: 'employeeId',
      cellClass: 'font-mono font-semibold text-brand-600 dark:text-brand-400',
    },
    {
      header: 'Name',
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center shrink-0 border border-slate-200 dark:border-slate-700">
            {row.firstName?.charAt(0)}{row.lastName?.charAt(0)}
          </div>
          <div>
            <div className="font-semibold text-slate-900 dark:text-white">{row.firstName} {row.lastName}</div>
            <div className="text-[11px] text-slate-400">{row.email}</div>
          </div>
        </div>
      ),
    },
    { header: 'Department', accessor: 'department' },
    { header: 'Designation', accessor: 'designation' },
    { header: 'Location', accessor: 'workLocation' },
    {
      header: 'Work Type',
      render: (row) => <span className="capitalize text-xs text-slate-500">{row.workType}</span>,
    },
    {
      header: 'Status',
      render: (row) => <StatusBadge status={row.employmentStatus} size="sm" />,
    },
    {
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => handleViewEmployee(row)}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-brand-600 transition-colors"
            title="View Profile Details & Records"
          >
            <Eye className="w-4 h-4" />
          </button>
          {canManage && (
            <>
              <button
                onClick={() => {
                  setFormData({
                    _id: row._id,
                    employeeId: row.employeeId,
                    firstName: row.firstName,
                    lastName: row.lastName,
                    email: row.email,
                    phone: row.phone,
                    department: row.department,
                    designation: row.designation,
                    workLocation: row.workLocation,
                    workType: row.workType,
                    joiningDate: row.joiningDate ? row.joiningDate.split('T')[0] : '',
                    bloodGroup: row.bloodGroup || 'O+',
                    emergencyContactName: row.emergencyContact?.name || '',
                    emergencyContactRelation: row.emergencyContact?.relationship || '',
                    emergencyContactPhone: row.emergencyContact?.phone || '',
                  });
                  setIsFormOpen(true);
                }}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 transition-colors"
                title="Edit Employee"
              >
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setArchiveTarget(row)}
                className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-400 hover:text-rose-600 transition-colors"
                title="Archive Employee"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Top action header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-brand-600" />
            <span>Employee Directory</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Manage employee occupational health profiles, contacts, and linked medical histories.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => employeeService.exportCSV()}
            className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 shadow-sm transition-colors flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          {canManage && (
            <>
              <button
                onClick={() => {
                  setCsvText('employeeId,firstName,lastName,email,phone,department,designation,workLocation,workType,joiningDate,employmentStatus\nEMP-2001,John,Doe,john.doe@company.local,555-0101,Industrial Operations,Operator,Headquarters,office,2026-01-01,active');
                  setIsImportOpen(true);
                }}
                className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 shadow-sm transition-colors flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import CSV</span>
              </button>

              <button
                onClick={() => {
                  setFormData({
                    employeeId: `EMP-${Math.floor(1000 + Math.random() * 9000)}`,
                    firstName: '',
                    lastName: '',
                    email: '',
                    phone: '',
                    department: 'Industrial Operations',
                    designation: '',
                    workLocation: 'Headquarters',
                    workType: 'office',
                    joiningDate: new Date().toISOString().split('T')[0],
                    bloodGroup: 'O+',
                    emergencyContactName: '',
                    emergencyContactRelation: '',
                    emergencyContactPhone: '',
                  });
                  setIsFormOpen(true);
                }}
                className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white shadow-sm transition-colors flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Employee</span>
              </button>
            </>
          )}
        </div>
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
        <form onSubmit={handleSearch} className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, ID, email, designation..."
            className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                fetchEmployees(1, '');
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
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
          >
            <option value="all">All Departments</option>
            <option value="Industrial Operations">Industrial Operations</option>
            <option value="Occupational Health Clinic">Occupational Health Clinic</option>
            <option value="Logistics & Warehousing">Logistics & Warehousing</option>
            <option value="Research & Laboratory">Research & Laboratory</option>
            <option value="Human Resources">Human Resources</option>
            <option value="Facilities & Waste Ops">Facilities & Waste Ops</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="on_leave">On Leave</option>
            <option value="terminated">Terminated</option>
          </select>
        </div>
      </div>

      {/* Main Table */}
      <DataTable
        columns={columns}
        data={employees}
        loading={loading}
        pagination={pagination}
        onPageChange={(newPage) => {
          setPage(newPage);
          fetchEmployees(newPage);
        }}
        onRowClick={(row) => handleViewEmployee(row)}
      />

      {/* Employee Profile View Modal with Tabs */}
      {selectedEmployee && (
        <Modal
          isOpen={!!selectedEmployee}
          onClose={() => setSelectedEmployee(null)}
          title={`${selectedEmployee.firstName} ${selectedEmployee.lastName} (${selectedEmployee.employeeId})`}
          subtitle={`${selectedEmployee.designation} • ${selectedEmployee.department}`}
          maxWidth="max-w-4xl"
        >
          {loadingDetails ? (
            <div className="p-8 text-center text-xs text-slate-400">Loading comprehensive employee health dossier...</div>
          ) : (
            <div className="space-y-4">
              {/* Tabs Navigation */}
              <div className="flex border-b border-slate-200 dark:border-slate-800 overflow-x-auto text-xs">
                {[
                  { id: 'overview', label: 'Overview', icon: User },
                  { id: 'health-records', label: 'Health Records', icon: HeartPulse },
                  { id: 'checkups', label: 'Checkups', icon: CalendarCheck },
                  { id: 'visits', label: 'Medical Visits', icon: Stethoscope },
                  { id: 'equipment', label: 'Allocations', icon: Cog },
                  { id: 'documents', label: 'Documents', icon: FolderLock },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center gap-1.5 px-4 py-2.5 border-b-2 font-medium transition-colors shrink-0 ${
                        isActive
                          ? 'border-brand-600 text-brand-600 dark:text-brand-400 font-semibold'
                          : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Tab 1: Overview */}
              {activeTab === 'overview' && (
                <div className="space-y-4 pt-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                      <span className="text-slate-400 block text-[11px]">Work Location</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedEmployee.workLocation}</span>
                    </div>
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                      <span className="text-slate-400 block text-[11px]">Work Type</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 capitalize">{selectedEmployee.workType}</span>
                    </div>
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                      <span className="text-slate-400 block text-[11px]">Joining Date</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {selectedEmployee.joiningDate ? new Date(selectedEmployee.joiningDate).toLocaleDateString() : 'N/A'}
                      </span>
                    </div>
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                      <span className="text-slate-400 block text-[11px]">Work Contact</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedEmployee.phone}</span>
                    </div>
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                      <span className="text-slate-400 block text-[11px]">Assigned OHC Center</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedEmployee.assignedOHealthCenter}</span>
                    </div>
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                      <span className="text-slate-400 block text-[11px]">Blood Group</span>
                      <span className="font-bold text-brand-600 dark:text-brand-400">{selectedEmployee.bloodGroup || 'Unknown'}</span>
                    </div>
                  </div>

                  {/* Emergency Contact */}
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Emergency Contact</h4>
                    {selectedEmployee.emergencyContact?.name ? (
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div><span className="text-slate-400">Name:</span> <span className="font-semibold">{selectedEmployee.emergencyContact.name}</span></div>
                        <div><span className="text-slate-400">Relationship:</span> <span className="font-semibold">{selectedEmployee.emergencyContact.relationship}</span></div>
                        <div><span className="text-slate-400">Phone:</span> <span className="font-semibold font-mono">{selectedEmployee.emergencyContact.phone}</span></div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">No emergency contact on file.</p>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 2: Health Records */}
              {activeTab === 'health-records' && (
                <div className="space-y-3 pt-2">
                  {detailData?.healthRecords?.length > 0 ? (
                    detailData.healthRecords.map((hr) => (
                      <div key={hr._id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">{hr.recordNumber} • {hr.recordType?.replace('_', ' ')}</span>
                          <StatusBadge status={hr.fitnessStatus} size="sm" />
                        </div>
                        <div className="text-slate-500 dark:text-slate-400 mb-2">
                          Exam Date: {new Date(hr.examinationDate).toLocaleDateString()} • Clinician: {hr.clinicianName || 'Attending Physician'}
                        </div>
                        {hr.clinicalObservations && (
                          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 mb-2">
                            <span className="font-semibold block text-[11px] text-slate-400 mb-0.5">Clinical Observations:</span>
                            {hr.clinicalObservations}
                          </div>
                        )}
                        {hr._clinicalNotesRedacted && (
                          <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 text-[11px]">
                            [Confidential clinical observations redacted according to HR data privacy policies]
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400 py-6 text-center">No health records on file.</p>
                  )}
                </div>
              )}

              {/* Tab 3: Checkups */}
              {activeTab === 'checkups' && (
                <div className="space-y-3 pt-2">
                  {detailData?.checkups?.length > 0 ? (
                    detailData.checkups.map((chk) => (
                      <div key={chk._id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-semibold text-slate-800 dark:text-slate-200">{chk.checkupNumber} ({chk.checkupType})</div>
                          <div className="text-[11px] text-slate-400">{new Date(chk.scheduledDate).toLocaleDateString()} • {chk.timeSlot}</div>
                        </div>
                        <StatusBadge status={chk.status} size="sm" />
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400 py-6 text-center">No checkups scheduled or completed.</p>
                  )}
                </div>
              )}

              {/* Tab 4: Visits */}
              {activeTab === 'visits' && (
                <div className="space-y-3 pt-2">
                  {detailData?.visits?.length > 0 ? (
                    detailData.visits.map((v) => (
                      <div key={v._id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">{v.visitNumber} ({v.visitType})</span>
                          <span className="text-slate-400">{new Date(v.visitDate).toLocaleDateString()}</span>
                        </div>
                        <div className="text-slate-600 dark:text-slate-300">{v.symptoms}</div>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400 py-6 text-center">No medical visits recorded.</p>
                  )}
                </div>
              )}

              {/* Tab 5: Allocations */}
              {activeTab === 'equipment' && (
                <div className="space-y-3 pt-2">
                  {detailData?.allocations?.length > 0 ? (
                    detailData.allocations.map((a) => (
                      <div key={a._id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs flex items-center justify-between">
                        <div>
                          <div className="font-semibold text-slate-800 dark:text-slate-200">{a.equipmentId?.name || 'Medical Asset'}</div>
                          <div className="text-slate-400">{a.purpose} • Allocated: {new Date(a.allocatedDate).toLocaleDateString()}</div>
                        </div>
                        <StatusBadge status={a.status} size="sm" />
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400 py-6 text-center">No equipment allocated.</p>
                  )}
                </div>
              )}

              {/* Tab 6: Documents */}
              {activeTab === 'documents' && (
                <div className="space-y-3 pt-2">
                  {detailData?.documents?.length > 0 ? (
                    detailData.documents.map((d) => (
                      <div key={d._id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <FolderLock className="w-4 h-4 text-brand-600" />
                          <div>
                            <div className="font-semibold text-slate-800 dark:text-slate-200">{d.title}</div>
                            <div className="text-slate-400">{d.category} • v{d.currentVersion}</div>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400 py-6 text-center">No employee documents attached.</p>
                  )}
                </div>
              )}
            </div>
          )}
        </Modal>
      )}

      {/* Add / Edit Form Modal */}
      {isFormOpen && (
        <Modal
          isOpen={isFormOpen}
          onClose={() => setIsFormOpen(false)}
          title={formData._id ? 'Edit Employee Profile' : 'Register New Employee'}
          maxWidth="max-w-3xl"
        >
          <form onSubmit={handleSaveEmployee} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Employee ID</label>
                <input
                  type="text"
                  required
                  value={formData.employeeId}
                  onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">First Name</label>
                <input
                  type="text"
                  required
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Last Name</label>
                <input
                  type="text"
                  required
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Work Email</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Phone</label>
                <input
                  type="text"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Department</label>
                <select
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="Industrial Operations">Industrial Operations</option>
                  <option value="Occupational Health Clinic">Occupational Health Clinic</option>
                  <option value="Logistics & Warehousing">Logistics & Warehousing</option>
                  <option value="Research & Laboratory">Research & Laboratory</option>
                  <option value="Human Resources">Human Resources</option>
                  <option value="Facilities & Waste Ops">Facilities & Waste Ops</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Designation</label>
                <input
                  type="text"
                  required
                  value={formData.designation}
                  onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Work Type</label>
                <select
                  value={formData.workType}
                  onChange={(e) => setFormData({ ...formData, workType: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="office">Office</option>
                  <option value="field">Field</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="remote">Remote</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Work Location</label>
                <input
                  type="text"
                  value={formData.workLocation}
                  onChange={(e) => setFormData({ ...formData, workLocation: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Blood Group</label>
                <select
                  value={formData.bloodGroup}
                  onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'].map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <h4 className="text-xs font-semibold text-slate-500 mb-2">Emergency Contact</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="Contact Name"
                  value={formData.emergencyContactName}
                  onChange={(e) => setFormData({ ...formData, emergencyContactName: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
                <input
                  type="text"
                  placeholder="Relationship (e.g. Spouse)"
                  value={formData.emergencyContactRelation}
                  onChange={(e) => setFormData({ ...formData, emergencyContactRelation: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
                <input
                  type="text"
                  placeholder="Emergency Phone"
                  value={formData.emergencyContactPhone}
                  onChange={(e) => setFormData({ ...formData, emergencyContactPhone: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white transition-colors"
              >
                {actionLoading ? 'Saving...' : formData._id ? 'Update Employee' : 'Create Employee'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* CSV Import Modal */}
      {isImportOpen && (
        <Modal
          isOpen={isImportOpen}
          onClose={() => setIsImportOpen(false)}
          title="Import Employees via CSV"
          maxWidth="max-w-2xl"
        >
          <form onSubmit={handleImportSubmit} className="space-y-4">
            <p className="text-xs text-slate-500">
              Paste standard comma-separated lines. The first line must be headers:
              <br />
              <code className="text-brand-600 dark:text-brand-400 font-mono text-[11px]">
                employeeId,firstName,lastName,email,phone,department,designation,workLocation,workType,joiningDate,employmentStatus
              </code>
            </p>

            <textarea
              rows={8}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="w-full p-3 font-mono text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              placeholder="Paste CSV rows here..."
              required
            />

            {importStatus && (
              <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs">
                {importStatus.message}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsImportOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-600"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white"
              >
                {actionLoading ? 'Importing...' : 'Start Import'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Archive Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={!!archiveTarget}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleArchiveConfirm}
        title="Archive Employee Record"
        message={`Are you sure you want to archive ${archiveTarget?.firstName} ${archiveTarget?.lastName} (${archiveTarget?.employeeId})? This will preserve historical records while deactivating directory listings.`}
        confirmText="Archive Employee"
        type="danger"
        loading={actionLoading}
      />
    </div>
  );
};
