import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { documentService } from '../../services/documentService.js';
import { DataTable } from '../../components/common/DataTable.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import {
  FolderLock,
  Plus,
  Search,
  Upload,
  Download,
  Folder,
  FileText,
  Clock,
  MessageSquare,
  RotateCcw,
  Tag,
  CheckCircle2,
  AlertCircle,
  Eye,
  FileCheck,
  X,
} from 'lucide-react';

export const DocumentList = () => {
  const user = useSelector((state) => state.auth.user);
  const [searchParams, setSearchParams] = useSearchParams();

  const [folders, setFolders] = useState([]);
  const [selectedFolderId, setSelectedFolderId] = useState('all');
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0, limit: 12, page: 1 });

  // Detail Modal
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [docVersions, setDocVersions] = useState([]);
  const [loadingDocDetail, setLoadingDocDetail] = useState(false);
  const [newComment, setNewComment] = useState('');

  // Modals
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [isVersionModalOpen, setIsVersionModalOpen] = useState(false);

  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState('general');
  const [uploadFolder, setUploadFolder] = useState('');
  const [uploadTags, setUploadTags] = useState('');
  const [uploadConfidential, setUploadConfidential] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);

  const [versionFile, setVersionFile] = useState(null);
  const [versionNotes, setVersionNotes] = useState('');

  const [newFolderName, setNewFolderName] = useState('');

  const [actionLoading, setActionLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchFolders = async () => {
    try {
      const res = await documentService.getFolders();
      setFolders(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchDocuments = async (currentPage = page, searchQuery = search) => {
    try {
      setLoading(true);
      const res = await documentService.getDocuments({
        page: currentPage,
        limit: 12,
        folderId: selectedFolderId === 'all' ? undefined : selectedFolderId,
        category: categoryFilter,
        search: searchQuery,
      });
      setDocuments(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setErrorMsg('Failed to fetch documents.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFolders();
  }, []);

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
      fetchDocuments(1, search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, selectedFolderId, categoryFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchDocuments(1, search);
    setPage(1);
  };

  const handleCreateFolder = async (e) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    setActionLoading(true);
    try {
      await documentService.createFolder({ name: newFolderName.trim() });
      setSuccessMsg(`Folder "${newFolderName}" created.`);
      setNewFolderName('');
      setIsFolderModalOpen(false);
      fetchFolders();
    } catch (err) {
      setErrorMsg('Failed to create folder.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFiles || selectedFiles.length === 0) {
      return setErrorMsg('Please attach at least one file to upload.');
    }

    setActionLoading(true);
    setErrorMsg('');

    try {
      const formData = new FormData();
      for (let i = 0; i < selectedFiles.length; i++) {
        formData.append('files', selectedFiles[i]);
      }
      formData.append('title', uploadTitle || selectedFiles[0].name);
      formData.append('category', uploadCategory);
      if (uploadFolder) formData.append('folderId', uploadFolder);
      formData.append('tags', uploadTags);
      formData.append('isConfidential', uploadConfidential);

      await documentService.uploadDocuments(formData);
      setSuccessMsg('Document(s) securely uploaded.');
      setIsUploadOpen(false);
      setSelectedFiles([]);
      setUploadTitle('');
      fetchDocuments(1);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Upload failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleViewDocument = async (doc) => {
    setLoadingDocDetail(true);
    setSelectedDoc(doc);
    try {
      const res = await documentService.getDocumentDetails(doc._id);
      setSelectedDoc(res.document);
      setDocVersions(res.versions || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingDocDetail(false);
    }
  };

  const handleDownload = async (docId, version, name) => {
    try {
      await documentService.downloadDocument(docId, version, name);
    } catch (err) {
      setErrorMsg('Failed to download document. Please verify your permissions.');
    }
  };

  const handleUploadNewVersion = async (e) => {
    e.preventDefault();
    if (!versionFile || !selectedDoc) return;
    setActionLoading(true);

    try {
      const formData = new FormData();
      formData.append('file', versionFile);
      formData.append('changeSummary', versionNotes || 'Updated revision');

      const res = await documentService.uploadNewVersion(selectedDoc._id, formData);
      setSuccessMsg(`Version ${res.version.versionNumber} uploaded.`);
      setIsVersionModalOpen(false);
      setVersionFile(null);
      setVersionNotes('');
      handleViewDocument(res.document);
      fetchDocuments(page);
    } catch (err) {
      setErrorMsg('Failed to upload new version.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRestoreVersion = async (versionNumber) => {
    if (!selectedDoc) return;
    if (!window.confirm(`Restore Version ${versionNumber} as the new active version?`)) return;

    setActionLoading(true);
    try {
      const res = await documentService.restoreVersion(selectedDoc._id, versionNumber);
      setSuccessMsg(res.message);
      handleViewDocument(res.document);
      fetchDocuments(page);
    } catch (err) {
      setErrorMsg('Failed to restore version.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || !selectedDoc) return;

    try {
      const res = await documentService.addComment(selectedDoc._id, newComment.trim());
      setSelectedDoc((prev) => ({ ...prev, comments: res.comments }));
      setNewComment('');
    } catch (err) {
      console.error(err);
    }
  };

  const columns = [
    {
      header: 'Document Name',
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0 border border-brand-100 dark:border-brand-900">
            <FileText className="w-4 h-4" />
          </div>
          <div>
            <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <span>{row.title}</span>
              {row.isConfidential && (
                <span className="text-[10px] font-bold text-rose-600 bg-rose-50 dark:bg-rose-950 px-1.5 py-0.2 rounded">
                  Confidential
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-400">
              {row.originalName} • {(row.size / 1024).toFixed(1)} KB
            </div>
          </div>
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
    {
      header: 'Version',
      render: (row) => (
        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
          v{row.currentVersion}
        </span>
      ),
    },
    {
      header: 'Folder',
      render: (row) => (
        <span className="text-xs text-slate-500">
          {row.folderId?.name || 'Root Archive'}
        </span>
      ),
    },
    {
      header: 'Updated',
      render: (row) => new Date(row.updatedAt).toLocaleDateString(),
    },
    {
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => handleViewDocument(row)}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-brand-600 transition-colors"
            title="Inspect & Version History"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleDownload(row._id, row.currentVersion, row.originalName)}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-brand-600 transition-colors"
            title="Secure Download"
          >
            <Download className="w-4 h-4" />
          </button>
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
            <FolderLock className="w-5 h-5 text-brand-600" />
            <span>Document Management System (DMS)</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Enterprise document store with private encrypted streaming, nested folders, version tracking, and review comments.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsFolderModalOpen(true)}
            className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 shadow-sm transition-colors flex items-center gap-1.5"
          >
            <Folder className="w-3.5 h-3.5 text-brand-600" />
            <span>New Folder</span>
          </button>

          <button
            onClick={() => setIsUploadOpen(true)}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white shadow-sm transition-colors flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Document</span>
          </button>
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

      {/* Folder Chips Filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          onClick={() => setSelectedFolderId('all')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors shrink-0 ${
            selectedFolderId === 'all'
              ? 'bg-brand-600 text-white border-brand-700 shadow-sm'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50'
          }`}
        >
          <Folder className="w-3.5 h-3.5" />
          <span>All Folders</span>
        </button>

        {folders.map((f) => (
          <button
            key={f._id}
            onClick={() => setSelectedFolderId(f._id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors shrink-0 ${
              selectedFolderId === f._id
                ? 'bg-brand-600 text-white border-brand-700 shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50'
            }`}
          >
            <Folder className="w-3.5 h-3.5 text-brand-500" />
            <span>{f.name}</span>
          </button>
        ))}
      </div>

      {/* Filters Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search document title, tags, original filename..."
            className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                fetchDocuments(1, '');
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </form>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
        >
          <option value="all">All Categories</option>
          <option value="medical_report">Medical Reports</option>
          <option value="health_checkup_report">Health Checkup Reports</option>
          <option value="policy">Occupational Safety Policies</option>
          <option value="equipment_certificate">Equipment Certificates</option>
          <option value="medicine_invoice">Medicine Invoices</option>
          <option value="waste_manifest">Waste Transfer Manifests</option>
          <option value="general">General Documentation</option>
        </select>
      </div>

      {/* Documents Table */}
      <DataTable
        columns={columns}
        data={documents}
        loading={loading}
        pagination={pagination}
        onPageChange={(p) => {
          setPage(p);
          fetchDocuments(p);
        }}
        onRowClick={(row) => handleViewDocument(row)}
      />

      {/* Document Detail & Version History Modal */}
      {selectedDoc && (
        <Modal
          isOpen={!!selectedDoc}
          onClose={() => setSelectedDoc(null)}
          title={selectedDoc.title}
          subtitle={`Current Version: v${selectedDoc.currentVersion} • Category: ${selectedDoc.category?.replace('_', ' ')}`}
          maxWidth="max-w-3xl"
        >
          {loadingDocDetail ? (
            <div className="p-8 text-center text-xs text-slate-400">Loading document metadata and versions...</div>
          ) : (
            <div className="space-y-5 text-xs">
              {/* File Info Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">{selectedDoc.originalName}</div>
                  <div className="text-[11px] text-slate-400">
                    Size: {(selectedDoc.size / 1024).toFixed(1)} KB • SHA-256 Verified
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDownload(selectedDoc._id, selectedDoc.currentVersion, selectedDoc.originalName)}
                    className="px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-semibold flex items-center gap-1.5 shadow-sm"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download v{selectedDoc.currentVersion}</span>
                  </button>

                  <button
                    onClick={() => setIsVersionModalOpen(true)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload New Version</span>
                  </button>
                </div>
              </div>

              {/* Version History Table */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-brand-600" />
                  <span>Version Audit History</span>
                </h4>

                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
                  {docVersions.map((v) => (
                    <div key={v._id} className="p-3 flex items-center justify-between hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <div>
                        <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300 font-mono text-[11px]">
                            v{v.versionNumber}
                          </span>
                          <span>{v.changeSummary || 'Revision update'}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          Edited by {v.editorName || 'User'} on {new Date(v.createdAt).toLocaleString()}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleDownload(selectedDoc._id, v.versionNumber, v.originalName)}
                          className="p-1 rounded text-slate-400 hover:text-brand-600"
                          title="Download this specific version"
                        >
                          <Download className="w-4 h-4" />
                        </button>

                        {v.versionNumber !== selectedDoc.currentVersion && (
                          <button
                            onClick={() => handleRestoreVersion(v.versionNumber)}
                            className="p-1 rounded text-slate-400 hover:text-amber-600"
                            title="Restore as current version"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Collaboration Comments */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-brand-600" />
                  <span>Review Comments & Co-authoring</span>
                </h4>

                <div className="space-y-2 mb-3 max-h-40 overflow-y-auto">
                  {selectedDoc.comments?.length > 0 ? (
                    selectedDoc.comments.map((c, idx) => (
                      <div key={idx} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300">
                        <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">{c.userName}</span>
                          <span>{new Date(c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <p>{c.text}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-slate-400 text-center py-2">No review notes on this document.</p>
                  )}
                </div>

                <form onSubmit={handleAddComment} className="flex gap-2">
                  <input
                    type="text"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Add an internal revision comment..."
                    className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 bg-slate-900 dark:bg-brand-600 hover:bg-slate-800 text-white rounded-xl font-semibold text-xs transition-colors"
                  >
                    Post Note
                  </button>
                </form>
              </div>
            </div>
          )}
        </Modal>
      )}

      {/* Upload Document Modal */}
      {isUploadOpen && (
        <Modal
          isOpen={isUploadOpen}
          onClose={() => setIsUploadOpen(false)}
          title="Secure Document Upload"
          subtitle="Files are placed in private encrypted storage and validated on server"
          maxWidth="max-w-2xl"
        >
          <form onSubmit={handleUploadSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Document Title</label>
              <input
                type="text"
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                placeholder="e.g. Annual Audiometry Surveillance Report 2026"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Category</label>
                <select
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="medical_report">Medical Report</option>
                  <option value="health_checkup_report">Health Checkup Report</option>
                  <option value="policy">Occupational Safety Policy</option>
                  <option value="equipment_certificate">Equipment Certificate</option>
                  <option value="medicine_invoice">Medicine Invoice</option>
                  <option value="waste_manifest">Waste Transfer Manifest</option>
                  <option value="general">General Documentation</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Folder Destination</label>
                <select
                  value={uploadFolder}
                  onChange={(e) => setUploadFolder(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="">Root Archive</option>
                  {folders.map((f) => (
                    <option key={f._id} value={f._id}>{f.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Tags (comma-separated)</label>
              <input
                type="text"
                value={uploadTags}
                onChange={(e) => setUploadTags(e.target.value)}
                placeholder="audiometry, plant-1, noise-exposure"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={uploadConfidential}
                  onChange={(e) => setUploadConfidential(e.target.checked)}
                  className="rounded text-brand-600"
                />
                <span className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                  Mark as Confidential (Restricts access to Doctor, Nurse & Super Admin only)
                </span>
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Select Files</label>
              <input
                type="file"
                multiple
                onChange={(e) => setSelectedFiles(e.target.files)}
                className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100 dark:file:bg-brand-950 dark:file:text-brand-300"
                required
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsUploadOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white"
              >
                {actionLoading ? 'Uploading...' : 'Upload to Private Storage'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Upload New Version Modal */}
      {isVersionModalOpen && (
        <Modal
          isOpen={isVersionModalOpen}
          onClose={() => setIsVersionModalOpen(false)}
          title={`Upload New Version for "${selectedDoc?.title}"`}
          maxWidth="max-w-md"
        >
          <form onSubmit={handleUploadNewVersion} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Replacement File</label>
              <input
                type="file"
                onChange={(e) => setVersionFile(e.target.files[0])}
                className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-brand-50 file:text-brand-700"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Change Summary / Notes</label>
              <textarea
                rows={3}
                value={versionNotes}
                onChange={(e) => setVersionNotes(e.target.value)}
                placeholder="What changes or corrections were made in this version?"
                className="w-full p-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                required
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsVersionModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white"
              >
                {actionLoading ? 'Saving Version...' : 'Commit New Version'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Create Folder Modal */}
      {isFolderModalOpen && (
        <Modal
          isOpen={isFolderModalOpen}
          onClose={() => setIsFolderModalOpen(false)}
          title="Create DMS Folder"
          maxWidth="max-w-md"
        >
          <form onSubmit={handleCreateFolder} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Folder Name</label>
              <input
                type="text"
                required
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="e.g. Ergonomic Workplace Audits"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsFolderModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white"
              >
                {actionLoading ? 'Creating...' : 'Create Folder'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
