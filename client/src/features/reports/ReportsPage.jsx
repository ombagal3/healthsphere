import React, { useState, useEffect } from 'react';
import {
  FileBarChart,
  Download,
  Printer,
  Calendar,
  Building,
  Filter,
  CheckCircle2,
  Clock,
  Layers,
  Activity,
  Package,
  Trash2,
  TrendingUp,
  RefreshCw,
} from 'lucide-react';
import { reportService } from '../../services/reportService.js';
import LoadingSkeleton from '../../components/common/LoadingSkeleton.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState('compliance'); // compliance, visits, inventory, waste
  const [loading, setLoading] = useState(true);
  const [reportData, setReportData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Filters
  const [department, setDepartment] = useState('all');
  const [visitType, setVisitType] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [wasteCategory, setWasteCategory] = useState('all');

  const fetchReport = async () => {
    try {
      setLoading(true);
      setErrorMsg('');

      if (activeTab === 'compliance') {
        const res = await reportService.getCheckupCompliance({ department });
        setReportData(res.data || []);
      } else if (activeTab === 'visits') {
        const res = await reportService.getMedicalVisitsReport({
          visitType,
          startDate,
          endDate,
        });
        setReportData(res.data || []);
      } else if (activeTab === 'inventory') {
        const res = await reportService.getInventoryReport();
        setReportData(res.data || null);
      } else if (activeTab === 'waste') {
        const res = await reportService.getWasteReport({
          category: wasteCategory,
          startDate,
          endDate,
        });
        setReportData(res.data || null);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load report data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [activeTab, department, visitType, wasteCategory]);

  const handleExportCSV = async (type) => {
    try {
      await reportService.exportCSV(type);
    } catch (err) {
      console.error(err);
      setErrorMsg('CSV Export failed.');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <FileBarChart className="w-7 h-7 text-primary-600 dark:text-primary-400" />
            Executive Reports & Health Analytics
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Generate and export auditable reports for occupational health compliance, clinic operations, and hazardous waste.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchReport}
            className="p-2 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-850"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Printer className="w-4 h-4" />
            Print Report
          </button>
          <button
            onClick={() => {
              const exportMap = {
                compliance: 'employees',
                visits: 'visits',
                inventory: 'medicines',
                waste: 'waste',
              };
              handleExportCSV(exportMap[activeTab] || 'employees');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-4 print:hidden">
        <button
          onClick={() => setActiveTab('compliance')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'compliance'
              ? 'border-primary-600 text-primary-600 dark:text-primary-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          Checkup Compliance
        </button>
        <button
          onClick={() => setActiveTab('visits')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'visits'
              ? 'border-primary-600 text-primary-600 dark:text-primary-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Activity className="w-4 h-4" />
          Medical Visits
        </button>
        <button
          onClick={() => setActiveTab('inventory')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'inventory'
              ? 'border-primary-600 text-primary-600 dark:text-primary-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Package className="w-4 h-4" />
          Pharmacy & Inventory Valuation
        </button>
        <button
          onClick={() => setActiveTab('waste')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'waste'
              ? 'border-primary-600 text-primary-600 dark:text-primary-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Trash2 className="w-4 h-4" />
          Biomedical Waste Audit
        </button>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300 rounded-lg text-sm">
          {errorMsg}
        </div>
      )}

      {/* Printable Report Header */}
      <div className="hidden print:block mb-6 border-b pb-4">
        <h2 className="text-xl font-bold">HealthSphere Occupational Health & Safety Report</h2>
        <p className="text-xs text-gray-500">Generated on: {new Date().toLocaleString()}</p>
        <p className="text-xs text-gray-500">Report Category: {activeTab.toUpperCase()}</p>
      </div>

      {/* TAB 1: CHECKUP COMPLIANCE */}
      {activeTab === 'compliance' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-850 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between print:hidden">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Departmental Filter:
            </span>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm"
            >
              <option value="all">All Departments</option>
              <option value="Manufacturing">Manufacturing</option>
              <option value="Engineering">Engineering</option>
              <option value="Logistics">Logistics</option>
              <option value="Operations">Operations</option>
              <option value="Administration">Administration</option>
            </select>
          </div>

          {loading ? (
            <LoadingSkeleton count={4} />
          ) : (
            <div className="bg-white dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 uppercase">
                  <tr>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Total Active Employees</th>
                    <th className="py-3 px-4">Total Scheduled</th>
                    <th className="py-3 px-4">Completed</th>
                    <th className="py-3 px-4">Pending / Overdue</th>
                    <th className="py-3 px-4">Compliance Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {reportData?.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                        {row.department}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {row.totalEmployees}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {row.scheduled}
                      </td>
                      <td className="py-3 px-4 font-semibold text-emerald-600 dark:text-emerald-400">
                        {row.completed}
                      </td>
                      <td className="py-3 px-4 font-semibold text-amber-600 dark:text-amber-400">
                        {row.pending}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-24 bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                row.complianceRate >= 80
                                  ? 'bg-emerald-500'
                                  : row.complianceRate >= 50
                                  ? 'bg-amber-500'
                                  : 'bg-rose-500'
                              }`}
                              style={{ width: `${row.complianceRate}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                            {row.complianceRate}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {(!reportData || reportData.length === 0) && (
                    <tr>
                      <td colSpan="6" className="py-8 text-center text-slate-400">
                        No departmental compliance data recorded.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MEDICAL VISITS */}
      {activeTab === 'visits' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-850 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap gap-4 items-center justify-between print:hidden">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Visit Type:</span>
              <select
                value={visitType}
                onChange={(e) => setVisitType(e.target.value)}
                className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-xs"
              >
                <option value="all">All Types</option>
                <option value="routine_consultation">Routine</option>
                <option value="first_aid">First Aid</option>
                <option value="occupational_illness">Occupational</option>
                <option value="injury_emergency">Emergency</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Date Range:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-2.5 py-1 text-xs border rounded-lg bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-2.5 py-1 text-xs border rounded-lg bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"
              />
              <button
                onClick={fetchReport}
                className="px-3 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-xs rounded-md"
              >
                Apply
              </button>
            </div>
          </div>

          {loading ? (
            <LoadingSkeleton count={5} />
          ) : (
            <div className="bg-white dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 uppercase">
                  <tr>
                    <th className="py-3 px-4">Visit ID</th>
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Clinician</th>
                    <th className="py-3 px-4">Workplace Injury?</th>
                    <th className="py-3 px-4">Diagnosis Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {reportData?.map((v, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-mono font-medium text-primary-600">{v.visitNumber}</td>
                      <td className="py-3 px-4 font-medium text-slate-800 dark:text-slate-200">
                        {v.employeeName} <span className="text-slate-400">({v.employeeCode})</span>
                      </td>
                      <td className="py-3 px-4 text-slate-500">{new Date(v.visitDate).toLocaleDateString()}</td>
                      <td className="py-3 px-4 capitalize text-slate-700 dark:text-slate-300">
                        {v.visitType?.replace(/_/g, ' ')}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{v.clinicianName}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          v.occupationalInjury === 'Yes'
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}>
                          {v.occupationalInjury}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300 italic">
                        {v.diagnosis}
                      </td>
                    </tr>
                  ))}
                  {(!reportData || reportData.length === 0) && (
                    <tr>
                      <td colSpan="7" className="py-8 text-center text-slate-400">
                        No medical visits found for the selected interval.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: INVENTORY VALUATION */}
      {activeTab === 'inventory' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-850 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-xs font-medium text-slate-500">Total Items in Catalog</span>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                {reportData?.totalItemsCount || 0}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-850 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Total Pharmacy Valuation</span>
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                ${reportData?.totalStockValuation?.toLocaleString() || 0}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-850 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-xs font-medium text-slate-500">Active Batches Tracked</span>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                {reportData?.batches?.length || 0}
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="p-3.5 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 font-semibold text-xs text-slate-700 dark:text-slate-300">
              Medicine Catalog Valuation Breakdown
            </div>
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/50 dark:bg-slate-900/50 text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="py-3 px-4">Medicine</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Stock</th>
                  <th className="py-3 px-4">Unit Price</th>
                  <th className="py-3 px-4">Total Value</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {reportData?.medicines?.map((m) => (
                  <tr key={m._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 dark:text-white">{m.name}</div>
                      <div className="text-[11px] text-slate-400">{m.genericName}</div>
                    </td>
                    <td className="py-3 px-4 capitalize text-slate-600 dark:text-slate-300">{m.category}</td>
                    <td className="py-3 px-4 font-semibold">
                      {m.currentStock} {m.unit}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">${m.purchasePrice}</td>
                    <td className="py-3 px-4 font-bold text-emerald-600 dark:text-emerald-400">
                      ${(m.currentStock * m.purchasePrice).toFixed(2)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={m.stockStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: BIOMEDICAL WASTE */}
      {activeTab === 'waste' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {reportData?.byCategory?.map((item) => (
              <div key={item._id} className="bg-white dark:bg-slate-850 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-xs font-semibold capitalize text-slate-600 dark:text-slate-300">
                  {item._id} Stream
                </span>
                <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                  {item.totalKg.toFixed(1)} <span className="text-xs font-normal text-slate-500">kg</span>
                </p>
                <span className="text-[11px] text-slate-400">{item.count} batches logged</span>
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="p-3.5 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 font-semibold text-xs text-slate-700 dark:text-slate-300">
              Logged Hazardous Waste Audit Registry
            </div>
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/50 dark:bg-slate-900/50 text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="py-3 px-4">Tracking ID</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Quantity</th>
                  <th className="py-3 px-4">Origin</th>
                  <th className="py-3 px-4">Current Status</th>
                  <th className="py-3 px-4">Logged At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {reportData?.records?.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono font-medium text-primary-600">{r.wasteTrackingNumber}</td>
                    <td className="py-3 px-4 capitalize font-semibold">{r.category}</td>
                    <td className="py-3 px-4">{r.quantity} {r.unit}</td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{r.sourceDepartment}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={r.currentStatus} />
                    </td>
                    <td className="py-3 px-4 text-slate-500">{new Date(r.generatedDate).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
