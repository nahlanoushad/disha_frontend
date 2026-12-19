import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  UserPlus,
  Users,
  Mail,
  Search,
  Eye,
  Edit2,
  Shield,
  Power,
  RefreshCw,
  Ban,
  CheckCircle2,
  AlertCircle,
  X,
  ChevronLeft,
  ChevronRight,
  Clock,
  Building2
} from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import {
  ASSIGNABLE_MODULES,
  MODULE_PERMISSION_LABELS
} from '../constants/adminPermissions.js';

const EMAIL_REGEX = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;

const STATUS_BADGE_MAP = {
  pending: { label: 'Pending', bg: '#fef3c7', color: '#92400e', border: '#fde68a' },
  accepted: { label: 'Accepted', bg: '#d1fae5', color: '#065f46', border: '#a7f3d0' },
  revoked: { label: 'Revoked', bg: '#f1f5f9', color: '#475569', border: '#cbd5e1' },
  expired: { label: 'Expired', bg: '#ffedd5', color: '#9a3412', border: '#fed7aa' },
  email_failed: { label: 'Email Failed', bg: '#fee2e2', color: '#991b1b', border: '#fecaca' }
};

const formatDate = (dateValue) => {
  if (!dateValue) return '—';
  try {
    return new Date(dateValue).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return '—';
  }
};

const formatDateTime = (dateValue) => {
  if (!dateValue) return 'Never';
  try {
    return new Date(dateValue).toLocaleString();
  } catch {
    return '—';
  }
};

