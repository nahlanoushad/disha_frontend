import { useState, useCallback, useEffect, useRef } from 'react';
import api from '../services/api.js';

export const useAuditLogs = ({ enabled = true, initialLimit = 10 } = {}) => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [errorStatus, setErrorStatus] = useState(null);

  const [page, setPage] = useState(1);
  const [limit] = useState(initialLimit);
  const [search, setSearchState] = useState('');
  const [moduleFilter, setModuleFilterState] = useState('all');
  const [actionFilter, setActionFilterState] = useState('all');
  const [collegeId, setCollegeIdState] = useState('all');
  const [fromDate, setFromDateState] = useState('');
  const [toDate, setToDateState] = useState('');

  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: initialLimit,
    pages: 1
  });

  const [summary, setSummary] = useState({
    totalActivities: 0,
    todayActivities: 0,
    uniqueSubAdmins: 0
  });

  const [selectedAuditRecord, setSelectedAuditRecord] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState(null);

  const latestRequestRef = useRef(0);

  const fetchAuditLogs = useCallback(async () => {
    if (!enabled) return;

    const requestId = ++latestRequestRef.current;
    setLoading(true);
    setError(null);
    setErrorStatus(null);

    try {
      const res = await api.getAuditLogs({
        page,
        limit,
        search,
        module: moduleFilter,
        action: actionFilter,
        collegeId,
        fromDate,
        toDate
      });

      if (requestId !== latestRequestRef.current) return;

      const data = res?.data || {};
      setLogs(Array.isArray(data.logs) ? data.logs : []);
      if (data.pagination) {
        setPagination({
          total: data.pagination.total ?? 0,
          page: data.pagination.page ?? page,
          limit: data.pagination.limit ?? limit,
          pages: data.pagination.pages ?? 1
        });
      }
      if (data.summary) {
        setSummary({
          totalActivities: data.summary.totalActivities ?? 0,
          todayActivities: data.summary.todayActivities ?? 0,
          uniqueSubAdmins: data.summary.uniqueSubAdmins ?? 0
        });
      }
    } catch (err) {
      if (requestId !== latestRequestRef.current) return;
      setErrorStatus(err?.status || null);
      setError(err?.message || 'Failed to load audit logs');
      setLogs([]);
    } finally {
      if (requestId === latestRequestRef.current) {
        setLoading(false);
      }
    }
  }, [enabled, page, limit, search, moduleFilter, actionFilter, collegeId, fromDate, toDate]);

  useEffect(() => {
    fetchAuditLogs();
  }, [fetchAuditLogs]);

  const fetchAuditLogById = useCallback(async (id) => {
    if (!id) return null;
    setDetailsLoading(true);
    setDetailsError(null);
    try {
      const res = await api.getAuditLogById(id);
      const record = res?.data?.log || null;
      setSelectedAuditRecord(record);
      return record;
    } catch (err) {
      setDetailsError(err?.message || 'Failed to load audit log details');
      return null;
    } finally {
      setDetailsLoading(false);
    }
  }, []);

  const clearSelectedAuditRecord = useCallback(() => {
    setSelectedAuditRecord(null);
    setDetailsError(null);
  }, []);

  const setSearch = useCallback((value) => {
    setPage(1);
    setSearchState(value);
  }, []);

  const setModule = useCallback((value) => {
    setPage(1);
    setModuleFilterState(value);
  }, []);

  const setAction = useCallback((value) => {
    setPage(1);
    setActionFilterState(value);
  }, []);

  const setCollegeId = useCallback((value) => {
    setPage(1);
    setCollegeIdState(value);
  }, []);

  const setDateRange = useCallback((nextFrom, nextTo) => {
    setPage(1);
    setFromDateState(nextFrom);
    setToDateState(nextTo);
  }, []);

  const resetFilters = useCallback(() => {
    setPage(1);
    setSearchState('');
    setModuleFilterState('all');
    setActionFilterState('all');
    setCollegeIdState('all');
    setFromDateState('');
    setToDateState('');
  }, []);

  return {
    logs,
    loading,
    error,
    errorStatus,
    page,
    limit,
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
    refetch: fetchAuditLogs
  };
};
