import React, { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { toggleTheme } from '../../app/themeSlice.js';
import { clearCredentials } from '../../app/authSlice.js';
import { authService } from '../../services/authService.js';
import { searchService } from '../../services/searchService.js';
import { notificationService } from '../../services/notificationService.js';
import { setNotifications, markNotificationRead } from '../../app/notificationSlice.js';
import { QuickRoleSwitcher } from './QuickRoleSwitcher.jsx';
import {
  Search,
  Bell,
  Sun,
  Moon,
  LogOut,
  User,
  Menu,
  Shield,
  FileText,
  Calendar,
  CalendarCheck,
  Package,
  Activity,
  Trash2,
  X,
  Loader2,
  HeartPulse,
  Stethoscope,
  FolderLock,
  Pill,
  Cog,
  Users,
  ChevronRight,
} from 'lucide-react';

export const TopNavbar = ({ onToggleSidebar }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const theme = useSelector((state) => state.theme.mode);
  const { items: notifications, unreadCount } = useSelector((state) => state.notifications);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const searchRef = useRef(null);
  const inputRef = useRef(null);

  // Notification dropdown state
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const notifRef = useRef(null);

  // User menu state
  const [showUserMenu, setShowUserMenu] = useState(false);
  const userMenuRef = useRef(null);

  // Fetch initial notifications
  useEffect(() => {
    const fetchNotifs = async () => {
      try {
        const data = await notificationService.getNotifications({ limit: 8 });
        dispatch(setNotifications(data));
      } catch (err) {
        // silent fail
      }
    };
    fetchNotifs();
  }, [dispatch]);

  // Focus search input when search box opens
  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 0);
    }
  }, [isSearchOpen]);

  // Global keyboard shortcuts (Esc to close)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isSearchOpen) {
        setIsSearchOpen(false);
        setShowSearchDropdown(false);
        inputRef.current?.blur();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSearchOpen]);

  // Handle global search debounce
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed || trimmed.length < 2) {
      setSearchResults(null);
      setShowSearchDropdown(false);
      setIsSearching(false);
      return;
    }

    setShowSearchDropdown(true);
    setIsSearching(true);

    const timer = setTimeout(async () => {
      try {
        const data = await searchService.globalSearch(trimmed);
        setSearchResults(data.results);
      } catch (err) {
        console.error('Search failed:', err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Click outside listener
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setIsSearchOpen(false);
        setShowSearchDropdown(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifDropdown(false);
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setShowUserMenu(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch {
      // ignore
    } finally {
      dispatch(clearCredentials());
      navigate('/login');
    }
  };

  const handleSelectSearchResult = (path) => {
    setIsSearchOpen(false);
    setShowSearchDropdown(false);
    setSearchQuery('');
    navigate(path);
  };

  const handleSubmitSearch = (e) => {
    if (e) e.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;

    setIsSearchOpen(false);
    setShowSearchDropdown(false);

    // If results are loaded, navigate to the first matched category
    if (searchResults) {
      if (searchResults.employees?.length) {
        navigate(`/employees?search=${encodeURIComponent(query)}`);
        return;
      }
      if (searchResults.healthRecords?.length) {
        navigate(`/health-records?search=${encodeURIComponent(query)}`);
        return;
      }
      if (searchResults.visits?.length) {
        navigate(`/medical-visits?search=${encodeURIComponent(query)}`);
        return;
      }
      if (searchResults.checkups?.length) {
        navigate(`/checkups?search=${encodeURIComponent(query)}`);
        return;
      }
      if (searchResults.medicines?.length) {
        navigate(`/medicines?search=${encodeURIComponent(query)}`);
        return;
      }
      if (searchResults.equipment?.length) {
        navigate(`/equipment?search=${encodeURIComponent(query)}`);
        return;
      }
      if (searchResults.documents?.length) {
        navigate(`/documents?search=${encodeURIComponent(query)}`);
        return;
      }
      if (searchResults.waste?.length) {
        navigate(`/waste-management?search=${encodeURIComponent(query)}`);
        return;
      }
    }

    // Default to employees search
    navigate(`/employees?search=${encodeURIComponent(query)}`);
  };

  // Compute total result counts
  const totalResultsCount = searchResults
    ? (searchResults.employees?.length || 0) +
      (searchResults.healthRecords?.length || 0) +
      (searchResults.visits?.length || 0) +
      (searchResults.checkups?.length || 0) +
      (searchResults.documents?.length || 0) +
      (searchResults.medicines?.length || 0) +
      (searchResults.equipment?.length || 0) +
      (searchResults.waste?.length || 0)
    : 0;

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between px-4 sm:px-6 transition-colors">
      {/* Left side: Hamburger & Global Search */}
      <div className="flex items-center gap-3 flex-1 max-w-xl">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-lg text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Global Search Bar */}
        <div ref={searchRef} className="relative">
          <button
            type="button"
            onClick={() => setIsSearchOpen((prev) => !prev)}
            className="flex items-center justify-center p-2.5 rounded-xl bg-slate-100/90 dark:bg-slate-800/90 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 transition-all shadow-inner"
            title="Search"
            aria-label="Open search"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Search Box Dropdown */}
          {isSearchOpen && (
            <div className="absolute left-0 top-full mt-2 w-80 sm:w-[28rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden z-50 divide-y divide-slate-100 dark:divide-slate-800">
              <form onSubmit={handleSubmitSearch} className="p-2.5">
                <div className="relative flex items-center">
                  {isSearching ? (
                    <Loader2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-600 dark:text-brand-400 animate-spin" />
                  ) : (
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  )}
                  <input
                    ref={inputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search employees, records, checkups, medicines, waste..."
                    className="w-full pl-9 pr-8 py-2 text-xs rounded-lg bg-slate-100/90 dark:bg-slate-800/90 border border-transparent focus:border-brand-500 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none transition-all"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setShowSearchDropdown(false);
                        inputRef.current?.focus();
                      }}
                      className="absolute right-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 rounded-md hover:bg-slate-200/50 dark:hover:bg-slate-700/50"
                      title="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </form>

              {showSearchDropdown && (
                <div className="max-h-[26rem] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {isSearching ? (
                <div className="p-6 flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-slate-400">
                  <Loader2 className="w-5 h-5 animate-spin text-brand-600 dark:text-brand-400" />
                  <span className="text-xs font-medium">Searching across records, staff, inventory...</span>
                </div>
              ) : searchResults && totalResultsCount > 0 ? (
                <div>
                  <div className="flex items-center justify-between px-3.5 py-2 bg-slate-50/80 dark:bg-slate-800/50 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <span>
                      Found <strong className="text-slate-800 dark:text-slate-200">{totalResultsCount}</strong> matching result{totalResultsCount > 1 ? 's' : ''}
                    </span>
                    <span className="text-[10px] text-slate-400">Click to view • ↵ to open</span>
                  </div>

                  <div className="p-2 space-y-3">
                    {/* Employees */}
                    {searchResults.employees?.length > 0 && (
                      <div>
                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">
                          <Users className="w-3 h-3 text-brand-500" />
                          <span>Employees ({searchResults.employees.length})</span>
                        </div>
                        {searchResults.employees.map((emp) => (
                          <div
                            key={emp._id}
                            onClick={() => handleSelectSearchResult(`/employees?search=${encodeURIComponent(emp.employeeId || emp.firstName)}`)}
                            className="group flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-brand-50/70 dark:hover:bg-slate-800 cursor-pointer text-xs transition-colors"
                          >
                            <div className="flex items-center gap-2.5">
                              <div className="w-6 h-6 rounded-full bg-brand-100 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 font-semibold text-[10px] flex items-center justify-center shrink-0">
                                {emp.firstName?.[0] || 'E'}
                              </div>
                              <div>
                                <span className="font-semibold text-slate-800 dark:text-slate-100 group-hover:text-brand-600 dark:group-hover:text-brand-400">
                                  {emp.firstName} {emp.lastName}
                                </span>
                                <span className="block text-[11px] text-slate-400">
                                  {emp.employeeId} • {emp.department} • {emp.designation || 'Staff'}
                                </span>
                              </div>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-brand-500 transition-transform group-hover:translate-x-0.5" />
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Health Records */}
                    {searchResults.healthRecords?.length > 0 && (
                      <div>
                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">
                          <HeartPulse className="w-3 h-3 text-rose-500" />
                          <span>Health Records ({searchResults.healthRecords.length})</span>
                        </div>
                        {searchResults.healthRecords.map((r) => (
                          <div
                            key={r._id}
                            onClick={() => handleSelectSearchResult(`/health-records?search=${encodeURIComponent(r.recordNumber || r.employeeCode)}`)}
                            className="group flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-rose-50/70 dark:hover:bg-slate-800 cursor-pointer text-xs transition-colors"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-slate-800 dark:text-slate-100 group-hover:text-rose-600 dark:group-hover:text-rose-400">
                                  {r.recordNumber}
                                </span>
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase bg-slate-100 dark:bg-slate-750 text-slate-600 dark:text-slate-300">
                                  {r.recordType?.replace('_', ' ')}
                                </span>
                                {r.fitnessStatus && (
                                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase ${
                                    r.fitnessStatus === 'fit' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                                  }`}>
                                    {r.fitnessStatus?.replace(/_/g, ' ')}
                                  </span>
                                )}
                              </div>
                              <span className="block text-[11px] text-slate-400 mt-0.5">
                                Emp: {r.employeeCode} {r.employeeId?.firstName ? `(${r.employeeId.firstName} ${r.employeeId.lastName})` : ''} • Dr: {r.clinicianName || 'Attending Physician'}
                              </span>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-rose-500 transition-transform group-hover:translate-x-0.5" />
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Medical Visits */}
                    {searchResults.visits?.length > 0 && (
                      <div>
                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">
                          <Stethoscope className="w-3 h-3 text-cyan-500" />
                          <span>Medical Visits ({searchResults.visits.length})</span>
                        </div>
                        {searchResults.visits.map((v) => (
                          <div
                            key={v._id}
                            onClick={() => handleSelectSearchResult(`/medical-visits?search=${encodeURIComponent(v.visitNumber || v.employeeCode)}`)}
                            className="group flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-cyan-50/70 dark:hover:bg-slate-800 cursor-pointer text-xs transition-colors"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-slate-800 dark:text-slate-100 group-hover:text-cyan-600 dark:group-hover:text-cyan-400">
                                  {v.visitNumber}
                                </span>
                                <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                                  {v.employeeName} ({v.employeeCode})
                                </span>
                              </div>
                              <span className="block text-[11px] text-slate-400 mt-0.5">
                                Type: {v.visitType} • Clinician: {v.clinicianName || 'Clinic Staff'}
                              </span>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-cyan-500 transition-transform group-hover:translate-x-0.5" />
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Checkups */}
                    {searchResults.checkups?.length > 0 && (
                      <div>
                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">
                          <CalendarCheck className="w-3 h-3 text-indigo-500" />
                          <span>Health Checkups ({searchResults.checkups.length})</span>
                        </div>
                        {searchResults.checkups.map((chk) => (
                          <div
                            key={chk._id}
                            onClick={() => handleSelectSearchResult(`/checkups?search=${encodeURIComponent(chk.checkupNumber || chk.employeeCode)}`)}
                            className="group flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-indigo-50/70 dark:hover:bg-slate-800 cursor-pointer text-xs transition-colors"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-slate-800 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                                  {chk.checkupNumber}
                                </span>
                                <span className="text-[11px] text-slate-600 dark:text-slate-300">
                                  {chk.employeeName} ({chk.employeeCode})
                                </span>
                              </div>
                              <span className="block text-[11px] text-slate-400 mt-0.5">
                                {chk.checkupType} checkup • Status: <span className="font-medium capitalize text-indigo-600 dark:text-indigo-400">{chk.status}</span>
                              </span>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-indigo-500 transition-transform group-hover:translate-x-0.5" />
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Documents */}
                    {searchResults.documents?.length > 0 && (
                      <div>
                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">
                          <FolderLock className="w-3 h-3 text-amber-500" />
                          <span>Documents & SOPs ({searchResults.documents.length})</span>
                        </div>
                        {searchResults.documents.map((doc) => (
                          <div
                            key={doc._id}
                            onClick={() => handleSelectSearchResult(`/documents?search=${encodeURIComponent(doc.title || doc.originalName)}`)}
                            className="group flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-amber-50/70 dark:hover:bg-slate-800 cursor-pointer text-xs transition-colors"
                          >
                            <div>
                              <span className="font-semibold text-slate-800 dark:text-slate-100 group-hover:text-amber-600 dark:group-hover:text-amber-400">
                                {doc.title}
                              </span>
                              <span className="block text-[11px] text-slate-400 mt-0.5">
                                Category: {doc.category} • v{doc.currentVersion || 1} • {doc.originalName || 'file'}
                              </span>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-amber-500 transition-transform group-hover:translate-x-0.5" />
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Medicines */}
                    {searchResults.medicines?.length > 0 && (
                      <div>
                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">
                          <Pill className="w-3 h-3 text-emerald-500" />
                          <span>Medicines Inventory ({searchResults.medicines.length})</span>
                        </div>
                        {searchResults.medicines.map((m) => (
                          <div
                            key={m._id}
                            onClick={() => handleSelectSearchResult(`/medicines?search=${encodeURIComponent(m.name || m.medicineCode)}`)}
                            className="group flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-emerald-50/70 dark:hover:bg-slate-800 cursor-pointer text-xs transition-colors"
                          >
                            <div>
                              <span className="font-semibold text-slate-800 dark:text-slate-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                                {m.name}
                              </span>
                              <span className="block text-[11px] text-slate-400 mt-0.5">
                                {m.medicineCode} • {m.genericName || m.category} • Stock: <span className="font-medium text-emerald-600 dark:text-emerald-400">{m.currentStock} {m.unit}</span>
                              </span>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-emerald-500 transition-transform group-hover:translate-x-0.5" />
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Equipment */}
                    {searchResults.equipment?.length > 0 && (
                      <div>
                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">
                          <Cog className="w-3 h-3 text-violet-500" />
                          <span>Medical Equipment ({searchResults.equipment.length})</span>
                        </div>
                        {searchResults.equipment.map((eq) => (
                          <div
                            key={eq._id}
                            onClick={() => handleSelectSearchResult(`/equipment?search=${encodeURIComponent(eq.equipmentCode || eq.name)}`)}
                            className="group flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-violet-50/70 dark:hover:bg-slate-800 cursor-pointer text-xs transition-colors"
                          >
                            <div>
                              <span className="font-semibold text-slate-800 dark:text-slate-100 group-hover:text-violet-600 dark:group-hover:text-violet-400">
                                {eq.name}
                              </span>
                              <span className="block text-[11px] text-slate-400 mt-0.5">
                                {eq.equipmentCode} • {eq.assignedLocation} • Status: <span className="font-medium capitalize text-violet-600 dark:text-violet-400">{eq.status}</span>
                              </span>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-violet-500 transition-transform group-hover:translate-x-0.5" />
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Waste Records */}
                    {searchResults.waste?.length > 0 && (
                      <div>
                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">
                          <Trash2 className="w-3 h-3 text-rose-500" />
                          <span>Biomedical Waste ({searchResults.waste.length})</span>
                        </div>
                        {searchResults.waste.map((w) => (
                          <div
                            key={w._id}
                            onClick={() => handleSelectSearchResult(`/waste-management?search=${encodeURIComponent(w.wasteTrackingNumber)}`)}
                            className="group flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-rose-50/70 dark:hover:bg-slate-800 cursor-pointer text-xs transition-colors"
                          >
                            <div>
                              <span className="font-semibold text-slate-800 dark:text-slate-100 group-hover:text-rose-600 dark:group-hover:text-rose-400">
                                {w.wasteTrackingNumber}
                              </span>
                              <span className="block text-[11px] text-slate-400 mt-0.5">
                                {w.sourceDepartment} • {w.quantity} {w.unit} • Status: <span className="font-medium capitalize text-rose-600 dark:text-rose-400">{w.currentStatus}</span>
                              </span>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-rose-500 transition-transform group-hover:translate-x-0.5" />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400 space-y-1">
                  <p className="font-semibold text-slate-700 dark:text-slate-300">
                    No matching records found for "{searchQuery}"
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Try searching by employee ID, staff name, medicine code, record number, or equipment tag.
                  </p>
                </div>
              )}

              {/* Bottom footer bar */}
              <div className="px-3.5 py-2 bg-slate-50/90 dark:bg-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                <span>Click any result to open module with filter</span>
                <div className="flex items-center gap-1.5">
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 font-mono text-[9px] text-slate-600 dark:text-slate-300">ESC</kbd>
                  <span>to close</span>
                </div>
              </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right side items: Demo Switcher, Theme, Notifications, User */}
      <div className="flex items-center gap-2 sm:gap-3 ml-4">
        {/* Quick Role Switcher Button Bar (Desktop) */}
        <div className="hidden xl:block">
          <QuickRoleSwitcher />
        </div>

        {/* Theme Toggle */}
        <button
          onClick={() => dispatch(toggleTheme())}
          className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
        </button>

        {/* Notifications Dropdown */}
        <div ref={notifRef} className="relative">
          <button
            onClick={() => setShowNotifDropdown(!showNotifDropdown)}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 relative transition-colors"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifDropdown && (
            <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="font-semibold text-sm text-slate-900 dark:text-white">Notifications</span>
                <Link
                  to="/notifications"
                  onClick={() => setShowNotifDropdown(false)}
                  className="text-xs text-brand-600 dark:text-brand-400 hover:underline"
                >
                  View All
                </Link>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
                {notifications && notifications.length > 0 ? (
                  notifications.slice(0, 5).map((n) => (
                    <div
                      key={n._id}
                      onClick={() => {
                        dispatch(markNotificationRead(n._id));
                        notificationService.markRead(n._id);
                        if (n.link) navigate(n.link);
                        setShowNotifDropdown(false);
                      }}
                      className={`p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer text-xs transition-colors ${
                        !n.isRead ? 'bg-brand-50/40 dark:bg-brand-950/20' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{n.title}</span>
                        {!n.isRead && <span className="w-2 h-2 rounded-full bg-brand-500 shrink-0 mt-1" />}
                      </div>
                      <p className="text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">{n.message}</p>
                    </div>
                  ))
                ) : (
                  <div className="p-6 text-center text-xs text-slate-400">No notifications yet.</div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div ref={userMenuRef} className="relative">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-600 to-teal-500 text-white font-semibold text-xs flex items-center justify-center shadow-sm">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="hidden md:block text-left">
              <div className="text-xs font-semibold text-slate-900 dark:text-white leading-tight">
                {user?.name || 'User'}
              </div>
              <div className="text-[10px] text-slate-400 capitalize">
                {user?.role?.replace('_', ' ') || 'Staff'}
              </div>
            </div>
          </button>

          {showUserMenu && (
            <div className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-1.5 z-50">
              <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 mb-1">
                <p className="text-xs font-semibold text-slate-900 dark:text-white">{user?.name}</p>
                <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
                <div className="mt-1 inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-brand-100 text-brand-800 dark:bg-brand-950 dark:text-brand-300 capitalize">
                  {user?.role?.replace('_', ' ')}
                </div>
              </div>

              <Link
                to="/profile"
                onClick={() => setShowUserMenu(false)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <User className="w-4 h-4 text-slate-400" />
                <span>My Profile & Security</span>
              </Link>

              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
