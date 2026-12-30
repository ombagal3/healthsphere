import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ShieldAlert,
  Search,
  Filter,
  RefreshCw,
  Eye,
  Calendar,
  User,
  Activity,
  Layers,
  Terminal,
  X,
} from 'lucide-react';
import { auditService } from '../../services/auditService.js';
import DataTable from '../../components/common/DataTable.jsx';
import Modal from '../../components/common/Modal.jsx';
import LoadingSkeleton from '../../components/common/LoadingSkeleton.jsx';

export default function AuditLogList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Filters
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [actionFilter, setActionFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [resourceFilter, setResourceFilter] = useState('all');

  // Modal inspection
  const [selectedLog, setSelectedLog] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchLogs = async (searchQuery = search) => {
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await auditService.getAuditLogs({
        page,
        limit: 15,
        search: searchQuery,
        action: actionFilter,
        userRole: roleFilter,
        resourceType: resourceFilter,
      });
      setLogs(res.data || []);
      setTotalPages(res.pagination?.totalPages || 1);
      setTotal(res.pagination?.total || 0);
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load audit logs.');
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
      fetchLogs(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [page, search, actionFilter, roleFilter, resourceFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchLogs(search);
  };

  const getActionBadge = (action) => {
    if (action?.includes('DELETE') || action?.includes('BLOCKED') || action?.includes('REJECTED') || action?.includes('FAIL')) {
      return 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800';
    }
    if (action?.includes('UPDATE') || action?.includes('TRANSITION') || action?.includes('RESTORE')) {
      return 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800';
    }
    if (action?.includes('CREATE') || action?.includes('SUCCESS') || action?.includes('LOGIN')) {
      return 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800';
    }
    return 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700';
  };

  const columns = [
    {
      header: 'Timestamp',
      cell: (row) => (
        <span className="text-xs text-slate-500 font-mono whitespace-nowrap">
          {new Date(row.createdAt).toLocaleString()}
        </span>
      ),
    },
    {
      header: 'Actor',
      cell: (row) => (
        <div className="flex flex-col">
          <span className="font-semibold text-slate-800 dark:text-slate-100 text-xs">
            {row.userName || 'System'}
          </span>
          <span className="text-[11px] text-slate-400 font-mono">
            {row.userEmail || 'system@internal'}
          </span>
        </div>
      ),
    },
    {
      header: 'Role',
      cell: (row) => (
        <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
          {row.userRole?.replace(/_/g, ' ') || 'system'}
        </span>
      ),
    },
    {
      header: 'Action',
      cell: (row) => (
        <span className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold border ${getActionBadge(row.action)}`}>
          {row.action}
        </span>
      ),
    },
    {
      header: 'Target Resource',
      cell: (row) => (
        <div className="flex flex-col text-xs">
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            {row.resourceType}
          </span>
          {row.resourceId && (
            <span className="text-[10px] text-slate-400 font-mono">
              ID: {row.resourceId.slice(0, 10)}...
            </span>
          )}
        </div>
      ),
    },
    {
      header: 'Client IP',
      accessor: 'ipAddress',
      cell: (row) => (
        <span className="font-mono text-xs text-slate-500">
          {row.ipAddress || '127.0.0.1'}
        </span>
      ),
    },
    {
      header: 'Inspect',
      cell: (row) => (
        <button
          onClick={() => setSelectedLog(row)}
          className="p-1.5 text-primary-600 hover:text-primary-700 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-950/40 rounded-lg transition-colors"
          title="Inspect Audit Metadata"
        >
          <Eye className="w-4 h-4" />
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
            <ShieldAlert className="w-7 h-7 text-primary-600 dark:text-primary-400" />
            Immutable Audit Trail & Security Logs
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Tamper-evident system activity log capturing user authentications, medical record access, stock movements, and waste transitions.
          </p>
        </div>

        <button
          onClick={fetchLogs}
          className="p-2 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-850 self-start sm:self-auto"
          title="Refresh"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300 rounded-lg text-sm">
          {errorMsg}
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-slate-850 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row gap-4 items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search actor, action, resource..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-8 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                fetchLogs('');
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
            <span className="text-xs text-slate-500">Actor Role:</span>
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-xs"
            >
              <option value="all">All Roles</option>
              <option value="super_admin">Super Admin</option>
              <option value="doctor">Doctor</option>
              <option value="nurse">Nurse</option>
              <option value="hr">HR Manager</option>
              <option value="inventory_manager">Inventory Manager</option>
              <option value="employee">Employee</option>
              <option value="waste_staff">Waste Staff</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Resource:</span>
            <select
              value={resourceFilter}
              onChange={(e) => {
                setResourceFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-xs"
            >
              <option value="all">All Resources</option>
              <option value="User">User</option>
              <option value="HealthRecord">HealthRecord</option>
              <option value="MedicalVisit">MedicalVisit</option>
              <option value="HealthCheckup">HealthCheckup</option>
              <option value="Document">Document</option>
              <option value="Medicine">Medicine</option>
              <option value="Equipment">Equipment</option>
              <option value="WasteRecord">WasteRecord</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Table */}
      {loading ? (
        <LoadingSkeleton count={8} />
      ) : (
        <DataTable
          columns={columns}
          data={logs}
          pagination={{
            page,
            totalPages,
            total,
            onPageChange: (newPage) => setPage(newPage),
          }}
          emptyMessage="No audit logs match current filter criteria."
        />
      )}

      {/* Detail Inspection Modal */}
      {selectedLog && (
        <Modal
          isOpen={!!selectedLog}
          onClose={() => setSelectedLog(null)}
          title="Audit Log Event Inspection"
          maxWidth="max-w-2xl"
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 dark:bg-slate-900 rounded-lg">
              <div>
                <span className="text-slate-400 block">Action Code:</span>
                <span className="font-bold text-slate-800 dark:text-slate-100">{selectedLog.action}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Logged Timestamp:</span>
                <span className="font-mono text-slate-700 dark:text-slate-300">
                  {new Date(selectedLog.createdAt).toISOString()}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Initiating Actor:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {selectedLog.userName} ({selectedLog.userEmail})
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">User Role:</span>
                <span className="font-semibold capitalize text-primary-600 dark:text-primary-400">
                  {selectedLog.userRole}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Resource Entity:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {selectedLog.resourceType}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Resource ID:</span>
                <span className="font-mono text-slate-700 dark:text-slate-300">
                  {selectedLog.resourceId || 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Originating IP:</span>
                <span className="font-mono text-slate-700 dark:text-slate-300">
                  {selectedLog.ipAddress || '127.0.0.1'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">User-Agent / Client:</span>
                <span className="truncate text-slate-600 dark:text-slate-400 block">
                  {selectedLog.userAgent || 'Web Browser'}
                </span>
              </div>
            </div>

            <div>
              <span className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Event Payload & Metadata (JSON):
              </span>
              <pre className="p-3 bg-slate-900 text-emerald-400 rounded-lg font-mono text-[11px] overflow-x-auto max-h-60">
                {JSON.stringify(selectedLog.details || {}, null, 2)}
              </pre>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold"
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
