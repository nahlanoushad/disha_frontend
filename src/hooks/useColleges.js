import { useState, useCallback, useEffect, useRef } from 'react';
import api from '../services/api.js';

const PAGE_SIZE = 10;

export const useColleges = () => {
  const [colleges, setColleges] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  const [search, setSearch] = useState('');
  const [type, setType] = useState('all');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalItems: 0, totalPages: 1 });

  // Only the newest list request may update the screen
  const latestRequest = useRef(0);

  const fetchColleges = useCallback(async () => {
    const requestId = ++latestRequest.current;
    setIsLoading(true);
    try {
      const response = await api.getColleges({ search, type, page, limit: PAGE_SIZE });
      if (requestId !== latestRequest.current) return;

      // The last item on a later page was removed: step back a page
      if (page > response.pagination.totalPages) {
        setPage(response.pagination.totalPages);
        return;
      }
      setColleges(response.data.colleges || []);
      setPagination(response.pagination);
    } catch (err) {
      if (requestId === latestRequest.current) {
        setError(err.message || 'Failed to fetch colleges');
      }
    } finally {
      if (requestId === latestRequest.current) setIsLoading(false);
    }
  }, [search, type, page]);

  useEffect(() => {
    fetchColleges();
  }, [fetchColleges]);

  const clearMessages = useCallback(() => {
    setError(null);
    setSuccessMessage(null);
  }, []);

  // Runs a create/update/delete, then reloads the list. Returns true on success.
  const runMutation = async (action, message) => {
    setIsSubmitting(true);
    clearMessages();
    try {
      await action();
      setSuccessMessage(message);
      await fetchColleges();
      return true;
    } catch (err) {
      setError(err.message || 'Request failed');
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    colleges,
    isLoading,
    isSubmitting,
    error,
    successMessage,
    search, setSearch,
    type, setType,
    page, setPage,
    pagination,
    addCollege: (data) => runMutation(() => api.createCollege(data), 'College created successfully'),
    editCollege: (id, data) => runMutation(() => api.updateCollege(id, data), 'College updated successfully'),
    removeCollege: (id) => runMutation(() => api.deleteCollege(id), 'College deleted successfully'),
    clearMessages
  };
};

export default useColleges;