const SubAdminManagementTab = () => {
  const { isSuperAdmin } = useAuth();
  const [activeSection, setActiveSection] = useState('subAdmins'); // 'subAdmins' | 'invitations'
  const [banner, setBanner] = useState(null); // { type: 'success' | 'error', text: string }

  // Dynamic Colleges state (fetched via GET /api/colleges)
  const [colleges, setColleges] = useState([]);
  const [isCollegesLoading, setIsCollegesLoading] = useState(false);
  const [collegesError, setCollegesError] = useState('');

  // Sub-Admins state
  const [subAdmins, setSubAdmins] = useState([]);
  const [isSubAdminsLoading, setIsSubAdminsLoading] = useState(true);
  const [subAdminSearchInput, setSubAdminSearchInput] = useState('');
  const [subAdminSearch, setSubAdminSearch] = useState('');
  const [subAdminStatusFilter, setSubAdminStatusFilter] = useState('all');
  const [subAdminCollegeFilter, setSubAdminCollegeFilter] = useState('all');
  const [subAdminPage, setSubAdminPage] = useState(1);
  const [subAdminPagination, setSubAdminPagination] = useState({ total: 0, page: 1, limit: 10, pages: 1 });

  // Invitations state
  const [invitations, setInvitations] = useState([]);
  const [isInvitationsLoading, setIsInvitationsLoading] = useState(false);
  const [inviteSearchInput, setInviteSearchInput] = useState('');
  const [inviteSearch, setInviteSearch] = useState('');
  const [inviteStatusFilter, setInviteStatusFilter] = useState('all');
  const [invitePage, setInvitePage] = useState(1);
  const [invitePagination, setInvitePagination] = useState({ total: 0, page: 1, limit: 10, pages: 1 });

  // Invite Modal state
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [isSubmittingInvite, setIsSubmittingInvite] = useState(false);
  const [inviteFormError, setInviteFormError] = useState('');
  const [inviteForm, setInviteForm] = useState({
    name: '',
    email: '',
    phone: '',
    title: 'Sub-Admin',
    assignedCollege: '',
    permissions: []
  });

  // Sub-Admin Action Modals
  const [viewingSubAdmin, setViewingSubAdmin] = useState(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [editingSubAdmin, setEditingSubAdmin] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', phone: '', title: '' });
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');

  const [permTargetSubAdmin, setPermTargetSubAdmin] = useState(null);
  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [isSavingPerms, setIsSavingPerms] = useState(false);
  const [permError, setPermError] = useState('');

  // College Reassignment Modal
  const [collegeTargetSubAdmin, setCollegeTargetSubAdmin] = useState(null);
  const [selectedCollegeId, setSelectedCollegeId] = useState('');
  const [isConfirmingCollegeChange, setIsConfirmingCollegeChange] = useState(false);
  const [isSavingCollege, setIsSavingCollege] = useState(false);
  const [collegeChangeError, setCollegeChangeError] = useState('');

  // Confirmation Dialog state
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [isConfirmSubmitting, setIsConfirmSubmitting] = useState(false);

  // View Accepted Invitation Details Modal
  const [viewingInvitation, setViewingInvitation] = useState(null);

  const subAdminSearchTimeoutRef = useRef(null);
  const inviteSearchTimeoutRef = useRef(null);

  const showBanner = useCallback((type, text) => {
    setBanner({ type, text });
  }, []);

  useEffect(() => {
    if (!banner) return;
    const timer = setTimeout(() => setBanner(null), 6000);
    return () => clearTimeout(timer);
  }, [banner]);

  const fetchColleges = useCallback(async () => {
    setIsCollegesLoading(true);
    setCollegesError('');
    try {
      const res = await api.getColleges({ limit: 100 });
      const list = res?.data?.colleges || res?.colleges || (Array.isArray(res) ? res : []);
      setColleges(Array.isArray(list) ? list : []);
    } catch {
      setCollegesError('Unable to load colleges.');
    } finally {
      setIsCollegesLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchColleges();
  }, [fetchColleges]);

  const fetchSubAdmins = useCallback(async () => {
    setIsSubAdminsLoading(true);
    try {
      const res = await api.getSubAdmins({
        page: subAdminPage,
        limit: 10,
        search: subAdminSearch,
        status: subAdminStatusFilter,
        collegeId: subAdminCollegeFilter
      });
      setSubAdmins(res?.data?.subAdmins || []);
      setSubAdminPagination(
        res?.data?.pagination || { total: 0, page: subAdminPage, limit: 10, pages: 1 }
      );
    } catch (err) {
      showBanner('error', err.message || 'Failed to load Sub-Admins.');
    } finally {
      setIsSubAdminsLoading(false);
    }
  }, [subAdminPage, subAdminSearch, subAdminStatusFilter, subAdminCollegeFilter, showBanner]);

  const fetchInvitations = useCallback(async () => {
    setIsInvitationsLoading(true);
    try {
      const res = await api.getAdminInvitations({
        page: invitePage,
        limit: 10,
        search: inviteSearch,
        status: inviteStatusFilter
      });
      setInvitations(res?.data?.invitations || []);
      setInvitePagination(
        res?.data?.pagination || { total: 0, page: invitePage, limit: 10, pages: 1 }
      );
    } catch (err) {
      showBanner('error', err.message || 'Failed to load invitations.');
    } finally {
      setIsInvitationsLoading(false);
    }
  }, [invitePage, inviteSearch, inviteStatusFilter, showBanner]);

  useEffect(() => {
    if (activeSection === 'subAdmins') {
      fetchSubAdmins();
    } else {
      fetchInvitations();
    }
  }, [activeSection, fetchSubAdmins, fetchInvitations]);

  const handleSubAdminSearchChange = (e) => {
    const val = e.target.value;
    setSubAdminSearchInput(val);
    if (subAdminSearchTimeoutRef.current) clearTimeout(subAdminSearchTimeoutRef.current);
    subAdminSearchTimeoutRef.current = setTimeout(() => {
      setSubAdminSearch(val.trim());
      setSubAdminPage(1);
    }, 400);
  };

  const handleInviteSearchChange = (e) => {
    const val = e.target.value;
    setInviteSearchInput(val);
    if (inviteSearchTimeoutRef.current) clearTimeout(inviteSearchTimeoutRef.current);
    inviteSearchTimeoutRef.current = setTimeout(() => {
      setInviteSearch(val.trim());
      setInvitePage(1);
    }, 400);
  };

  // Invite Modal Helpers
  const openInviteModal = () => {
    setInviteForm({
      name: '',
      email: '',
      phone: '',
      title: 'Sub-Admin',
      assignedCollege: '',
      permissions: []
    });
    setInviteFormError('');
    setIsInviteModalOpen(true);
    if (colleges.length === 0 && !isCollegesLoading) {
      fetchColleges();
    }
  };

  const toggleInvitePermission = (key) => {
    setInviteForm((prev) => {
      const exists = prev.permissions.includes(key);
      return {
        ...prev,
        permissions: exists
          ? prev.permissions.filter((p) => p !== key)
          : [...prev.permissions, key]
      };
    });
  };

  const handleCreateInvitation = async (e) => {
    e.preventDefault();
    setInviteFormError('');

    const trimmedName = inviteForm.name.trim();
    const normalizedEmail = inviteForm.email.toLowerCase().trim();
    const cleanedPhone = inviteForm.phone.trim().replace(/[\s\-()]/g, '');

    if (!trimmedName) {
      setInviteFormError('Full name is required.');
      return;
    }
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      setInviteFormError('Please enter a valid email address.');
      return;
    }
    if (cleanedPhone && !/^\+?\d{10,15}$/.test(cleanedPhone)) {
      setInviteFormError('Phone number must be 10 to 15 digits.');
      return;
    }
    if (!inviteForm.assignedCollege) {
      setInviteFormError('Please select an assigned college.');
      return;
    }
    if (inviteForm.permissions.length === 0) {
      setInviteFormError('Please select at least one module permission.');
      return;
    }

    setIsSubmittingInvite(true);
    try {
      await api.createAdminInvitation({
        name: trimmedName,
        email: normalizedEmail,
        phone: cleanedPhone,
        title: inviteForm.title.trim() || 'Sub-Admin',
        assignedCollege: inviteForm.assignedCollege,
        permissions: inviteForm.permissions
      });
      setIsInviteModalOpen(false);
      setActiveSection('invitations');
      setInvitePage(1);
      fetchInvitations();
      showBanner('success', `Invitation email sent successfully to ${normalizedEmail}.`);
    } catch (err) {
      setInviteFormError(err.message || 'Failed to send invitation.');
      if (err.status === 502) {
        setActiveSection('invitations');
        fetchInvitations();
      }
    } finally {
      setIsSubmittingInvite(false);
    }
  };

  // Sub-Admin Actions
  const handleViewSubAdmin = async (id) => {
    setIsLoadingDetails(true);
    setViewingSubAdmin({ loading: true });
    try {
      const res = await api.getSubAdminById(id);
      setViewingSubAdmin(res?.data?.subAdmin || null);
    } catch (err) {
      setViewingSubAdmin(null);
      showBanner('error', err.message || 'Failed to load Sub-Admin details.');
    } finally {
      setIsLoadingDetails(false);
    }
  };

  const openEditModal = (subAdmin) => {
    setEditingSubAdmin(subAdmin);
    setEditForm({
      name: subAdmin.name || '',
      phone: subAdmin.phone || '',
      title: subAdmin.title || 'Sub-Admin'
    });
    setEditError('');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setEditError('');

    if (!editForm.name.trim()) {
      setEditError('Name is required.');
      return;
    }
    const cleanedPhone = editForm.phone.trim().replace(/[\s\-()]/g, '');
    if (cleanedPhone && !/^\+?\d{10,15}$/.test(cleanedPhone)) {
      setEditError('Phone number must be 10 to 15 digits.');
      return;
    }

    setIsSavingEdit(true);
    try {
      await api.updateSubAdmin(editingSubAdmin.id, {
        name: editForm.name.trim(),
        phone: cleanedPhone,
        title: editForm.title.trim() || 'Sub-Admin'
      });
      setEditingSubAdmin(null);
      fetchSubAdmins();
      showBanner('success', 'Sub-Admin details updated successfully.');
    } catch (err) {
      setEditError(err.message || 'Failed to update Sub-Admin.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const openPermissionsModal = (subAdmin) => {
    setPermTargetSubAdmin(subAdmin);
    const assignableKeys = new Set(ASSIGNABLE_MODULES.map((m) => m.key));
    setSelectedPermissions(
      (subAdmin.permissions || []).filter((p) => assignableKeys.has(p))
    );
    setPermError('');
  };

  const toggleEditPermission = (key) => {
    setSelectedPermissions((prev) =>
      prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key]
    );
  };

  const handleSavePermissions = async (e) => {
    e.preventDefault();
    setPermError('');
    setIsSavingPerms(true);
    try {
      const res = await api.updateSubAdminPermissions(
        permTargetSubAdmin.id,
        selectedPermissions
      );
      setPermTargetSubAdmin(null);
      fetchSubAdmins();
      if (viewingSubAdmin && viewingSubAdmin.id === permTargetSubAdmin.id && res?.data?.subAdmin) {
        setViewingSubAdmin(res.data.subAdmin);
      }
      showBanner('success', 'Sub-Admin module permissions updated successfully.');
    } catch (err) {
      setPermError(err.message || 'Failed to update permissions.');
    } finally {
      setIsSavingPerms(false);
    }
  };

  const openChangeCollegeModal = (subAdmin) => {
    setCollegeTargetSubAdmin(subAdmin);
    setSelectedCollegeId(subAdmin.assignedCollege?.id || '');
    setIsConfirmingCollegeChange(false);
    setCollegeChangeError('');
    if (colleges.length === 0 && !isCollegesLoading) {
      fetchColleges();
    }
  };

  const handleSaveCollegeChange = async () => {
    if (!collegeTargetSubAdmin) return;
    if (!selectedCollegeId) {
      setCollegeChangeError('Please select a college.');
      return;
    }

    setCollegeChangeError('');
    setIsSavingCollege(true);
    try {
      const res = await api.updateSubAdminCollege(collegeTargetSubAdmin.id, selectedCollegeId);
      setCollegeTargetSubAdmin(null);
      setIsConfirmingCollegeChange(false);
      fetchSubAdmins();
      if (viewingSubAdmin && viewingSubAdmin.id === collegeTargetSubAdmin.id && res?.data?.subAdmin) {
        setViewingSubAdmin(res.data.subAdmin);
      }
      showBanner('success', 'Sub-Admin assigned college updated successfully.');
    } catch (err) {
      setCollegeChangeError(err.message || 'Failed to update assigned college.');
      setIsConfirmingCollegeChange(false);
    } finally {
      setIsSavingCollege(false);
    }
  };

  const requestStatusChange = (subAdmin) => {
    const nextStatus = subAdmin.isActive ? 'inactive' : 'active';
    setConfirmDialog({
      type: 'status',
      title: subAdmin.isActive ? 'Deactivate Sub-Admin?' : 'Activate Sub-Admin?',
      message: subAdmin.isActive
        ? `Deactivating ${subAdmin.name} (${subAdmin.email}) will immediately block their portal login and API access.`
        : `Activating ${subAdmin.name} (${subAdmin.email}) will restore their portal login and assigned module access.`,
      confirmLabel: subAdmin.isActive ? 'Deactivate' : 'Activate',
      danger: subAdmin.isActive,
      onConfirm: async () => {
        await api.updateSubAdminStatus(subAdmin.id, nextStatus);
        fetchSubAdmins();
        showBanner(
          'success',
          `Sub-Admin account ${nextStatus === 'active' ? 'activated' : 'deactivated'} successfully.`
        );
      }
    });
  };

  const requestResendInvitation = (inv) => {
    setConfirmDialog({
      type: 'resend',
      title: 'Resend Sub-Admin Invitation?',
      message: `A new invitation link will be emailed to ${inv.email}. The previous invitation link will become invalid immediately, and the new invitation will have a fresh 24-hour expiry period.`,
      confirmLabel: 'Resend Invitation',
      danger: false,
      onConfirm: async () => {
        await api.resendAdminInvitation(inv.id);
        fetchInvitations();
        showBanner('success', `A new invitation email was sent to ${inv.email}.`);
      }
    });
  };

  const requestRevokeInvitation = (inv) => {
    setConfirmDialog({
      type: 'revoke',
      title: 'Revoke Invitation?',
      message: `Revoking the invitation for ${inv.email} will permanently invalidate their invitation link.`,
      confirmLabel: 'Revoke Invitation',
      danger: true,
      onConfirm: async () => {
        await api.revokeAdminInvitation(inv.id);
        fetchInvitations();
        showBanner('success', `Invitation for ${inv.email} has been revoked.`);
      }
    });
  };

  const executeConfirmAction = async () => {
    if (!confirmDialog) return;
    setIsConfirmSubmitting(true);
    try {
      await confirmDialog.onConfirm();
      setConfirmDialog(null);
    } catch (err) {
      showBanner('error', err.message || 'Action failed.');
      setConfirmDialog(null);
      if (activeSection === 'invitations') fetchInvitations();
    } finally {
      setIsConfirmSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Header Row */}
      <div
        className="admin-card"
        style={{
          padding: '1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem'
        }}
      >
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.25rem' }}>
            Sub-Admin Management
          </h2>
          <p style={{ fontSize: '0.85rem', color: '#64748b' }}>
            Invite delegated administrators, assign module permissions, and manage active Sub-Admin accounts.
          </p>
        </div>

        <button
          type="button"
          onClick={openInviteModal}
          style={{
            backgroundColor: '#2563eb',
            color: '#ffffff',
            border: 'none',
            borderRadius: '10px',
            padding: '0.65rem 1.15rem',
            fontSize: '0.86rem',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            boxShadow: '0 4px 12px rgba(37, 99, 235, 0.25)'
          }}
        >
          <UserPlus size={17} />
          Add Sub-Admin
        </button>
      </div>

      {/* Feedback Banner */}
      {banner && (
        <div
          style={{
            padding: '0.85rem 1.15rem',
            borderRadius: '10px',
            backgroundColor: banner.type === 'success' ? '#ecfdf5' : '#fef2f2',
            border: `1px solid ${banner.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
            color: banner.type === 'success' ? '#065f46' : '#b91c1c',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            fontSize: '0.86rem',
            fontWeight: 500
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {banner.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            <span>{banner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Section Switcher: Sub-Admins vs Invitations */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setActiveSection('subAdmins')}
          style={{
            padding: '0.6rem 1.15rem',
            borderRadius: '10px',
            border: activeSection === 'subAdmins' ? '1px solid #2563eb' : '1px solid #e2e8f0',
            backgroundColor: activeSection === 'subAdmins' ? '#2563eb' : '#ffffff',
            color: activeSection === 'subAdmins' ? '#ffffff' : '#475569',
            fontSize: '0.85rem',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem'
          }}
        >
          <Users size={16} />
          Sub-Admins
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('invitations')}
          style={{
            padding: '0.6rem 1.15rem',
            borderRadius: '10px',
            border: activeSection === 'invitations' ? '1px solid #2563eb' : '1px solid #e2e8f0',
            backgroundColor: activeSection === 'invitations' ? '#2563eb' : '#ffffff',
            color: activeSection === 'invitations' ? '#ffffff' : '#475569',
            fontSize: '0.85rem',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem'
          }}
        >
          <Mail size={16} />
          Invitations
        </button>
      </div>

      {/* SECTION A: SUB-ADMINS */}
      {activeSection === 'subAdmins' && (
        <div className="admin-card" style={{ padding: '1.5rem' }}>
          {/* Search & Filter */}
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
            <div style={{ position: 'relative', flex: '1 1 260px' }}>
              <Search
                size={16}
                color="#94a3b8"
                style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                type="text"
                placeholder="Search by name, email, or phone..."
                value={subAdminSearchInput}
                onChange={handleSubAdminSearchChange}
                style={{
                  width: '100%',
                  padding: '0.58rem 0.85rem 0.58rem 2.35rem',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                  outline: 'none'
                }}
              />
            </div>

            <select
              value={subAdminStatusFilter}
              onChange={(e) => {
                setSubAdminStatusFilter(e.target.value);
                setSubAdminPage(1);
              }}
              style={{
                padding: '0.58rem 0.85rem',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                fontSize: '0.85rem',
                backgroundColor: '#ffffff',
                outline: 'none'
              }}
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            <select
              value={subAdminCollegeFilter}
              onChange={(e) => {
                setSubAdminCollegeFilter(e.target.value);
                setSubAdminPage(1);
              }}
              aria-label="Filter Sub-Admins by College"
              style={{
                padding: '0.58rem 0.85rem',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                fontSize: '0.85rem',
                backgroundColor: '#ffffff',
                outline: 'none',
                maxWidth: '240px'
              }}
            >
              <option value="all">All Colleges</option>
              {colleges.map((col) => (
                <option key={col._id} value={col._id}>
                  {col.name}
                </option>
              ))}
            </select>
          </div>

          {/* Sub-Admins Table */}
          {isSubAdminsLoading ? (
            <div style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b', fontSize: '0.9rem' }}>
              Loading Sub-Admins...
            </div>
          ) : subAdmins.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.75rem 1rem', color: '#64748b' }}>
              <Users size={34} color="#94a3b8" style={{ margin: '0 auto 0.65rem' }} />
              <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: '0.25rem' }}>
                {subAdminSearch || subAdminStatusFilter !== 'all' || subAdminCollegeFilter !== 'all'
                  ? 'No matching Sub-Admins found'
                  : 'No Sub-Admins yet'}
              </div>
              <p style={{ fontSize: '0.84rem', margin: 0 }}>
                {subAdminSearch || subAdminStatusFilter !== 'all' || subAdminCollegeFilter !== 'all'
                  ? 'Try adjusting your search query, status, or college filter.'
                  : 'Click "Add Sub-Admin" to invite a new administrator.'}
              </p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b', fontSize: '0.78rem' }}>
                    <th style={{ padding: '0.75rem 0.6rem' }}>Name</th>
                    <th style={{ padding: '0.75rem 0.6rem' }}>Email</th>
                    <th style={{ padding: '0.75rem 0.6rem' }}>Phone</th>
                    <th style={{ padding: '0.75rem 0.6rem' }}>Designation</th>
                    <th style={{ padding: '0.75rem 0.6rem' }}>Assigned College</th>
                    <th style={{ padding: '0.75rem 0.6rem' }}>Status</th>
                    <th style={{ padding: '0.75rem 0.6rem' }}>Created Date</th>
                    <th style={{ padding: '0.75rem 0.6rem', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {subAdmins.map((sa) => (
                    <tr key={sa.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '0.8rem 0.6rem', fontWeight: 600, color: '#0f172a' }}>{sa.name}</td>
                      <td style={{ padding: '0.8rem 0.6rem', color: '#334155' }}>{sa.email}</td>
                      <td style={{ padding: '0.8rem 0.6rem', color: '#475569' }}>{sa.phone || '—'}</td>
                      <td style={{ padding: '0.8rem 0.6rem', color: '#475569' }}>{sa.title || 'Sub-Admin'}</td>
                      <td style={{ padding: '0.8rem 0.6rem', color: sa.assignedCollege?.name ? '#0f172a' : '#94a3b8', fontWeight: sa.assignedCollege?.name ? 500 : 400 }}>
                        {sa.assignedCollege?.name || 'Not assigned'}
                      </td>
                      <td style={{ padding: '0.8rem 0.6rem' }}>
                        <span
                          style={{
                            fontSize: '0.74rem',
                            fontWeight: 600,
                            padding: '0.2rem 0.6rem',
                            borderRadius: '9999px',
                            backgroundColor: sa.isActive ? '#d1fae5' : '#fee2e2',
                            color: sa.isActive ? '#065f46' : '#991b1b'
                          }}
                        >
                          {sa.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td style={{ padding: '0.8rem 0.6rem', color: '#64748b' }}>{formatDate(sa.createdAt)}</td>
                      <td style={{ padding: '0.8rem 0.6rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => handleViewSubAdmin(sa.id)}
                            title="View Details"
                            style={{
                              padding: '0.35rem 0.55rem',
                              borderRadius: '6px',
                              border: '1px solid #e2e8f0',
                              backgroundColor: '#ffffff',
                              color: '#334155',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.25rem',
                              fontSize: '0.76rem',
                              fontWeight: 600
                            }}
                          >
                            <Eye size={13} />
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(sa)}
                            title="Edit Details"
                            style={{
                              padding: '0.35rem 0.55rem',
                              borderRadius: '6px',
                              border: '1px solid #e2e8f0',
                              backgroundColor: '#ffffff',
                              color: '#2563eb',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.25rem',
                              fontSize: '0.76rem',
                              fontWeight: 600
                            }}
                          >
                            <Edit2 size={13} />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => openPermissionsModal(sa)}
                            title="Manage Permissions"
                            style={{
                              padding: '0.35rem 0.55rem',
                              borderRadius: '6px',
                              border: '1px solid #bfdbfe',
                              backgroundColor: '#eff6ff',
                              color: '#1d4ed8',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.25rem',
                              fontSize: '0.76rem',
                              fontWeight: 600
                            }}
                          >
                            <Shield size={13} />
                            Permissions
                          </button>
                          <button
                            type="button"
                            onClick={() => requestStatusChange(sa)}
                            title={sa.isActive ? 'Deactivate' : 'Activate'}
                            style={{
                              padding: '0.35rem 0.55rem',
                              borderRadius: '6px',
                              border: `1px solid ${sa.isActive ? '#fecaca' : '#a7f3d0'}`,
                              backgroundColor: sa.isActive ? '#fef2f2' : '#ecfdf5',
                              color: sa.isActive ? '#b91c1c' : '#065f46',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.25rem',
                              fontSize: '0.76rem',
                              fontWeight: 600
                            }}
                          >
                            <Power size={13} />
                            {sa.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {subAdminPagination.pages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
              <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                Showing page {subAdminPagination.page} of {subAdminPagination.pages} ({subAdminPagination.total} total)
              </span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  disabled={subAdminPage <= 1}
                  onClick={() => setSubAdminPage((p) => Math.max(1, p - 1))}
                  style={{
                    padding: '0.4rem 0.75rem',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    cursor: subAdminPage <= 1 ? 'not-allowed' : 'pointer',
                    opacity: subAdminPage <= 1 ? 0.5 : 1,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    fontSize: '0.8rem'
                  }}
                >
                  <ChevronLeft size={14} /> Prev
                </button>
                <button
                  type="button"
                  disabled={subAdminPage >= subAdminPagination.pages}
                  onClick={() => setSubAdminPage((p) => p + 1)}
                  style={{
                    padding: '0.4rem 0.75rem',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    cursor: subAdminPage >= subAdminPagination.pages ? 'not-allowed' : 'pointer',
                    opacity: subAdminPage >= subAdminPagination.pages ? 0.5 : 1,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    fontSize: '0.8rem'
                  }}
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION B: INVITATIONS */}
      {activeSection === 'invitations' && (
        <div className="admin-card" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
            <div style={{ position: 'relative', flex: '1 1 260px' }}>
              <Search
                size={16}
                color="#94a3b8"
                style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                type="text"
                placeholder="Search invitations by name or email..."
                value={inviteSearchInput}
                onChange={handleInviteSearchChange}
                style={{
                  width: '100%',
                  padding: '0.58rem 0.85rem 0.58rem 2.35rem',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                  outline: 'none'
                }}
              />
            </div>

            <select
              value={inviteStatusFilter}
              onChange={(e) => {
                setInviteStatusFilter(e.target.value);
                setInvitePage(1);
              }}
              style={{
                padding: '0.58rem 0.85rem',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                fontSize: '0.85rem',
                backgroundColor: '#ffffff',
                outline: 'none'
              }}
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="accepted">Accepted</option>
              <option value="revoked">Revoked</option>
              <option value="expired">Expired</option>
              <option value="email_failed">Email Failed</option>
            </select>
          </div>

          {isInvitationsLoading ? (
            <div style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b', fontSize: '0.9rem' }}>
              Loading invitations...
            </div>
          ) : invitations.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.75rem 1rem', color: '#64748b' }}>
              <Mail size={34} color="#94a3b8" style={{ margin: '0 auto 0.65rem' }} />
              <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: '0.25rem' }}>
                {inviteSearch || inviteStatusFilter !== 'all'
                  ? 'No matching invitations found'
                  : 'No invitations sent yet'}
              </div>
              <p style={{ fontSize: '0.84rem', margin: 0 }}>
                {inviteSearch || inviteStatusFilter !== 'all'
                  ? 'Try adjusting your search or status filter.'
                  : 'Send an invitation using the "Add Sub-Admin" button.'}
              </p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b', fontSize: '0.78rem' }}>
                    <th style={{ padding: '0.75rem 0.6rem' }}>Name</th>
                    <th style={{ padding: '0.75rem 0.6rem' }}>Email</th>
                    <th style={{ padding: '0.75rem 0.6rem' }}>Designation</th>
                    <th style={{ padding: '0.75rem 0.6rem' }}>Assigned College</th>
                    <th style={{ padding: '0.75rem 0.6rem' }}>Assigned Modules</th>
                    <th style={{ padding: '0.75rem 0.6rem' }}>Invited</th>
                    <th style={{ padding: '0.75rem 0.6rem' }}>Expires</th>
                    <th style={{ padding: '0.75rem 0.6rem' }}>Status</th>
                    <th style={{ padding: '0.75rem 0.6rem', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {invitations.map((inv) => {
                    const badge = STATUS_BADGE_MAP[inv.status] || STATUS_BADGE_MAP.pending;
                    return (
                      <tr key={inv.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '0.8rem 0.6rem', fontWeight: 600, color: '#0f172a' }}>{inv.name}</td>
                        <td style={{ padding: '0.8rem 0.6rem', color: '#334155' }}>{inv.email}</td>
                        <td style={{ padding: '0.8rem 0.6rem', color: '#475569' }}>{inv.title || 'Sub-Admin'}</td>
                        <td style={{ padding: '0.8rem 0.6rem', color: inv.assignedCollege?.name ? '#0f172a' : '#94a3b8', fontWeight: inv.assignedCollege?.name ? 500 : 400 }}>
                          {inv.assignedCollege?.name || 'College unavailable'}
                        </td>
                        <td style={{ padding: '0.8rem 0.6rem' }}>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', maxWidth: '240px' }}>
                            {(inv.permissions || []).slice(0, 3).map((p) => (
                              <span
                                key={p}
                                style={{
                                  fontSize: '0.7rem',
                                  fontWeight: 600,
                                  padding: '0.12rem 0.45rem',
                                  borderRadius: '6px',
                                  backgroundColor: '#eff6ff',
                                  color: '#1d4ed8'
                                }}
                              >
                                {MODULE_PERMISSION_LABELS[p] || p}
                              </span>
                            ))}
                            {(inv.permissions || []).length > 3 && (
                              <span style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>
                                +{inv.permissions.length - 3} more
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: '0.8rem 0.6rem', color: '#64748b' }}>{formatDate(inv.invitedAt)}</td>
                        <td style={{ padding: '0.8rem 0.6rem', color: '#64748b' }}>{formatDate(inv.expiresAt)}</td>
                        <td style={{ padding: '0.8rem 0.6rem' }}>
                          <span
                            style={{
                              fontSize: '0.72rem',
                              fontWeight: 600,
                              padding: '0.2rem 0.55rem',
                              borderRadius: '9999px',
                              backgroundColor: badge.bg,
                              color: badge.color,
                              border: `1px solid ${badge.border}`,
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td style={{ padding: '0.8rem 0.6rem' }}>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.4rem', flexWrap: 'wrap' }}>
                            {(inv.status === 'pending' || inv.status === 'email_failed' || inv.status === 'expired') && (
                              <button
                                type="button"
                                onClick={() => requestResendInvitation(inv)}
                                style={{
                                  padding: '0.35rem 0.6rem',
                                  borderRadius: '6px',
                                  border: '1px solid #bfdbfe',
                                  backgroundColor: '#eff6ff',
                                  color: '#1d4ed8',
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.25rem',
                                  fontSize: '0.76rem',
                                  fontWeight: 600
                                }}
                              >
                                <RefreshCw size={12} />
                                Resend
                              </button>
                            )}
                            {(inv.status === 'pending' || inv.status === 'email_failed' || inv.status === 'expired') && (
                              <button
                                type="button"
                                onClick={() => requestRevokeInvitation(inv)}
                                style={{
                                  padding: '0.35rem 0.6rem',
                                  borderRadius: '6px',
                                  border: '1px solid #fecaca',
                                  backgroundColor: '#fef2f2',
                                  color: '#b91c1c',
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.25rem',
                                  fontSize: '0.76rem',
                                  fontWeight: 600
                                }}
                              >
                                <Ban size={12} />
                                Revoke
                              </button>
                            )}
                            {inv.status === 'accepted' && (
                              <button
                                type="button"
                                onClick={() => setViewingInvitation(inv)}
                                style={{
                                  padding: '0.35rem 0.6rem',
                                  borderRadius: '6px',
                                  border: '1px solid #e2e8f0',
                                  backgroundColor: '#ffffff',
                                  color: '#334155',
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.25rem',
                                  fontSize: '0.76rem',
                                  fontWeight: 600
                                }}
                              >
                                <Eye size={12} />
                                Details
                              </button>
                            )}
                            {inv.status === 'revoked' && (
                              <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Revoked</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {invitePagination.pages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
              <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                Showing page {invitePagination.page} of {invitePagination.pages} ({invitePagination.total} total)
              </span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  disabled={invitePage <= 1}
                  onClick={() => setInvitePage((p) => Math.max(1, p - 1))}
                  style={{
                    padding: '0.4rem 0.75rem',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    cursor: invitePage <= 1 ? 'not-allowed' : 'pointer',
                    opacity: invitePage <= 1 ? 0.5 : 1,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    fontSize: '0.8rem'
                  }}
                >
                  <ChevronLeft size={14} /> Prev
                </button>
                <button
                  type="button"
                  disabled={invitePage >= invitePagination.pages}
                  onClick={() => setInvitePage((p) => p + 1)}
                  style={{
                    padding: '0.4rem 0.75rem',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    cursor: invitePage >= invitePagination.pages ? 'not-allowed' : 'pointer',
                    opacity: invitePage >= invitePagination.pages ? 0.5 : 1,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    fontSize: '0.8rem'
                  }}
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL: ADD SUB-ADMIN (CREATE INVITATION) */}
      {isInviteModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
            overflowY: 'auto'
          }}
        >
          <div
            className="admin-card disha-modal-dialog"
            style={{ maxWidth: '580px', width: '100%', padding: '1.75rem', maxHeight: '90vh', overflowY: 'auto' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>Invite Sub-Admin</h3>
                <p style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  Send an email invitation so the Sub-Admin can set up their password.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !isSubmittingInvite && setIsInviteModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            {inviteFormError && (
              <div
                style={{
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  backgroundColor: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#b91c1c',
                  fontSize: '0.83rem',
                  marginBottom: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{inviteFormError}</span>
              </div>
            )}

            <form onSubmit={handleCreateInvitation} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Full Name <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Aisha Rahman"
                  value={inviteForm.name}
                  onChange={(e) => setInviteForm({ ...inviteForm, name: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem 0.85rem', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.86rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    Email Address <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="aisha@example.com"
                    value={inviteForm.email}
                    onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.86rem' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    placeholder="e.g. 9876543210"
                    value={inviteForm.phone}
                    onChange={(e) => setInviteForm({ ...inviteForm, phone: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.86rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Designation / Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Course Manager"
                  value={inviteForm.title}
                  onChange={(e) => setInviteForm({ ...inviteForm, title: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem 0.85rem', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.86rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Assigned College <span style={{ color: '#ef4444' }}>*</span>
                </label>
                {isCollegesLoading ? (
                  <div style={{ padding: '0.6rem 0.85rem', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem', color: '#64748b', backgroundColor: '#f8fafc' }}>
                    Loading colleges...
                  </div>
                ) : collegesError ? (
                  <div style={{ padding: '0.6rem 0.85rem', border: '1px solid #fecaca', borderRadius: '8px', fontSize: '0.84rem', color: '#b91c1c', backgroundColor: '#fef2f2', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Unable to load colleges.</span>
                    <button
                      type="button"
                      onClick={fetchColleges}
                      style={{ background: 'none', border: 'none', color: '#2563eb', fontWeight: 600, cursor: 'pointer', fontSize: '0.8rem' }}
                    >
                      Retry
                    </button>
                  </div>
                ) : colleges.length === 0 ? (
                  <div style={{ padding: '0.6rem 0.85rem', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem', color: '#64748b', backgroundColor: '#f8fafc' }}>
                    No colleges available.
                  </div>
                ) : (
                  <select
                    required
                    value={inviteForm.assignedCollege}
                    onChange={(e) => setInviteForm({ ...inviteForm, assignedCollege: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.86rem', backgroundColor: '#ffffff' }}
                  >
                    <option value="">Select a college...</option>
                    {colleges.map((col) => {
                      const loc = [col.district, col.state].filter(Boolean).join(', ');
                      return (
                        <option key={col._id} value={col._id}>
                          {col.name}{loc ? ` (${loc})` : ''}
                        </option>
                      );
                    })}
                  </select>
                )}
              </div>

              {/* Assignable Module Permissions */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: 600, color: '#334155' }}>
                    Module Permissions <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <div style={{ display: 'flex', gap: '0.65rem', fontSize: '0.76rem' }}>
                    <button
                      type="button"
                      onClick={() =>
                        setInviteForm((prev) => ({
                          ...prev,
                          permissions: ASSIGNABLE_MODULES.map((m) => m.key)
                        }))
                      }
                      style={{ background: 'none', border: 'none', color: '#2563eb', fontWeight: 600, cursor: 'pointer' }}
                    >
                      Select All Assignable Modules
                    </button>
                    <button
                      type="button"
                      onClick={() => setInviteForm((prev) => ({ ...prev, permissions: [] }))}
                      style={{ background: 'none', border: 'none', color: '#64748b', fontWeight: 600, cursor: 'pointer' }}
                    >
                      Clear All
                    </button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.5rem' }}>
                  {ASSIGNABLE_MODULES.map((mod) => {
                    const checked = inviteForm.permissions.includes(mod.key);
                    return (
                      <label
                        key={mod.key}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.55rem',
                          padding: '0.55rem 0.7rem',
                          borderRadius: '8px',
                          border: `1px solid ${checked ? '#2563eb' : '#e2e8f0'}`,
                          backgroundColor: checked ? '#eff6ff' : '#ffffff',
                          cursor: 'pointer',
                          fontSize: '0.82rem',
                          fontWeight: checked ? 600 : 500,
                          color: '#0f172a'
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleInvitePermission(mod.key)}
                        />
                        <span>{mod.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  disabled={isSubmittingInvite}
                  onClick={() => setIsInviteModalOpen(false)}
                  className="btn-secondary"
                  style={{ padding: '0.6rem 1rem', fontSize: '0.85rem' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingInvite || isCollegesLoading || colleges.length === 0 || !inviteForm.assignedCollege}
                  style={{
                    backgroundColor:
                      isSubmittingInvite || isCollegesLoading || colleges.length === 0 || !inviteForm.assignedCollege
                        ? '#93c5fd'
                        : '#2563eb',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '0.6rem 1.25rem',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor:
                      isSubmittingInvite || isCollegesLoading || colleges.length === 0 || !inviteForm.assignedCollege
                        ? 'not-allowed'
                        : 'pointer'
                  }}
                >
                  {isSubmittingInvite ? 'Sending Invitation...' : 'Send Invitation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: VIEW SUB-ADMIN DETAILS */}
      {viewingSubAdmin && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem'
          }}
        >
          <div className="admin-card" style={{ maxWidth: '520px', width: '100%', padding: '1.75rem', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>Sub-Admin Details</h3>
              <button
                type="button"
                onClick={() => setViewingSubAdmin(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            {isLoadingDetails ? (
              <p style={{ color: '#64748b', fontSize: '0.88rem' }}>Loading details...</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem', fontSize: '0.86rem' }}>
                <div style={{ padding: '0.9rem 1rem', borderRadius: '10px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#64748b', marginBottom: '0.55rem' }}>
                    Personal Information
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                    <div><strong>Name:</strong> {viewingSubAdmin.name}</div>
                    <div><strong>Email:</strong> {viewingSubAdmin.email}</div>
                    <div><strong>Phone:</strong> {viewingSubAdmin.phone || '—'}</div>
                  </div>
                </div>

                <div style={{ padding: '0.9rem 1rem', borderRadius: '10px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#64748b', marginBottom: '0.55rem' }}>
                    Administrative Information
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <div><strong>Designation:</strong> {viewingSubAdmin.title || 'Sub-Admin'}</div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <div>
                        <strong>Assigned College:</strong>{' '}
                        <span style={{ color: viewingSubAdmin.assignedCollege?.name ? '#0f172a' : '#94a3b8', fontWeight: 600 }}>
                          {viewingSubAdmin.assignedCollege?.name || 'Not assigned'}
                        </span>
                        {viewingSubAdmin.assignedCollege?.district && (
                          <span style={{ color: '#64748b', fontSize: '0.8rem' }}>
                            {' '}({[viewingSubAdmin.assignedCollege.district, viewingSubAdmin.assignedCollege.state].filter(Boolean).join(', ')})
                          </span>
                        )}
                      </div>
                      {isSuperAdmin && (
                        <button
                          type="button"
                          onClick={() => openChangeCollegeModal(viewingSubAdmin)}
                          style={{
                            padding: '0.32rem 0.65rem',
                            borderRadius: '6px',
                            border: '1px solid #bfdbfe',
                            backgroundColor: '#eff6ff',
                            color: '#1d4ed8',
                            fontSize: '0.76rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.3rem'
                          }}
                        >
                          <Building2 size={13} />
                          Change College
                        </button>
                      )}
                    </div>
                    <div>
                      <strong>Account Status:</strong>{' '}
                      <span style={{ color: viewingSubAdmin.isActive ? '#059669' : '#dc2626', fontWeight: 600 }}>
                        {viewingSubAdmin.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <div><strong>Created Date:</strong> {formatDateTime(viewingSubAdmin.createdAt)}</div>
                    <div><strong>Last Login:</strong> {formatDateTime(viewingSubAdmin.lastLogin)}</div>
                    <div>
                      <strong>Assigned Permissions:</strong>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.45rem' }}>
                        {(viewingSubAdmin.permissions || []).length === 0 ? (
                          <span style={{ color: '#64748b' }}>No modules assigned</span>
                        ) : (
                          viewingSubAdmin.permissions.map((p) => (
                            <span
                              key={p}
                              style={{
                                fontSize: '0.74rem',
                                fontWeight: 600,
                                padding: '0.2rem 0.55rem',
                                borderRadius: '9999px',
                                backgroundColor: '#eff6ff',
                                color: '#1d4ed8'
                              }}
                            >
                              {MODULE_PERMISSION_LABELS[p] || p}
                            </span>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: EDIT SUB-ADMIN PROFILE */}
      {editingSubAdmin && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem'
          }}
        >
          <div className="admin-card" style={{ maxWidth: '480px', width: '100%', padding: '1.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>Edit Sub-Admin Details</h3>
              <button
                type="button"
                onClick={() => !isSavingEdit && setEditingSubAdmin(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            {editError && (
              <div style={{ padding: '0.7rem', borderRadius: '8px', backgroundColor: '#fef2f2', color: '#b91c1c', fontSize: '0.83rem', marginBottom: '1rem' }}>
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                  Full Name <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem 0.85rem', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.86rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem 0.85rem', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.86rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                  Designation / Title
                </label>
                <input
                  type="text"
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem 0.85rem', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.86rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setEditingSubAdmin(null)}
                  className="btn-secondary"
                  style={{ padding: '0.6rem 1rem', fontSize: '0.85rem' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  style={{
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '0.6rem 1.25rem',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  {isSavingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: MANAGE PERMISSIONS */}
      {permTargetSubAdmin && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem'
          }}
        >
          <div className="admin-card" style={{ maxWidth: '560px', width: '100%', padding: '1.75rem', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>Manage Module Permissions</h3>
                <p style={{ fontSize: '0.82rem', color: '#64748b' }}>
                  {permTargetSubAdmin.name} ({permTargetSubAdmin.email})
                </p>
              </div>
              <button
                type="button"
                onClick={() => !isSavingPerms && setPermTargetSubAdmin(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            {permError && (
              <div style={{ padding: '0.7rem', borderRadius: '8px', backgroundColor: '#fef2f2', color: '#b91c1c', fontSize: '0.83rem', marginBottom: '1rem' }}>
                {permError}
              </div>
            )}

            <form onSubmit={handleSavePermissions}>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginBottom: '0.65rem', fontSize: '0.78rem' }}>
                <button
                  type="button"
                  onClick={() => setSelectedPermissions(ASSIGNABLE_MODULES.map((m) => m.key))}
                  style={{ background: 'none', border: 'none', color: '#2563eb', fontWeight: 600, cursor: 'pointer' }}
                >
                  Select All Assignable Modules
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPermissions([])}
                  style={{ background: 'none', border: 'none', color: '#64748b', fontWeight: 600, cursor: 'pointer' }}
                >
                  Clear All
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.5rem', marginBottom: '1.25rem' }}>
                {ASSIGNABLE_MODULES.map((mod) => {
                  const checked = selectedPermissions.includes(mod.key);
                  return (
                    <label
                      key={mod.key}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.55rem',
                        padding: '0.55rem 0.7rem',
                        borderRadius: '8px',
                        border: `1px solid ${checked ? '#2563eb' : '#e2e8f0'}`,
                        backgroundColor: checked ? '#eff6ff' : '#ffffff',
                        cursor: 'pointer',
                        fontSize: '0.82rem',
                        fontWeight: checked ? 600 : 500
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleEditPermission(mod.key)}
                      />
                      <span>{mod.label}</span>
                    </label>
                  );
                })}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setPermTargetSubAdmin(null)}
                  className="btn-secondary"
                  style={{ padding: '0.6rem 1rem', fontSize: '0.85rem' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingPerms}
                  style={{
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '0.6rem 1.25rem',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  {isSavingPerms ? 'Updating...' : 'Save Permissions'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: VIEW ACCEPTED INVITATION DETAILS */}
      {viewingInvitation && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem'
          }}
        >
          <div className="admin-card" style={{ maxWidth: '460px', width: '100%', padding: '1.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>Accepted Invitation Details</h3>
              <button
                type="button"
                onClick={() => setViewingInvitation(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.85rem' }}>
              <div><strong>Name:</strong> {viewingInvitation.name}</div>
              <div><strong>Email:</strong> {viewingInvitation.email}</div>
              <div><strong>Designation:</strong> {viewingInvitation.title || 'Sub-Admin'}</div>
              <div><strong>Assigned College:</strong> {viewingInvitation.assignedCollege?.name || 'College unavailable'}</div>
              <div><strong>Invited At:</strong> {formatDateTime(viewingInvitation.invitedAt)}</div>
              <div><strong>Accepted At:</strong> {formatDateTime(viewingInvitation.acceptedAt)}</div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CHANGE ASSIGNED COLLEGE (SUPER ADMIN ONLY) */}
      {collegeTargetSubAdmin && isSuperAdmin && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1050,
            padding: '1rem'
          }}
        >
          <div className="admin-card" style={{ maxWidth: '480px', width: '100%', padding: '1.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>Change Assigned College</h3>
                <p style={{ fontSize: '0.82rem', color: '#64748b' }}>
                  {collegeTargetSubAdmin.name} ({collegeTargetSubAdmin.email})
                </p>
              </div>
              <button
                type="button"
                onClick={() => !isSavingCollege && setCollegeTargetSubAdmin(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            {collegeChangeError && (
              <div style={{ padding: '0.7rem', borderRadius: '8px', backgroundColor: '#fef2f2', color: '#b91c1c', fontSize: '0.83rem', marginBottom: '1rem' }}>
                {collegeChangeError}
              </div>
            )}

            <div style={{ padding: '0.75rem 0.9rem', borderRadius: '8px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', marginBottom: '1rem', fontSize: '0.83rem' }}>
              <span style={{ color: '#64748b' }}>Current Assigned College:</span>{' '}
              <strong style={{ color: '#0f172a' }}>
                {collegeTargetSubAdmin.assignedCollege?.name || 'Not assigned'}
              </strong>
            </div>

            <div style={{ marginBottom: '1.15rem' }}>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                Select New College <span style={{ color: '#ef4444' }}>*</span>
              </label>
              {isCollegesLoading ? (
                <div style={{ padding: '0.6rem 0.85rem', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem', color: '#64748b' }}>
                  Loading colleges...
                </div>
              ) : collegesError ? (
                <div style={{ padding: '0.6rem 0.85rem', border: '1px solid #fecaca', borderRadius: '8px', fontSize: '0.84rem', color: '#b91c1c' }}>
                  Unable to load colleges.
                </div>
              ) : colleges.length === 0 ? (
                <div style={{ padding: '0.6rem 0.85rem', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem', color: '#64748b' }}>
                  No colleges available.
                </div>
              ) : (
                <select
                  value={selectedCollegeId}
                  onChange={(e) => {
                    setSelectedCollegeId(e.target.value);
                    setIsConfirmingCollegeChange(false);
                  }}
                  style={{ width: '100%', padding: '0.6rem 0.85rem', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.86rem', backgroundColor: '#ffffff' }}
                >
                  <option value="">Select a college...</option>
                  {colleges.map((col) => {
                    const loc = [col.district, col.state].filter(Boolean).join(', ');
                    return (
                      <option key={col._id} value={col._id}>
                        {col.name}{loc ? ` (${loc})` : ''}
                      </option>
                    );
                  })}
                </select>
              )}
            </div>

            {isConfirmingCollegeChange && (
              <div style={{ padding: '0.8rem 0.95rem', borderRadius: '8px', backgroundColor: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', fontSize: '0.82rem', marginBottom: '1rem' }}>
                Are you sure you want to reassign <strong>{collegeTargetSubAdmin.name}</strong> to{' '}
                <strong>{colleges.find((c) => c._id === selectedCollegeId)?.name || 'the selected college'}</strong>?
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                type="button"
                disabled={isSavingCollege}
                onClick={() => setCollegeTargetSubAdmin(null)}
                className="btn-secondary"
                style={{ padding: '0.6rem 1rem', fontSize: '0.85rem' }}
              >
                Cancel
              </button>
              {!isConfirmingCollegeChange ? (
                <button
                  type="button"
                  disabled={!selectedCollegeId || selectedCollegeId === (collegeTargetSubAdmin.assignedCollege?.id || '')}
                  onClick={() => setIsConfirmingCollegeChange(true)}
                  style={{
                    backgroundColor:
                      !selectedCollegeId || selectedCollegeId === (collegeTargetSubAdmin.assignedCollege?.id || '')
                        ? '#93c5fd'
                        : '#2563eb',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '0.6rem 1.25rem',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor:
                      !selectedCollegeId || selectedCollegeId === (collegeTargetSubAdmin.assignedCollege?.id || '')
                        ? 'not-allowed'
                        : 'pointer'
                  }}
                >
                  Continue
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSavingCollege}
                  onClick={handleSaveCollegeChange}
                  style={{
                    backgroundColor: isSavingCollege ? '#93c5fd' : '#2563eb',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '0.6rem 1.25rem',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: isSavingCollege ? 'not-allowed' : 'pointer'
                  }}
                >
                  {isSavingCollege ? 'Updating...' : 'Confirm Reassignment'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CONFIRMATION DIALOG */}
      {confirmDialog && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1100,
            padding: '1rem'
          }}
        >
          <div className="admin-card" style={{ maxWidth: '440px', width: '100%', padding: '1.65rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
              <Clock size={20} color={confirmDialog.danger ? '#dc2626' : '#2563eb'} />
              <h3 style={{ fontSize: '1.08rem', fontWeight: 700, color: '#0f172a' }}>{confirmDialog.title}</h3>
            </div>
            <p style={{ fontSize: '0.85rem', color: '#475569', lineHeight: 1.55, marginBottom: '1.35rem' }}>
              {confirmDialog.message}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                type="button"
                disabled={isConfirmSubmitting}
                onClick={() => setConfirmDialog(null)}
                className="btn-secondary"
                style={{ padding: '0.55rem 1rem', fontSize: '0.84rem' }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isConfirmSubmitting}
                onClick={executeConfirmAction}
                style={{
                  backgroundColor: confirmDialog.danger ? '#dc2626' : '#2563eb',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '0.55rem 1.15rem',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  cursor: isConfirmSubmitting ? 'not-allowed' : 'pointer'
                }}
              >
                {isConfirmSubmitting ? 'Processing...' : confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SubAdminManagementTab;
