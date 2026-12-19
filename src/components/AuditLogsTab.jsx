import React, { useState, useEffect, useRef } from 'react';
import {
  Activity,
  Calendar,
  Building2,
  Search,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  RefreshCw,
  Users,
  Clock,
  ShieldCheck,
  Filter
} from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { isSuperAdminUser } from '../constants/adminPermissions.js';
import { useAuditLogs } from '../hooks/useAuditLogs.js';

const MODULE_OPTIONS = [
  { value: 'all', label: 'All Modules' },
  { value: 'colleges', label: 'Colleges' },
  { value: 'categories', label: 'Categories' },
  { value: 'courses', label: 'Courses' },
  { value: 'entranceExams', label: 'Entrance Exams' },
  { value: 'students', label: 'Students' },
  { value: 'studentInquiries', label: 'Student Inquiries' },
  { value: 'careerAssessment', label: 'Career Assessment' },
  { value: 'notifications', label: 'Notifications' }
];

const MODULE_LABEL_MAP = {
  colleges: 'Colleges',
  categories: 'Categories',
  courses: 'Courses',
  entranceExams: 'Entrance Exams',
  students: 'Students',
  studentInquiries: 'Student Inquiries',
  careerAssessment: 'Career Assessment',
  notifications: 'Notifications'
};

const ACTION_OPTIONS = [
  { value: 'all', label: 'All Actions' },
  { value: 'CREATE', label: 'Create' },
  { value: 'UPDATE', label: 'Update' },
  { value: 'DELETE', label: 'Delete' },
  { value: 'STATUS_CHANGE', label: 'Status Change' },
  { value: 'PUBLISH', label: 'Publish' },
  { value: 'ASSIGNMENT_CHANGE', label: 'Assignment Change' }
];

const ACTION_DISPLAY_MAP = {
  CREATE: { label: 'Created', bg: '#d1fae5', color: '#065f46', border: '#a7f3d0' },
  UPDATE: { label: 'Updated', bg: '#dbeafe', color: '#1e40af', border: '#bfdbfe' },
  DELETE: { label: 'Deleted', bg: '#fee2e2', color: '#991b1b', border: '#fecaca' },
  STATUS_CHANGE: { label: 'Status Changed', bg: '#fef3c7', color: '#92400e', border: '#fde68a' },
  PUBLISH: { label: 'Published', bg: '#ede9fe', color: '#5b21b6', border: '#ddd6fe' },
  ASSIGNMENT_CHANGE: { label: 'Assignment Changed', bg: '#e0f2fe', color: '#075985', border: '#bae6fd' }
};

const formatDateTime = (dateValue) => {
  if (!dateValue) return '—';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const formatChangeValue = (value) => {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Active / True' : 'Inactive / False';
  if (Array.isArray(value)) return value.length ? value.join(', ') : '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

const formatFieldName = (field) => {
  if (!field) return 'Field';
  return String(field)
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (ch) => ch.toUpperCase())
    .trim();
};

const AuditLogsTab = () => {
  const { admin } = useAuth();
  const isSuperAdmin = isSuperAdminUser(admin);

  const {
    logs,
    loading,
    error,
    errorStatus,
    page,
    search,
    module: moduleFilter,
    action: actionFilter,
    collegeId,
    fromDate,
    toDate,
    pagination,
    summary,
    selectedAuditRecord,
    detailsLoading,
    detailsError,
    setPage,
    setSearch,
    setModule,
    setAction,
    setCollegeId,
    setDateRange,
    resetFilters,
    fetchAuditLogById,
    clearSelectedAuditRecord,
    refetch
  } = useAuditLogs({ enabled: isSuperAdmin, initialLimit: 10 });

  const [searchInput, setSearchInput] = useState(search);
  const [fromInput, setFromInput] = useState(fromDate);
  const [toInput, setToInput] = useState(toDate);
  const [dateError, setDateError] = useState('');

  const [colleges, setColleges] = useState([]);
  const [collegesLoading, setCollegesLoading] = useState(false);
  const [collegesError, setCollegesError] = useState('');

  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const debounceTimerRef = useRef(null);

  // Load colleges for Super Admin college filter
  useEffect(() => {
    if (!isSuperAdmin) return;
    let cancelled = false;
    const loadColleges = async () => {
      setCollegesLoading(true);
      setCollegesError('');
      try {
        const res = await api.getAdminColleges({ limit: 100 });
        if (cancelled) return;
        const list = res?.colleges || res?.data?.colleges || (Array.isArray(res) ? res : []);
        setColleges(Array.isArray(list) ? list : []);
      } catch {
        if (!cancelled) {
          setCollegesError('Unable to load colleges');
        }
      } finally {
        if (!cancelled) setCollegesLoading(false);
      }
    };
    loadColleges();
    return () => {
      cancelled = true;
    };
  }, [isSuperAdmin]);

  // Debounced search matching Categories/Courses convention
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      if (searchInput !== search) {
        setSearch(searchInput);
      }
    }, 350);
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [searchInput, search, setSearch]);

  const handleDateChange = (nextFrom, nextTo) => {
    setFromInput(nextFrom);
    setToInput(nextTo);

    if (nextFrom && Number.isNaN(new Date(nextFrom).getTime())) {
      setDateError('Please enter a valid From Date.');
      return;
    }
    if (nextTo && Number.isNaN(new Date(nextTo).getTime())) {
      setDateError('Please enter a valid To Date.');
      return;
    }
    if (nextFrom && nextTo && new Date(nextFrom) > new Date(nextTo)) {
      setDateError('From Date cannot be later than To Date.');
      return;
    }

    setDateError('');
    setDateRange(nextFrom, nextTo);
  };

  const handleClearAllFilters = () => {
    setSearchInput('');
    setFromInput('');
    setToInput('');
    setDateError('');
    resetFilters();
  };

  const handleOpenDetails = async (logId) => {
    setIsDetailsModalOpen(true);
    await fetchAuditLogById(logId);
  };

  const handleCloseDetails = () => {
    setIsDetailsModalOpen(false);
    clearSelectedAuditRecord();
  };

  const hasActiveFilters = Boolean(
    search ||
    (moduleFilter && moduleFilter !== 'all') ||
    (actionFilter && actionFilter !== 'all') ||
    (collegeId && collegeId !== 'all') ||
    fromDate ||
    toDate
  );

  // Guard: Super Admin only
  if (!isSuperAdmin) {
    return (
      <div className="admin-card" style={{ maxWidth: '520px', margin: '3rem auto', padding: '2.25rem', textAlign: 'center' }}>
        <AlertCircle size={40} color="#dc2626" style={{ margin: '0 auto 0.85rem' }} />
        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.5rem' }}>
          Access Denied
        </h2>
        <p style={{ fontSize: '0.88rem', color: '#64748b', lineHeight: 1.55 }}>
          Audit Logs are restricted to the Super Administrator.
        </p>
      </div>
    );
  }

  const totalPages = Math.max(1, pagination.pages || 1);
  const pageNumbers = [];
  const startPage = Math.max(1, page - 2);
  const endPage = Math.min(totalPages, page + 2);
  for (let p = startPage; p <= endPage; p += 1) {
    pageNumbers.push(p);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Page Heading & Description */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: '1rem'
      }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.35rem' }}>
            Audit Logs
          </h1>
          <p style={{ fontSize: '0.88rem', color: '#64748b', margin: 0 }}>
            Monitor and review activities performed by Sub-Administrators across the DISHA platform.
          </p>
        </div>
        <button
          type="button"
          onClick={refetch}
          disabled={loading}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.55rem 1rem',
            borderRadius: '10px',
            border: '1px solid #cbd5e1',
            backgroundColor: '#ffffff',
            color: '#0f172a',
            fontSize: '0.84rem',
            fontWeight: 600,
            cursor: loading ? 'not-allowed' : 'pointer'
          }}
        >
          <RefreshCw size={15} className={loading ? 'spinner' : ''} />
          Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <div className="admin-kpi-grid" style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
        gap: '1rem'
      }}>
        <div className="admin-card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b' }}>Total Activities</span>
            <Activity size={18} color="#2563eb" />
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#0f172a' }}>
            {loading && logs.length === 0 ? '...' : (summary.totalActivities ?? 0)}
          </div>
          <p style={{ fontSize: '0.75rem', color: '#64748b', margin: '0.25rem 0 0' }}>
            Recorded Sub-Admin actions
          </p>
        </div>

        <div className="admin-card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b' }}>Today&apos;s Activities</span>
            <Clock size={18} color="#059669" />
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#0f172a' }}>
            {loading && logs.length === 0 ? '...' : (summary.todayActivities ?? 0)}
          </div>
          <p style={{ fontSize: '0.75rem', color: '#64748b', margin: '0.25rem 0 0' }}>
            Actions logged today
          </p>
        </div>

        <div className="admin-card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b' }}>Sub-Admins Active</span>
            <Users size={18} color="#7c3aed" />
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#0f172a' }}>
            {loading && logs.length === 0 ? '...' : (summary.uniqueSubAdmins ?? 0)}
          </div>
          <p style={{ fontSize: '0.75rem', color: '#64748b', margin: '0.25rem 0 0' }}>
            Unique Sub-Admins with logged activity
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="admin-card" style={{ padding: '1.15rem' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '0.85rem',
          alignItems: 'end'
        }}>
          {/* Search */}
          <div style={{ gridColumn: 'span 1' }}>
            <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, color: '#475569', marginBottom: '0.35rem' }}>
              Search
            </label>
            <div style={{ position: 'relative' }}>
              <Search size={15} color="#94a3b8" style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search Sub-Admin activities..."
                style={{
                  width: '100%',
                  padding: '0.55rem 2rem 0.55rem 2.2rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.84rem',
                  color: '#0f172a',
                  backgroundColor: '#ffffff',
                  outline: 'none'
                }}
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setSearch('');
                  }}
                  aria-label="Clear search"
                  style={{
                    position: 'absolute',
                    right: '0.5rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                    color: '#64748b',
                    padding: '0.15rem'
                  }}
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          {/* Module Filter */}
          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, color: '#475569', marginBottom: '0.35rem' }}>
              Module
            </label>
            <select
              value={moduleFilter}
              onChange={(e) => setModule(e.target.value)}
              style={{
                width: '100%',
                padding: '0.55rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.84rem',
                color: '#0f172a',
                backgroundColor: '#ffffff'
              }}
            >
              {MODULE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          {/* Action Filter */}
          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, color: '#475569', marginBottom: '0.35rem' }}>
              Action
            </label>
            <select
              value={actionFilter}
              onChange={(e) => setAction(e.target.value)}
              style={{
                width: '100%',
                padding: '0.55rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.84rem',
                color: '#0f172a',
                backgroundColor: '#ffffff'
              }}
            >
              {ACTION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          {/* College Filter */}
          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, color: '#475569', marginBottom: '0.35rem' }}>
              Assigned College
            </label>
            <select
              value={collegeId}
              onChange={(e) => setCollegeId(e.target.value)}
              disabled={collegesLoading}
              style={{
                width: '100%',
                padding: '0.55rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.84rem',
                color: '#0f172a',
                backgroundColor: '#ffffff'
              }}
            >
              <option value="all">
                {collegesLoading ? 'Loading colleges...' : 'All Colleges'}
              </option>
              {colleges.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
            {collegesError && (
              <span style={{ fontSize: '0.72rem', color: '#dc2626' }}>{collegesError}</span>
            )}
          </div>

          {/* From Date */}
          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, color: '#475569', marginBottom: '0.35rem' }}>
              From Date
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type="date"
                value={fromInput}
                onChange={(e) => handleDateChange(e.target.value, toInput)}
                style={{
                  width: '100%',
                  padding: '0.5rem 0.65rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.84rem',
                  color: '#0f172a',
                  backgroundColor: '#ffffff'
                }}
              />
            </div>
          </div>

          {/* To Date */}
          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, color: '#475569', marginBottom: '0.35rem' }}>
              To Date
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type="date"
                value={toInput}
                onChange={(e) => handleDateChange(fromInput, e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.5rem 0.65rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.84rem',
                  color: '#0f172a',
                  backgroundColor: '#ffffff'
                }}
              />
            </div>
          </div>
        </div>

        {(dateError || hasActiveFilters) && (
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: '0.85rem',
            paddingTop: '0.75rem',
            borderTop: '1px solid #e2e8f0',
            gap: '0.75rem'
          }}>
            <span style={{ fontSize: '0.8rem', color: dateError ? '#dc2626' : '#64748b' }}>
              {dateError || 'Showing filtered Sub-Admin activities'}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearAllFilters}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.4rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#f8fafc',
                  color: '#334155',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <Filter size={13} />
                Clear Filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Error Banner */}
      {error && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          padding: '0.9rem 1.1rem',
          borderRadius: '10px',
          backgroundColor: '#fef2f2',
          border: '1px solid #fecaca',
          color: '#991b1b',
          fontSize: '0.86rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <AlertCircle size={18} />
            <span>
              {errorStatus === 403
                ? 'Access denied. Only the Super Administrator can view Audit Logs.'
                : errorStatus === 401
                  ? 'Your session has expired. Please sign in again.'
                  : error}
            </span>
          </div>
          <button
            type="button"
            onClick={refetch}
            style={{
              padding: '0.35rem 0.75rem',
              borderRadius: '6px',
              border: '1px solid #fca5a5',
              backgroundColor: '#ffffff',
              color: '#991b1b',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Retry
          </button>
        </div>
      )}

      {/* Audit Activity Table */}
      <div className="admin-card" style={{ overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '820px' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ textAlign: 'left', padding: '0.85rem 1rem', fontSize: '0.75rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>Sub-Admin</th>
                <th style={{ textAlign: 'left', padding: '0.85rem 1rem', fontSize: '0.75rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>Activity</th>
                <th style={{ textAlign: 'left', padding: '0.85rem 1rem', fontSize: '0.75rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>Module</th>
                <th style={{ textAlign: 'left', padding: '0.85rem 1rem', fontSize: '0.75rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>Resource</th>
                <th style={{ textAlign: 'left', padding: '0.85rem 1rem', fontSize: '0.75rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>Assigned College</th>
                <th style={{ textAlign: 'left', padding: '0.85rem 1rem', fontSize: '0.75rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>Date &amp; Time</th>
                <th style={{ textAlign: 'right', padding: '0.85rem 1rem', fontSize: '0.75rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading && logs.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b', fontSize: '0.9rem' }}>
                    Loading audit logs...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b', fontSize: '0.9rem' }}>
                    <div style={{ marginBottom: hasActiveFilters ? '0.85rem' : 0 }}>
                      {hasActiveFilters ? 'No activities match your current filters.' : 'No activities recorded yet.'}
                    </div>
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={handleClearAllFilters}
                        style={{
                          padding: '0.45rem 0.95rem',
                          borderRadius: '8px',
                          border: 'none',
                          backgroundColor: '#2563eb',
                          color: '#ffffff',
                          fontSize: '0.82rem',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        Clear Filters
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const actionStyle = ACTION_DISPLAY_MAP[log.action] || {
                    label: log.action || 'Action',
                    bg: '#f1f5f9',
                    color: '#334155',
                    border: '#cbd5e1'
                  };
                  return (
                    <tr key={log._id} style={{ borderBottom: '1px solid #e2e8f0', opacity: loading ? 0.65 : 1 }}>
                      <td style={{ padding: '0.9rem 1rem', verticalAlign: 'top' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.86rem', color: '#0f172a' }}>
                          {log.actorName || 'Sub-Admin'}
                        </div>
                        <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                          {log.actorEmail || '—'}
                        </div>
                      </td>
                      <td style={{ padding: '0.9rem 1rem', verticalAlign: 'top', maxWidth: '280px' }}>
                        <div style={{ fontSize: '0.84rem', color: '#0f172a', marginBottom: '0.3rem', lineHeight: 1.4 }}>
                          {log.description || '—'}
                        </div>
                        <span style={{
                          display: 'inline-block',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          padding: '0.15rem 0.5rem',
                          borderRadius: '999px',
                          backgroundColor: actionStyle.bg,
                          color: actionStyle.color,
                          border: `1px solid ${actionStyle.border}`
                        }}>
                          {actionStyle.label}
                        </span>
                      </td>
                      <td style={{ padding: '0.9rem 1rem', verticalAlign: 'top', fontSize: '0.84rem', color: '#334155', fontWeight: 500 }}>
                        {MODULE_LABEL_MAP[log.module] || log.module || '—'}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', verticalAlign: 'top', fontSize: '0.84rem', color: '#0f172a' }}>
                        {log.resourceLabel || log.resourceType || '—'}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', verticalAlign: 'top', fontSize: '0.83rem', color: '#475569' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <Building2 size={14} color="#64748b" />
                          <span>{log.assignedCollegeName || 'Unassigned'}</span>
                        </div>
                      </td>
                      <td style={{ padding: '0.9rem 1rem', verticalAlign: 'top', fontSize: '0.8rem', color: '#475569', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <Calendar size={13} color="#64748b" />
                          <span>{formatDateTime(log.createdAt)}</span>
                        </div>
                      </td>
                      <td style={{ padding: '0.9rem 1rem', verticalAlign: 'top', textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => handleOpenDetails(log._id)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            padding: '0.4rem 0.75rem',
                            borderRadius: '8px',
                            border: '1px solid #bfdbfe',
                            backgroundColor: '#eff6ff',
                            color: '#1d4ed8',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          <Eye size={14} />
                          View Details
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '0.9rem 1rem',
          borderTop: '1px solid #e2e8f0',
          gap: '0.75rem'
        }}>
          <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
            Page {pagination.page || page} of {totalPages} ({pagination.total ?? 0} total activities)
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage(Math.max(1, page - 1))}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.25rem',
                padding: '0.4rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: page <= 1 ? '#94a3b8' : '#0f172a',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: page <= 1 || loading ? 'not-allowed' : 'pointer'
              }}
            >
              <ChevronLeft size={14} />
              Previous
            </button>

            {pageNumbers.map((p) => (
              <button
                key={p}
                type="button"
                disabled={loading}
                onClick={() => setPage(p)}
                style={{
                  minWidth: '32px',
                  padding: '0.4rem 0.6rem',
                  borderRadius: '8px',
                  border: p === page ? '1px solid #2563eb' : '1px solid #cbd5e1',
                  backgroundColor: p === page ? '#2563eb' : '#ffffff',
                  color: p === page ? '#ffffff' : '#0f172a',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: loading ? 'not-allowed' : 'pointer'
                }}
              >
                {p}
              </button>
            ))}

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.25rem',
                padding: '0.4rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: page >= totalPages ? '#94a3b8' : '#0f172a',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: page >= totalPages || loading ? 'not-allowed' : 'pointer'
              }}
            >
              Next
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Activity Details Modal (Read-Only) */}
      {isDetailsModalOpen && (
        <div
          onClick={handleCloseDetails}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            zIndex: 1000
          }}
        >
          <div
            className="admin-card"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '680px',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '1.5rem',
              backgroundColor: '#ffffff'
            }}
          >
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingBottom: '0.9rem',
              borderBottom: '1px solid #e2e8f0',
              marginBottom: '1.1rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                <ShieldCheck size={20} color="#2563eb" />
                <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  Activity Details
                </h2>
              </div>
              <button
                type="button"
                onClick={handleCloseDetails}
                aria-label="Close activity details"
                style={{
                  border: 'none',
                  background: '#f1f5f9',
                  borderRadius: '8px',
                  padding: '0.35rem',
                  cursor: 'pointer',
                  color: '#475569'
                }}
              >
                <X size={18} />
              </button>
            </div>

            {detailsLoading ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', fontSize: '0.9rem' }}>
                Loading activity details...
              </div>
            ) : detailsError ? (
              <div style={{
                padding: '1rem',
                borderRadius: '8px',
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#991b1b',
                fontSize: '0.86rem'
              }}>
                {detailsError}
              </div>
            ) : selectedAuditRecord ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {/* A. Administrator Information */}
                <section>
                  <h3 style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '0.6rem' }}>
                    Administrator Information
                  </h3>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '0.75rem',
                    padding: '0.9rem',
                    borderRadius: '10px',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0'
                  }}>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Actor Name</div>
                      <div style={{ fontSize: '0.86rem', fontWeight: 600, color: '#0f172a' }}>{selectedAuditRecord.actorName || '—'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Actor Email</div>
                      <div style={{ fontSize: '0.86rem', color: '#0f172a' }}>{selectedAuditRecord.actorEmail || '—'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Role</div>
                      <div style={{ fontSize: '0.86rem', fontWeight: 600, color: '#0f172a' }}>
                        {selectedAuditRecord.actorRole === 'admin' ? 'Sub-Admin' : (selectedAuditRecord.actorRole || '—')}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Assigned College</div>
                      <div style={{ fontSize: '0.86rem', color: '#0f172a' }}>{selectedAuditRecord.assignedCollegeName || 'Unassigned'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Timestamp</div>
                      <div style={{ fontSize: '0.86rem', color: '#0f172a' }}>{formatDateTime(selectedAuditRecord.createdAt)}</div>
                    </div>
                  </div>
                </section>

                {/* B. Activity Information */}
                <section>
                  <h3 style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '0.6rem' }}>
                    Activity Information
                  </h3>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '0.75rem',
                    padding: '0.9rem',
                    borderRadius: '10px',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0'
                  }}>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Module</div>
                      <div style={{ fontSize: '0.86rem', fontWeight: 600, color: '#0f172a' }}>
                        {MODULE_LABEL_MAP[selectedAuditRecord.module] || selectedAuditRecord.module || '—'}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Action</div>
                      <div style={{ fontSize: '0.86rem', fontWeight: 600, color: '#0f172a' }}>
                        {ACTION_DISPLAY_MAP[selectedAuditRecord.action]?.label || selectedAuditRecord.action || '—'}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Resource Type</div>
                      <div style={{ fontSize: '0.86rem', color: '#0f172a' }}>{selectedAuditRecord.resourceType || '—'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Resource</div>
                      <div style={{ fontSize: '0.86rem', fontWeight: 600, color: '#0f172a' }}>{selectedAuditRecord.resourceLabel || '—'}</div>
                    </div>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Description</div>
                      <div style={{ fontSize: '0.86rem', color: '#0f172a' }}>{selectedAuditRecord.description || '—'}</div>
                    </div>
                  </div>
                </section>

                {/* C. Changes */}
                <section>
                  <h3 style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '0.6rem' }}>
                    Changes
                  </h3>
                  {Array.isArray(selectedAuditRecord.changes) && selectedAuditRecord.changes.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                      {selectedAuditRecord.changes.map((chg, idx) => (
                        <div
                          key={`${chg.field}-${idx}`}
                          style={{
                            padding: '0.75rem 0.9rem',
                            borderRadius: '8px',
                            backgroundColor: '#f8fafc',
                            border: '1px solid #e2e8f0'
                          }}
                        >
                          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.4rem' }}>
                            {formatFieldName(chg.field)}
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.6rem' }}>
                            <div>
                              <div style={{ fontSize: '0.7rem', color: '#64748b' }}>Previous</div>
                              <div style={{ fontSize: '0.82rem', color: '#991b1b', wordBreak: 'break-word' }}>
                                {formatChangeValue(chg.oldValue)}
                              </div>
                            </div>
                            <div>
                              <div style={{ fontSize: '0.7rem', color: '#64748b' }}>Updated</div>
                              <div style={{ fontSize: '0.82rem', color: '#065f46', wordBreak: 'break-word' }}>
                                {formatChangeValue(chg.newValue)}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{
                      padding: '0.85rem',
                      borderRadius: '8px',
                      backgroundColor: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      fontSize: '0.84rem',
                      color: '#64748b'
                    }}>
                      No field-level changes recorded.
                    </div>
                  )}
                </section>

                {/* D. Request Information */}
                {(selectedAuditRecord.ipAddress || selectedAuditRecord.userAgent) && (
                  <section>
                    <h3 style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '0.6rem' }}>
                      Request Information
                    </h3>
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                      gap: '0.75rem',
                      padding: '0.9rem',
                      borderRadius: '10px',
                      backgroundColor: '#f8fafc',
                      border: '1px solid #e2e8f0'
                    }}>
                      <div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>IP Address</div>
                        <div style={{ fontSize: '0.84rem', color: '#0f172a' }}>{selectedAuditRecord.ipAddress || '—'}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>User Agent</div>
                        <div style={{ fontSize: '0.8rem', color: '#334155', wordBreak: 'break-word' }}>
                          {selectedAuditRecord.userAgent || '—'}
                        </div>
                      </div>
                    </div>
                  </section>
                )}
              </div>
            ) : null}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.25rem', paddingTop: '0.9rem', borderTop: '1px solid #e2e8f0' }}>
              <button
                type="button"
                onClick={handleCloseDetails}
                style={{
                  padding: '0.55rem 1.2rem',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuditLogsTab;
