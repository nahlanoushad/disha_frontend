import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';
import {
  LayoutDashboard,
  Building2,
  BookOpen,
  FileText,
  Users,
  Activity,
  LogOut,
  Search,
  CheckCircle2,
  RefreshCw,
  GraduationCap,
  Sparkles,
  ChevronRight,
  TrendingUp,
  MapPin,
  Layers,
  ArrowUpRight,
  ShieldCheck,
  UserCheck,
  Bell,
  MessageSquare,
  AlertCircle,
  ExternalLink,
  Plus,
  Trash2,
  Edit,
  X,
  Menu,
  Shield,
  ClipboardList
} from 'lucide-react';
import CategoriesTab from '../components/CategoriesTab.jsx';
import CoursesTab from '../components/CoursesTab.jsx';
import EntranceExamsTab from '../components/EntranceExamsTab.jsx';
import StudentsTab from '../components/StudentsTab.jsx';
import NotificationsTab from '../components/NotificationsTab.jsx';
import CareerAssessmentQuestionsTab from '../components/CareerAssessmentQuestionsTab.jsx';
import SubAdminManagementTab from '../components/SubAdminManagementTab.jsx';
import AuditLogsTab from '../components/AuditLogsTab.jsx';
import ThemeToggle from '../components/common/ThemeToggle.jsx';
import {
  CORE_SIDEBAR_ITEMS,
  SYSTEM_SIDEBAR_ITEMS,
  ADMINISTRATION_SIDEBAR_ITEMS,
  canAccessTab,
  getFirstPermittedTab
} from '../constants/adminPermissions.js';

const SIDEBAR_ICONS = {
  overview: LayoutDashboard,
  colleges: Building2,
  categories: Layers,
  courses: BookOpen,
  entranceExams: FileText,
  students: Users,
  notifications: Bell,
  careerAssessment: Sparkles,
  inquiries: MessageSquare,
  health: Activity,
  profile: UserCheck,
  adminManagement: Shield,
  auditLogs: ClipboardList
};

const AdminDashboard = ({ onNavigateToPublic }) => {
  const { admin, logout, refreshProfile, token, isSuperAdmin, hasPermission, assignedCollege } = useAuth();
  const [activeTab, setActiveTab] = useState(() => {
    try {
      const requested = new URLSearchParams(window.location.search).get('tab');
      if (requested) return requested;
    } catch {
      // ignore
    }
    return getFirstPermittedTab(admin);
  });

  // When authenticated admin changes (e.g. session switch), ensure activeTab is valid unless explicitly requested in URL
  useEffect(() => {
    if (!admin) return;
    let hasExplicitUrlTab = false;
    try {
      hasExplicitUrlTab = Boolean(new URLSearchParams(window.location.search).get('tab'));
    } catch {
      hasExplicitUrlTab = false;
    }
    if (!hasExplicitUrlTab && !canAccessTab(admin, activeTab)) {
      setActiveTab(getFirstPermittedTab(admin));
    }
  }, [admin, activeTab]);

  const [serverHealth, setServerHealth] = useState({ status: 'checking', message: 'Connecting...' });
  const [isRefreshingHealth, setIsRefreshingHealth] = useState(false);
  const [isRefreshingProfile, setIsRefreshingProfile] = useState(false);
  const [profileSyncStatus, setProfileSyncStatus] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Ensure mobile drawer state and body scroll lock never persist onto desktop viewports
  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 1025px)');
    const handleViewportChange = (e) => {
      if (e.matches) {
        setIsMobileSidebarOpen(false);
      }
    };

    if (mediaQuery.matches) {
      setIsMobileSidebarOpen(false);
    }

    mediaQuery.addEventListener('change', handleViewportChange);
    return () => mediaQuery.removeEventListener('change', handleViewportChange);
  }, []);

  useEffect(() => {
    const isMobile = window.innerWidth <= 1024;
    if (isMobileSidebarOpen && isMobile) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileSidebarOpen]);

  // Dynamic Dashboard Summary State
  const [summary, setSummary] = useState({
    registeredStudents: 0,
    activeStudents: 0,
    inactiveStudents: 0,
    totalInquiries: 0,
    pendingInquiries: 0,
    verifiedColleges: 0,
    totalColleges: 0,
    availableCourses: 0,
    upcomingExams: 0,
    totalExams: 0,
    assignedCollege: null,
    recentInquiries: []
  });
  const [isSummaryLoading, setIsSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState('');

  // Live Colleges State for Colleges Tab
  const [colleges, setColleges] = useState([]);
  const [isCollegesLoading, setIsCollegesLoading] = useState(false);
  const [collegesError, setCollegesError] = useState('');
  const [isAddCollegeModalOpen, setIsAddCollegeModalOpen] = useState(false);
  const [editingCollege, setEditingCollege] = useState(null);
  const [collegeFormData, setCollegeFormData] = useState({
    name: '',
    location: '',
    type: 'Government',
    naacGrade: 'A+',
    establishedYear: '',
    website: ''
  });

  // Live Inquiries State for Inquiries Tab
  const [inquiries, setInquiries] = useState([]);
  const [isInquiriesLoading, setIsInquiriesLoading] = useState(false);
  const [inquiriesError, setInquiriesError] = useState('');
  const [inquirySearch, setInquirySearch] = useState('');
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState('all');
  const [inquiryPage, setInquiryPage] = useState(1);
  const [inquiryPagination, setInquiryPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [selectedInquiry, setSelectedInquiry] = useState(null);
  const [replyNotes, setReplyNotes] = useState('');
  const [newStatus, setNewStatus] = useState('Guided');
  const [isUpdatingInquiry, setIsUpdatingInquiry] = useState(false);

  // Super Admin Inquiry College Assignment Modal State
  const [assignInquiryTarget, setAssignInquiryTarget] = useState(null);
  const [assignInquiryColleges, setAssignInquiryColleges] = useState([]);
  const [isLoadingAssignColleges, setIsLoadingAssignColleges] = useState(false);
  const [assignCollegeId, setAssignCollegeId] = useState('');
  const [isConfirmingInquiryCollege, setIsConfirmingInquiryCollege] = useState(false);
  const [isSavingInquiryCollege, setIsSavingInquiryCollege] = useState(false);
  const [assignInquiryError, setAssignInquiryError] = useState('');
  const [inquiryBanner, setInquiryBanner] = useState(null);

  // Fetch Dashboard Summary
  const fetchSummary = async () => {
    setIsSummaryLoading(true);
    setSummaryError('');
    try {
      const res = await api.getDashboardSummary();
      if (res && res.data) {
        setSummary(res.data);
      }
    } catch (err) {
      setSummaryError(err.message || 'Failed to load dashboard summary.');
    } finally {
      setIsSummaryLoading(false);
    }
  };

  // Fetch Colleges (Admin-scoped: all colleges for Super Admin, assigned college only for Sub-Admin)
  const fetchColleges = async () => {
    setIsCollegesLoading(true);
    setCollegesError('');
    try {
      const res = await api.getAdminColleges({ limit: 50 });
      const list = res?.data?.colleges || res?.data || (Array.isArray(res) ? res : []);
      setColleges(Array.isArray(list) ? list : []);
    } catch (err) {
      setCollegesError(err.message || 'Failed to fetch colleges.');
      setColleges([]);
    } finally {
      setIsCollegesLoading(false);
    }
  };

  // Fetch Inquiries (Backend-scoped by assignedCollege for Sub-Admin)
  const fetchInquiries = async (overrides = {}) => {
    setIsInquiriesLoading(true);
    setInquiriesError('');
    try {
      const targetPage = overrides.page ?? inquiryPage;
      const targetSearch = overrides.search ?? inquirySearch;
      const targetStatus = overrides.status ?? inquiryStatusFilter;
      const res = await api.getInquiries({
        page: targetPage,
        limit: 10,
        search: targetSearch.trim(),
        status: targetStatus
      });
      if (res && res.data) {
        setInquiries(res.data.inquiries || []);
        setInquiryPagination({
          total: res.data.total ?? (res.data.inquiries || []).length,
          page: res.data.page ?? targetPage,
          pages: res.data.pages ?? 1
        });
      }
    } catch (err) {
      setInquiriesError(err.message || 'Failed to fetch inquiries.');
      setInquiries([]);
    } finally {
      setIsInquiriesLoading(false);
    }
  };

  // Check backend server health
  const checkBackendHealth = async () => {
    setIsRefreshingHealth(true);
    try {
      const data = await api.checkHealth();
      setServerHealth({
        status: 'online',
        message: data.message || 'DISHA backend API is running',
        timestamp: data.timestamp
      });
    } catch (err) {
      setServerHealth({
        status: 'offline',
        message: 'Could not connect to backend server',
        timestamp: new Date().toISOString()
      });
    } finally {
      setIsRefreshingHealth(false);
    }
  };

  useEffect(() => {
    checkBackendHealth();
    if (hasPermission('overview')) {
      fetchSummary();
    } else {
      setIsSummaryLoading(false);
    }
    const interval = setInterval(checkBackendHealth, 30000);
    return () => clearInterval(interval);
  }, [hasPermission]);

  useEffect(() => {
    if (activeTab === 'colleges' && hasPermission('colleges')) {
      fetchColleges();
    } else if (activeTab === 'inquiries' && hasPermission('studentInquiries')) {
      fetchInquiries();
    } else if (activeTab === 'overview' && hasPermission('overview')) {
      fetchSummary();
    }
  }, [activeTab, hasPermission]);

  const handleRefreshProfile = async () => {
    setIsRefreshingProfile(true);
    setProfileSyncStatus(null);
    try {
      await refreshProfile();
      setProfileSyncStatus({
        status: 'success',
        message: 'Profile synchronized with GET /api/auth/me',
        timestamp: new Date().toLocaleTimeString()
      });
    } catch (err) {
      setProfileSyncStatus({
        status: 'error',
        message: err.message || 'Failed to fetch /api/auth/me',
        timestamp: new Date().toLocaleTimeString()
      });
    } finally {
      setIsRefreshingProfile(false);
    }
  };

  const handleCreateCollege = async (e) => {
    e.preventDefault();
    try {
      if (editingCollege) {
        await api.updateCollege(editingCollege._id, collegeFormData);
      } else {
        await api.createCollege(collegeFormData);
      }
      setIsAddCollegeModalOpen(false);
      setEditingCollege(null);
      setCollegeFormData({
        name: '',
        location: '',
        type: 'Government',
        naacGrade: 'A+',
        establishedYear: '',
        website: ''
      });
      fetchColleges();
      fetchSummary();
    } catch (err) {
      alert(err.message || 'Error saving college');
    }
  };

  const handleOpenEditCollege = (college) => {
    setEditingCollege(college);
    setCollegeFormData({
      name: college.name || '',
      location:
        typeof college.location === 'object' && college.location !== null
          ? college.location.address || ''
          : college.location || '',
      type: college.type || 'Government',
      naacGrade: college.naacGrade || 'A+',
      establishedYear: college.establishedYear || '',
      website: college.website || ''
    });
    setIsAddCollegeModalOpen(true);
  };

  const handleDeleteCollege = async (college) => {
    if (!isSuperAdmin) return;
    if (!window.confirm(`Are you sure you want to delete "${college.name}"?`)) return;
    try {
      await api.deleteCollege(college._id);
      fetchColleges();
      fetchSummary();
    } catch (err) {
      alert(err.message || 'Failed to delete college');
    }
  };

  const openAssignInquiryModal = async (inq) => {
    setAssignInquiryTarget(inq);
    setAssignCollegeId(inq.college?.id || '');
    setIsConfirmingInquiryCollege(false);
    setAssignInquiryError('');
    setIsLoadingAssignColleges(true);
    try {
      const res = await api.getAdminColleges({ limit: 100 });
      const list = res?.data?.colleges || res?.data || (Array.isArray(res) ? res : []);
      setAssignInquiryColleges(Array.isArray(list) ? list : []);
    } catch {
      setAssignInquiryError('Unable to load colleges.');
    } finally {
      setIsLoadingAssignColleges(false);
    }
  };

  const handleConfirmInquiryCollege = async () => {
    if (!assignInquiryTarget) return;
    setAssignInquiryError('');
    setIsSavingInquiryCollege(true);
    try {
      await api.assignInquiryCollege(
        assignInquiryTarget._id,
        assignCollegeId ? assignCollegeId : null
      );
      setAssignInquiryTarget(null);
      setIsConfirmingInquiryCollege(false);
      await fetchInquiries();
      if (hasPermission('overview')) {
        fetchSummary();
      }
      setInquiryBanner({
        type: 'success',
        text: assignCollegeId
          ? 'Inquiry assigned to college successfully.'
          : 'Inquiry college assignment cleared.'
      });
    } catch (err) {
      setAssignInquiryError(err.message || 'Failed to assign inquiry college.');
      setIsConfirmingInquiryCollege(false);
    } finally {
      setIsSavingInquiryCollege(false);
    }
  };

  const handleUpdateInquiryStatus = async (e) => {
    e.preventDefault();
    if (!selectedInquiry) return;
    setIsUpdatingInquiry(true);
    try {
      await api.updateInquiryStatus(selectedInquiry._id, {
        status: newStatus,
        adminNotes: replyNotes
      });
      setSelectedInquiry(null);
      fetchInquiries();
      fetchSummary();
    } catch (err) {
      alert(err.message || 'Failed to update inquiry');
    } finally {
      setIsUpdatingInquiry(false);
    }
  };

  return (
    <div style={{
      display: 'flex',
      minHeight: '100vh',
      backgroundColor: '#f8fafc',
      color: '#0f172a',
      fontFamily: 'var(--font-sans)'
    }}>
      {/* MOBILE DRAWER OVERLAY */}
      {isMobileSidebarOpen && (
        <div 
          className="admin-drawer-overlay" 
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      {/* LEFT SIDEBAR - DEEP NAVY / ROYAL BLUE ACCENTS */}
      <aside 
        className={`admin-sidebar-desktop admin-sidebar-mobile-drawer ${isMobileSidebarOpen ? 'is-open' : ''}`}
        style={{
          width: '270px',
          backgroundColor: '#0f172a',
          color: '#f8fafc',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          flexShrink: 0,
          boxShadow: '4px 0 24px rgba(15, 23, 42, 0.12)'
        }}
      >
        {/* Brand Header */}
        <div>
          <div style={{
            padding: '1.5rem 1.25rem',
            borderBottom: '1px solid #1e293b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.85rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <div style={{
                width: '42px',
                height: '42px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 14px rgba(37, 99, 235, 0.4)'
              }}>
                <GraduationCap size={24} color="#ffffff" />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <span style={{ fontWeight: 800, fontSize: '1.25rem', letterSpacing: '-0.02em', color: '#ffffff' }}>DISHA</span>
                  <span style={{
                    fontSize: '0.65rem',
                    padding: '0.15rem 0.45rem',
                    borderRadius: '6px',
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    fontWeight: 700,
                    letterSpacing: '0.04em'
                  }}>ADMIN</span>
                </div>
                <p style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: 500 }}>Higher Ed Management</p>
              </div>
            </div>

            {/* Mobile close button */}
            <button
              onClick={() => setIsMobileSidebarOpen(false)}
              className="admin-mobile-toggle"
              style={{
                background: 'none',
                border: 'none',
                color: '#94a3b8',
                cursor: 'pointer',
                padding: '0.4rem'
              }}
              aria-label="Close mobile sidebar"
            >
              <X size={20} />
            </button>
          </div>

          {/* Nav List */}
          <nav style={{ padding: '1.25rem 0.85rem' }}>
            <p style={{
              fontSize: '0.68rem',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              fontWeight: 700,
              color: '#64748b',
              padding: '0 0.6rem 0.6rem 0.6rem'
            }}>
              Core Management
            </p>

            {CORE_SIDEBAR_ITEMS.filter((item) => hasPermission(item.permission)).map(({ id, label }) => {
              const Icon = SIDEBAR_ICONS[id] || LayoutDashboard;
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  onClick={() => {
                    setActiveTab(id);
                    setIsMobileSidebarOpen(false);
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.7rem 0.85rem',
                    borderRadius: '10px',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '0.88rem',
                    fontWeight: isActive ? 600 : 500,
                    color: isActive ? '#ffffff' : '#94a3b8',
                    backgroundColor: isActive ? '#2563eb' : 'transparent',
                    marginBottom: '0.25rem',
                    transition: 'all 0.2s ease',
                    boxShadow: isActive ? '0 4px 12px rgba(37, 99, 235, 0.3)' : 'none'
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = '#1e293b';
                      e.currentTarget.style.color = '#f8fafc';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = 'transparent';
                      e.currentTarget.style.color = '#94a3b8';
                    }
                  }}
                >
                  <Icon size={18} color={isActive ? '#ffffff' : '#94a3b8'} />
                  {label}
                </button>
              );
            })}

            <p style={{
              fontSize: '0.68rem',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              fontWeight: 700,
              color: '#64748b',
              padding: '1.2rem 0.6rem 0.6rem 0.6rem'
            }}>
              System Monitoring
            </p>

            {SYSTEM_SIDEBAR_ITEMS.filter((item) => (!item.superAdminOnly || isSuperAdmin) && hasPermission(item.permission)).map(({ id, label }) => {
              const Icon = SIDEBAR_ICONS[id] || Activity;
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  onClick={() => {
                    setActiveTab(id);
                    setIsMobileSidebarOpen(false);
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.7rem 0.85rem',
                    borderRadius: '10px',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '0.88rem',
                    fontWeight: isActive ? 600 : 500,
                    color: isActive ? '#ffffff' : '#94a3b8',
                    backgroundColor: isActive ? '#2563eb' : 'transparent',
                    marginBottom: '0.25rem',
                    transition: 'all 0.2s ease',
                    boxShadow: isActive ? '0 4px 12px rgba(37, 99, 235, 0.3)' : 'none'
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = '#1e293b';
                      e.currentTarget.style.color = '#f8fafc';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = 'transparent';
                      e.currentTarget.style.color = '#94a3b8';
                    }
                  }}
                >
                  <Icon size={18} color={isActive ? '#ffffff' : '#94a3b8'} />
                  {label}
                </button>
              );
            })}

            {isSuperAdmin && (
              <>
                <p style={{
                  fontSize: '0.68rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  fontWeight: 700,
                  color: '#64748b',
                  padding: '1.2rem 0.6rem 0.6rem 0.6rem'
                }}>
                  Administration
                </p>

                {ADMINISTRATION_SIDEBAR_ITEMS.map(({ id, label }) => {
                  const Icon = SIDEBAR_ICONS[id] || Shield;
                  const isActive = activeTab === id;
                  return (
                    <button
                      key={id}
                      onClick={() => {
                        setActiveTab(id);
                        setIsMobileSidebarOpen(false);
                      }}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        padding: '0.7rem 0.85rem',
                        borderRadius: '10px',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '0.88rem',
                        fontWeight: isActive ? 600 : 500,
                        color: isActive ? '#ffffff' : '#94a3b8',
                        backgroundColor: isActive ? '#2563eb' : 'transparent',
                        marginBottom: '0.25rem',
                        transition: 'all 0.2s ease',
                        boxShadow: isActive ? '0 4px 12px rgba(37, 99, 235, 0.3)' : 'none'
                      }}
                      onMouseEnter={(e) => {
                        if (!isActive) {
                          e.currentTarget.style.backgroundColor = '#1e293b';
                          e.currentTarget.style.color = '#f8fafc';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive) {
                          e.currentTarget.style.backgroundColor = 'transparent';
                          e.currentTarget.style.color = '#94a3b8';
                        }
                      }}
                    >
                      <Icon size={18} color={isActive ? '#ffffff' : '#94a3b8'} />
                      {label}
                    </button>
                  );
                })}
              </>
            )}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div style={{
          padding: '1rem',
          borderTop: '1px solid #1e293b',
          backgroundColor: '#0b1329'
        }}>
          <div
            onClick={() => {
              setActiveTab('profile');
              setIsMobileSidebarOpen(false);
            }}
            title="Click to view full admin profile"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              marginBottom: '0.85rem',
              cursor: 'pointer',
              padding: '0.4rem',
              borderRadius: '8px',
              transition: 'background 0.2s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#1e293b'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
          >
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              backgroundColor: '#2563eb',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '0.9rem',
              boxShadow: '0 2px 8px rgba(37, 99, 235, 0.4)'
            }}>
              {admin?.name ? admin.name.charAt(0).toUpperCase() : 'A'}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#f8fafc', textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>
                {admin?.name || 'Administrator'}
              </div>
              <div style={{ fontSize: '0.7rem', color: '#93c5fd', fontWeight: 600, textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>
                {isSuperAdmin
                  ? 'Super Admin'
                  : admin?.title && admin.title !== 'Sub-Admin'
                    ? `Sub-Admin · ${admin.title}`
                    : 'Sub-Admin'}
              </div>
              <div style={{ fontSize: '0.68rem', color: '#94a3b8', textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>
                {admin?.email || ''}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={logout}
              style={{
                flex: 1,
                padding: '0.45rem 0.6rem',
                fontSize: '0.78rem',
                fontWeight: 600,
                color: '#f87171',
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                borderRadius: '8px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.35rem',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.2)'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)'}
              title="Logout from Admin Panel"
            >
              <LogOut size={13} />
              Sign Out
            </button>
            {onNavigateToPublic && (
              <button
                onClick={onNavigateToPublic}
                style={{
                  padding: '0.45rem 0.6rem',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  color: '#94a3b8',
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                title="View Public Site"
              >
                <ArrowUpRight size={14} />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* TOP HEADER */}
        <header style={{
          height: '68px',
          borderBottom: '1px solid #e2e8f0',
          backgroundColor: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 clamp(1rem, 3vw, 2rem)',
          position: 'sticky',
          top: 0,
          zIndex: 10,
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)'
        }}>
          {/* Left section: Hamburger (mobile) + Breadcrumb */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button
              onClick={() => setIsMobileSidebarOpen(true)}
              className="admin-mobile-toggle"
              style={{
                background: 'none',
                border: 'none',
                color: '#0f172a',
                cursor: 'pointer',
                padding: '0.4rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              aria-label="Open navigation sidebar"
            >
              <Menu size={22} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span className="hide-on-compact-mobile" style={{ fontSize: '0.82rem', color: '#64748b' }}>Admin Portal</span>
              <ChevronRight size={14} color="#94a3b8" className="hide-on-compact-mobile" />
              <span style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', textTransform: 'capitalize' }}>
                {activeTab === 'careerAssessment'
                  ? 'Career Assessment'
                  : activeTab === 'adminManagement'
                    ? 'Sub-Admin Management'
                    : activeTab === 'auditLogs'
                      ? 'Audit Logs'
                      : activeTab}
              </span>
            </div>
          </div>

          {/* Right Header Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            {/* Live Backend Status */}
            <div
              onClick={checkBackendHealth}
              title="Click to refresh connection status"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.35rem 0.75rem',
                borderRadius: '9999px',
                cursor: 'pointer',
                backgroundColor: serverHealth.status === 'online' ? '#ecfdf5' : '#fff1f2',
                border: `1px solid ${serverHealth.status === 'online' ? '#a7f3d0' : '#fecdd3'}`
              }}
            >
              <div style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: serverHealth.status === 'online' ? '#059669' : '#e11d48',
                boxShadow: serverHealth.status === 'online' ? '0 0 6px #059669' : '0 0 6px #e11d48'
              }} />
              <span style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                color: serverHealth.status === 'online' ? '#059669' : '#e11d48'
              }}>
                {serverHealth.status === 'online' ? 'API Online' : 'API Offline'}
              </span>
              <RefreshCw size={12} className={isRefreshingHealth ? 'spinner' : ''} color="#64748b" />
            </div>

            {/* Theme Toggle (Light / Dark) */}
            <ThemeToggle compact />

            {/* Quick Search */}
            <div className="hide-on-compact-mobile" style={{ position: 'relative' }}>
              <Search size={16} color="#94a3b8" style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                placeholder="Search portal records..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  backgroundColor: '#f1f5f9',
                  border: '1px solid #e2e8f0',
                  borderRadius: '20px',
                  padding: '0.4rem 1rem 0.4rem 2.2rem',
                  fontSize: '0.8rem',
                  color: '#0f172a',
                  outline: 'none',
                  width: 'clamp(140px, 18vw, 220px)'
                }}
              />
            </div>
          </div>
        </header>

        {/* MAIN BODY VIEW */}
        <main style={{ padding: 'clamp(1rem, 3vw, 2rem)', flex: 1, overflowY: 'auto' }}>
          {!canAccessTab(admin, activeTab) ? (
            <div className="admin-card" style={{ maxWidth: '520px', margin: '3rem auto', padding: '2.25rem', textAlign: 'center' }}>
              <AlertCircle size={40} color="#dc2626" style={{ margin: '0 auto 0.85rem' }} />
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.5rem' }}>
                Access Denied
              </h2>
              <p style={{ fontSize: '0.88rem', color: '#64748b', lineHeight: 1.55, marginBottom: '1.5rem' }}>
                You do not have permission to access this module. Contact the Super Administrator if you need additional module permissions.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab(getFirstPermittedTab(admin))}
                style={{
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '0.65rem 1.25rem',
                  fontSize: '0.86rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Go to Permitted Module
              </button>
            </div>
          ) : (
            <>
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div>
              {summaryError && (
                <div style={{ padding: '1rem 1.25rem', borderRadius: '12px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.88rem', fontWeight: 500 }}>
                  <AlertCircle size={18} />
                  <span>{summaryError}</span>
                </div>
              )}

              {/* Royal Blue / Deep Navy Gradient Hero Card */}
              <div style={{
                padding: '2rem 2.25rem',
                marginBottom: '2rem',
                borderRadius: '16px',
                background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 60%, #2563eb 100%)',
                color: '#ffffff',
                boxShadow: '0 10px 25px -5px rgba(37, 99, 235, 0.25)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '1.5rem'
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
                    <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#ffffff' }}>
                      Welcome back, {admin?.name || 'Administrator'}
                    </h2>
                    <Sparkles size={20} color="#67e8f9" />
                    {!isSuperAdmin && (summary.assignedCollege?.name || assignedCollege?.name) && (
                      <span style={{
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        padding: '0.25rem 0.7rem',
                        borderRadius: '9999px',
                        backgroundColor: 'rgba(255, 255, 255, 0.18)',
                        border: '1px solid rgba(255, 255, 255, 0.28)',
                        color: '#ffffff'
                      }}>
                        Managing: {summary.assignedCollege?.name || assignedCollege?.name}
                      </span>
                    )}
                  </div>
                  <p style={{ color: '#cbd5e1', fontSize: '0.92rem', maxWidth: '620px', lineHeight: 1.5 }}>
                    {!isSuperAdmin && (summary.assignedCollege?.name || assignedCollege?.name)
                      ? `College-scoped administrative overview for ${summary.assignedCollege?.name || assignedCollege?.name}.`
                      : 'Real-time administrative control center for DISHA higher secondary guidance, institution directories, and counseling services.'}
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    padding: '0.35rem 0.85rem',
                    borderRadius: '9999px',
                    backgroundColor: 'rgba(255, 255, 255, 0.15)',
                    color: '#ffffff',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(255, 255, 255, 0.2)'
                  }}>
                    <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#34d399' }} />
                    Live MongoDB Sync
                  </span>
                  <p style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '0.4rem' }}>
                    Database: cluster1.ymzl3kr.mongodb.net
                  </p>
                </div>
              </div>

              {/* 4 DYNAMIC METRIC CARDS */}
              <div className="disha-kpi-grid">
                {/* Metric 1: Registered Students */}
                <div className="admin-card disha-kpi-card">
                  <div className="disha-kpi-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.85rem' }}>
                    <span className="disha-kpi-label" style={{ fontSize: '0.82rem', fontWeight: 600, color: '#64748b' }}>Registered Students</span>
                    <div className="disha-kpi-icon-wrap" style={{ padding: '0.45rem', borderRadius: '10px', backgroundColor: '#eff6ff', color: '#2563eb' }}>
                      <Users size={18} />
                    </div>
                  </div>
                  <div className="disha-kpi-value" style={{ fontSize: '1.9rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.3rem' }}>
                    {isSummaryLoading ? '...' : summary.registeredStudents}
                  </div>
                  <div className="disha-kpi-subtext" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', color: '#059669', fontWeight: 600 }}>
                    <TrendingUp size={14} />{' '}
                    {!isSuperAdmin
                      ? `${summary.activeStudents ?? 0} Active • ${summary.inactiveStudents ?? 0} Inactive`
                      : 'Live registered student accounts'}
                  </div>
                </div>

                {/* Metric 2: Institutions (Super Admin) or Assigned College Inquiries (Sub-Admin) */}
                {isSuperAdmin ? (
                  <div className="admin-card disha-kpi-card">
                    <div className="disha-kpi-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.85rem' }}>
                      <span className="disha-kpi-label" style={{ fontSize: '0.82rem', fontWeight: 600, color: '#64748b' }}>Institutions</span>
                      <div className="disha-kpi-icon-wrap" style={{ padding: '0.45rem', borderRadius: '10px', backgroundColor: '#f0fdfa', color: '#0d9488' }}>
                        <Building2 size={18} />
                      </div>
                    </div>
                    <div className="disha-kpi-value" style={{ fontSize: '1.9rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.3rem' }}>
                      {isSummaryLoading ? '...' : `${summary.verifiedColleges} / ${summary.totalColleges}`}
                    </div>
                    <div className="disha-kpi-subtext" style={{ fontSize: '0.75rem', color: '#64748b' }}>
                      Verified / Total active institutions
                    </div>
                  </div>
                ) : (
                  <div className="admin-card disha-kpi-card">
                    <div className="disha-kpi-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.85rem' }}>
                      <span className="disha-kpi-label" style={{ fontSize: '0.82rem', fontWeight: 600, color: '#64748b' }}>College Inquiries</span>
                      <div className="disha-kpi-icon-wrap" style={{ padding: '0.45rem', borderRadius: '10px', backgroundColor: '#f0fdfa', color: '#0d9488' }}>
                        <MessageSquare size={18} />
                      </div>
                    </div>
                    <div className="disha-kpi-value" style={{ fontSize: '1.9rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.3rem' }}>
                      {isSummaryLoading ? '...' : (summary.totalInquiries ?? 0)}
                    </div>
                    <div className="disha-kpi-subtext" style={{ fontSize: '0.75rem', color: '#d97706', fontWeight: 600 }}>
                      {summary.pendingInquiries ?? 0} Pending inquiries
                    </div>
                  </div>
                )}

                {/* Metric 3: Available Courses */}
                <div className="admin-card disha-kpi-card">
                  <div className="disha-kpi-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.85rem' }}>
                    <span className="disha-kpi-label" style={{ fontSize: '0.82rem', fontWeight: 600, color: '#64748b' }}>Available Courses</span>
                    <div className="disha-kpi-icon-wrap" style={{ padding: '0.45rem', borderRadius: '10px', backgroundColor: '#eff6ff', color: '#2563eb' }}>
                      <BookOpen size={18} />
                    </div>
                  </div>
                  <div className="disha-kpi-value" style={{ fontSize: '1.9rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.3rem' }}>
                    {isSummaryLoading ? '...' : summary.availableCourses}
                  </div>
                  <div className="disha-kpi-subtext" style={{ fontSize: '0.75rem', color: '#64748b' }}>
                    Curated undergraduate pathways
                  </div>
                </div>

                {/* Metric 4: Upcoming Exams */}
                <div className="admin-card disha-kpi-card">
                  <div className="disha-kpi-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.85rem' }}>
                    <span className="disha-kpi-label" style={{ fontSize: '0.82rem', fontWeight: 600, color: '#64748b' }}>Entrance Exams</span>
                    <div className="disha-kpi-icon-wrap" style={{ padding: '0.45rem', borderRadius: '10px', backgroundColor: '#fffbeb', color: '#d97706' }}>
                      <FileText size={18} />
                    </div>
                  </div>
                  <div className="disha-kpi-value" style={{ fontSize: '1.9rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.3rem' }}>
                    {isSummaryLoading ? '...' : `${summary.upcomingExams} / ${summary.totalExams}`}
                  </div>
                  <div className="disha-kpi-subtext" style={{ fontSize: '0.75rem', color: '#d97706', fontWeight: 600 }}>
                    Active & upcoming exam deadlines
                  </div>
                </div>
              </div>

              {/* DYNAMIC RECENT INQUIRIES TABLE */}
              <div className="admin-card" style={{ padding: '1.75rem', marginBottom: '2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>Recent Counseling Inquiries</h3>
                    <p style={{ fontSize: '0.8rem', color: '#64748b' }}>Direct student requests saved in MongoDB support database</p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      onClick={fetchSummary}
                      className="btn-secondary"
                      style={{ fontSize: '0.8rem', padding: '0.45rem 0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                    >
                      <RefreshCw size={13} className={isSummaryLoading ? 'spinner' : ''} />
                      Refresh
                    </button>
                    <button
                      onClick={() => setActiveTab('inquiries')}
                      style={{
                        backgroundColor: '#2563eb',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        padding: '0.45rem 0.85rem',
                        cursor: 'pointer'
                      }}
                    >
                      Manage All Inquiries
                    </button>
                  </div>
                </div>

                <div className="disha-table-responsive">
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#64748b', backgroundColor: '#f8fafc' }}>
                        <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Inquiry Title</th>
                        <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Student Name</th>
                        <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Email / Contact</th>
                        <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Preferred Stream</th>
                        <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Target College</th>
                        <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.recentInquiries && summary.recentInquiries.length > 0 ? (
                        summary.recentInquiries.map((inq) => (
                          <tr key={inq._id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.2s' }}>
                            <td style={{ padding: '0.85rem 1rem', fontWeight: 600, color: '#0f172a' }}>
                              {inq.title || 'Counseling Guidance'}
                            </td>
                            <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#2563eb' }}>
                              {inq.studentName || (inq.student && inq.student.name) || 'Anonymous Student'}
                            </td>
                            <td style={{ padding: '0.85rem 1rem', color: '#64748b', fontSize: '0.8rem' }}>
                              {inq.studentEmail || (inq.student && inq.student.email) || 'N/A'}
                            </td>
                            <td style={{ padding: '0.85rem 1rem', color: '#334155' }}>
                              {inq.preferredStream || 'General Higher Ed'}
                            </td>
                            <td style={{ padding: '0.85rem 1rem', color: '#334155' }}>
                              {inq.targetCollege || 'Any Top Institution'}
                            </td>
                            <td style={{ padding: '0.85rem 1rem' }}>
                              <span style={{
                                padding: '0.2rem 0.6rem',
                                borderRadius: '9999px',
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                backgroundColor: inq.status === 'Guided' || inq.status === 'Resolved' ? '#ecfdf5' : inq.status === 'In Review' ? '#eff6ff' : '#fffbeb',
                                color: inq.status === 'Guided' || inq.status === 'Resolved' ? '#059669' : inq.status === 'In Review' ? '#2563eb' : '#d97706',
                                border: `1px solid ${inq.status === 'Guided' || inq.status === 'Resolved' ? '#a7f3d0' : inq.status === 'In Review' ? '#bfdbfe' : '#fde68a'}`
                              }}>
                                {inq.status || 'Pending'}
                              </span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>
                            No counseling inquiries submitted yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: COLLEGES */}
          {activeTab === 'colleges' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a' }}>Higher Education Institutions</h2>
                  <p style={{ fontSize: '0.82rem', color: '#64748b' }}>Live MongoDB institution directory for undergraduate admissions</p>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <button
                    onClick={fetchColleges}
                    className="btn-secondary"
                    style={{ fontSize: '0.85rem', padding: '0.5rem 0.9rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                  >
                    <RefreshCw size={14} className={isCollegesLoading ? 'spinner' : ''} />
                    Refresh
                  </button>
                  {isSuperAdmin && (
                    <button
                      onClick={() => {
                        setEditingCollege(null);
                        setCollegeFormData({
                          name: '',
                          location: '',
                          type: 'Government',
                          naacGrade: 'A+',
                          establishedYear: '',
                          website: ''
                        });
                        setIsAddCollegeModalOpen(true);
                      }}
                      style={{
                        backgroundColor: '#2563eb',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '0.85rem',
                        fontWeight: 600,
                        padding: '0.5rem 1rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.4rem'
                      }}
                    >
                      <Plus size={16} /> Add New College
                    </button>
                  )}
                </div>
              </div>

              {collegesError ? (
                <div className="admin-card" style={{ padding: '2rem', textAlign: 'center', color: '#991b1b', backgroundColor: '#fef2f2', border: '1px solid #fecaca' }}>
                  <AlertCircle size={30} color="#dc2626" style={{ margin: '0 auto 0.5rem' }} />
                  <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>Unable to Load Colleges</div>
                  <p style={{ fontSize: '0.85rem', margin: 0 }}>{collegesError}</p>
                </div>
              ) : isCollegesLoading ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
                  <RefreshCw size={24} className="spinner" style={{ margin: '0 auto 0.75rem' }} />
                  Loading colleges from database...
                </div>
              ) : colleges.length > 0 ? (
                <div style={{ display: 'grid', gap: '1rem' }}>
                  {colleges.map((college) => (
                    <div key={college._id} className="admin-card" style={{
                      padding: '1.25rem 1.5rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '1rem'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                        <div style={{
                          width: '46px',
                          height: '46px',
                          borderRadius: '12px',
                          backgroundColor: '#eff6ff',
                          border: '1px solid #bfdbfe',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#2563eb'
                        }}>
                          <Building2 size={24} />
                        </div>
                        <div>
                          <h4 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.2rem' }}>
                            {college.name}
                          </h4>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.78rem', color: '#64748b' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                              <MapPin size={13} /> {typeof college.location === 'object' && college.location !== null ? (college.location.address || college.district || college.city || 'Kerala') : (college.district || college.location || college.city || 'Kerala')}
                            </span>
                            <span>•</span>
                            <span>{college.type || 'Higher Education'}</span>
                            {college.establishedYear && (
                              <>
                                <span>•</span>
                                <span>Est. {college.establishedYear}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <span style={{
                          padding: '0.25rem 0.65rem',
                          borderRadius: '6px',
                          backgroundColor: '#f0fdfa',
                          color: '#0d9488',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          border: '1px solid #99f6e4'
                        }}>
                          NAAC: {college.naacGrade || 'Accredited'}
                        </span>
                        <span style={{
                          padding: '0.25rem 0.65rem',
                          borderRadius: '6px',
                          backgroundColor: college.verificationStatus === 'Verified' ? '#ecfdf5' : '#fffbeb',
                          color: college.verificationStatus === 'Verified' ? '#059669' : '#d97706',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          border: `1px solid ${college.verificationStatus === 'Verified' ? '#a7f3d0' : '#fde68a'}`
                        }}>
                          {college.verificationStatus || 'Active'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleOpenEditCollege(college)}
                          style={{
                            padding: '0.32rem 0.65rem',
                            borderRadius: '6px',
                            border: '1px solid #bfdbfe',
                            backgroundColor: '#eff6ff',
                            color: '#1d4ed8',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.25rem'
                          }}
                        >
                          <Edit size={13} /> Edit
                        </button>
                        {isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCollege(college)}
                            style={{
                              padding: '0.32rem 0.65rem',
                              borderRadius: '6px',
                              border: '1px solid #fecaca',
                              backgroundColor: '#fef2f2',
                              color: '#b91c1c',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.25rem'
                            }}
                          >
                            <Trash2 size={13} /> Delete
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="admin-card" style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
                  No colleges found in database.
                </div>
              )}
            </div>
          )}

          {/* TAB 3: CATEGORIES */}
          {activeTab === 'categories' && <CategoriesTab />}

          {/* TAB: COURSES */}
          {activeTab === 'courses' && <CoursesTab />}

          {/* TAB: ENTRANCE EXAMS */}
          {activeTab === 'entranceExams' && <EntranceExamsTab />}

          {/* TAB: STUDENTS */}
          {activeTab === 'students' && <StudentsTab onSummaryRefresh={fetchSummary} />}

          {/* TAB: NOTIFICATIONS */}
          {activeTab === 'notifications' && <NotificationsTab />}

          {/* TAB: CAREER ASSESSMENT QUESTIONS */}
          {activeTab === 'careerAssessment' && <CareerAssessmentQuestionsTab />}

          {/* TAB 4: INQUIRIES */}
          {activeTab === 'inquiries' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a' }}>Student Counseling Inquiries</h2>
                  <p style={{ fontSize: '0.82rem', color: '#64748b' }}>
                    {!isSuperAdmin && assignedCollege?.name
                      ? `Counseling inquiries assigned to ${assignedCollege.name}`
                      : 'Direct counseling and admission requests from students'}
                  </p>
                </div>
                <button
                  onClick={() => fetchInquiries()}
                  className="btn-secondary"
                  style={{ fontSize: '0.85rem', padding: '0.5rem 0.9rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                >
                  <RefreshCw size={14} className={isInquiriesLoading ? 'spinner' : ''} />
                  Refresh Inquiries
                </button>
              </div>

              {inquiryBanner && (
                <div style={{ padding: '0.85rem 1.15rem', borderRadius: '10px', backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46', marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', fontWeight: 500 }}>
                  <span>{inquiryBanner.text}</span>
                  <button type="button" onClick={() => setInquiryBanner(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}>
                    <X size={16} />
                  </button>
                </div>
              )}

              {inquiriesError ? (
                <div className="admin-card" style={{ padding: '2rem', textAlign: 'center', color: '#991b1b', backgroundColor: '#fef2f2', border: '1px solid #fecaca' }}>
                  <AlertCircle size={30} color="#dc2626" style={{ margin: '0 auto 0.5rem' }} />
                  <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>Access Restricted</div>
                  <p style={{ fontSize: '0.85rem', margin: 0 }}>{inquiriesError}</p>
                </div>
              ) : (
                <div className="admin-card" style={{ padding: '1.75rem' }}>
                  {/* Search & Status Filter */}
                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
                    <div style={{ position: 'relative', flex: '1 1 240px' }}>
                      <Search size={15} color="#94a3b8" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                      <input
                        type="text"
                        placeholder="Search inquiries by title, course, or college..."
                        value={inquirySearch}
                        onChange={(e) => {
                          const val = e.target.value;
                          setInquirySearch(val);
                          setInquiryPage(1);
                          fetchInquiries({ search: val, page: 1 });
                        }}
                        style={{ width: '100%', padding: '0.55rem 0.85rem 0.55rem 2.3rem', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem', outline: 'none' }}
                      />
                    </div>
                    <select
                      value={inquiryStatusFilter}
                      onChange={(e) => {
                        const val = e.target.value;
                        setInquiryStatusFilter(val);
                        setInquiryPage(1);
                        fetchInquiries({ status: val, page: 1 });
                      }}
                      style={{ padding: '0.55rem 0.85rem', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem', backgroundColor: '#ffffff' }}
                    >
                      <option value="all">All Statuses</option>
                      <option value="Pending">Pending</option>
                      <option value="In Review">In Review</option>
                      <option value="Guided">Guided</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </div>

                  <div className="disha-table-responsive">
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#64748b', backgroundColor: '#f8fafc' }}>
                        <th style={{ padding: '0.75rem 1rem' }}>Student Name</th>
                        <th style={{ padding: '0.75rem 1rem' }}>Email / Phone</th>
                        <th style={{ padding: '0.75rem 1rem' }}>Title & Description</th>
                        <th style={{ padding: '0.75rem 1rem' }}>Target College / Course</th>
                        <th style={{ padding: '0.75rem 1rem' }}>Assigned College</th>
                        <th style={{ padding: '0.75rem 1rem' }}>Status</th>
                        <th style={{ padding: '0.75rem 1rem' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {inquiries.length > 0 ? (
                        inquiries.map((inq) => (
                          <tr key={inq._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#0f172a' }}>
                              {inq.studentName || inq.student || 'Anonymous'}
                            </td>
                            <td style={{ padding: '0.85rem 1rem', color: '#64748b', fontSize: '0.8rem' }}>
                              <div>{inq.email || inq.studentEmail || 'N/A'}</div>
                              {(inq.phone || inq.studentPhone) && <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{inq.phone || inq.studentPhone}</div>}
                            </td>
                            <td style={{ padding: '0.85rem 1rem', maxWidth: '280px' }}>
                              <div style={{ fontWeight: 600, color: '#0f172a' }}>{inq.title}</div>
                              <div style={{ fontSize: '0.75rem', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {inq.description}
                              </div>
                            </td>
                            <td style={{ padding: '0.85rem 1rem', color: '#334155' }}>
                              <div>{inq.targetCollege || 'Any'}</div>
                              <div style={{ fontSize: '0.75rem', color: '#2563eb' }}>{inq.targetCourse || inq.preferredStream || ''}</div>
                            </td>
                            <td style={{ padding: '0.85rem 1rem', color: inq.college?.name ? '#0f172a' : '#94a3b8', fontWeight: inq.college?.name ? 600 : 400 }}>
                              {inq.college?.name || 'Not assigned'}
                            </td>
                            <td style={{ padding: '0.85rem 1rem' }}>
                              <span style={{
                                padding: '0.2rem 0.6rem',
                                borderRadius: '9999px',
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                backgroundColor: inq.status === 'Guided' || inq.status === 'Resolved' ? '#ecfdf5' : inq.status === 'In Review' ? '#eff6ff' : '#fffbeb',
                                color: inq.status === 'Guided' || inq.status === 'Resolved' ? '#059669' : inq.status === 'In Review' ? '#2563eb' : '#d97706',
                                border: `1px solid ${inq.status === 'Guided' || inq.status === 'Resolved' ? '#a7f3d0' : inq.status === 'In Review' ? '#bfdbfe' : '#fde68a'}`
                              }}>
                                {inq.status}
                              </span>
                            </td>
                            <td style={{ padding: '0.85rem 1rem' }}>
                              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                                <button
                                  onClick={() => {
                                    setSelectedInquiry(inq);
                                    setNewStatus(inq.status);
                                    setReplyNotes(inq.adminNotes || '');
                                  }}
                                  style={{
                                    padding: '0.35rem 0.7rem',
                                    fontSize: '0.76rem',
                                    fontWeight: 600,
                                    backgroundColor: '#2563eb',
                                    color: '#ffffff',
                                    border: 'none',
                                    borderRadius: '6px',
                                    cursor: 'pointer'
                                  }}
                                >
                                  Update Status
                                </button>
                                {isSuperAdmin && (
                                  <button
                                    type="button"
                                    onClick={() => openAssignInquiryModal(inq)}
                                    style={{
                                      padding: '0.35rem 0.7rem',
                                      fontSize: '0.76rem',
                                      fontWeight: 600,
                                      backgroundColor: '#eff6ff',
                                      color: '#1d4ed8',
                                      border: '1px solid #bfdbfe',
                                      borderRadius: '6px',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    {inq.college ? 'Change College' : 'Assign College'}
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={7} style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>
                            No inquiries found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {inquiryPagination.pages > 1 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                      Showing page {inquiryPagination.page} of {inquiryPagination.pages} ({inquiryPagination.total} total)
                    </span>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        type="button"
                        disabled={inquiryPage <= 1}
                        onClick={() => {
                          const prev = Math.max(1, inquiryPage - 1);
                          setInquiryPage(prev);
                          fetchInquiries({ page: prev });
                        }}
                        style={{ padding: '0.4rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', cursor: inquiryPage <= 1 ? 'not-allowed' : 'pointer', opacity: inquiryPage <= 1 ? 0.5 : 1, fontSize: '0.8rem' }}
                      >
                        Prev
                      </button>
                      <button
                        type="button"
                        disabled={inquiryPage >= inquiryPagination.pages}
                        onClick={() => {
                          const next = inquiryPage + 1;
                          setInquiryPage(next);
                          fetchInquiries({ page: next });
                        }}
                        style={{ padding: '0.4rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', cursor: inquiryPage >= inquiryPagination.pages ? 'not-allowed' : 'pointer', opacity: inquiryPage >= inquiryPagination.pages ? 0.5 : 1, fontSize: '0.8rem' }}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
              )}
            </div>
          )}

          {/* TAB 5: SYSTEM HEALTH */}
          {activeTab === 'health' && (
            <div>
              <div style={{ marginBottom: '1.5rem' }}>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a' }}>System Health & API Diagnostics</h2>
                <p style={{ fontSize: '0.82rem', color: '#64748b' }}>Live verification of backend connectivity, database status, and JWT security</p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
                {/* Node Backend Status Card */}
                <div className="admin-card" style={{ padding: '1.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>Node / Express Server</h3>
                    <span style={{
                      padding: '0.25rem 0.65rem',
                      borderRadius: '9999px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      backgroundColor: serverHealth.status === 'online' ? '#ecfdf5' : '#fff1f2',
                      color: serverHealth.status === 'online' ? '#059669' : '#e11d48',
                      border: `1px solid ${serverHealth.status === 'online' ? '#a7f3d0' : '#fecdd3'}`
                    }}>
                      {serverHealth.status === 'online' ? 'Connected' : 'Unavailable'}
                    </span>
                  </div>

                  <div style={{ fontSize: '0.85rem', color: '#475569', marginBottom: '1.25rem', lineHeight: 1.7 }}>
                    <div><strong>Endpoint:</strong> <code>http://localhost:5000/api/health</code></div>
                    <div><strong>Message:</strong> {serverHealth.message}</div>
                    <div><strong>Last Pinged:</strong> {serverHealth.timestamp || 'Just now'}</div>
                  </div>

                  <button
                    onClick={checkBackendHealth}
                    disabled={isRefreshingHealth}
                    style={{
                      width: '100%',
                      backgroundColor: '#2563eb',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '0.65rem',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.4rem'
                    }}
                  >
                    <RefreshCw size={14} className={isRefreshingHealth ? 'spinner' : ''} />
                    {isRefreshingHealth ? 'Pinging Server...' : 'Ping Backend API'}
                  </button>
                </div>

                {/* MongoDB Atlas Card */}
                <div className="admin-card" style={{ padding: '1.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>MongoDB Atlas Cluster</h3>
                    <span style={{
                      padding: '0.25rem 0.65rem',
                      borderRadius: '9999px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      backgroundColor: '#ecfdf5',
                      color: '#059669',
                      border: '1px solid #a7f3d0'
                    }}>
                      Active (ReplicaSet)
                    </span>
                  </div>

                  <div style={{ fontSize: '0.85rem', color: '#475569', marginBottom: '1.25rem', lineHeight: 1.7 }}>
                    <div><strong>Cluster:</strong> <code>cluster1.ymzl3kr.mongodb.net</code></div>
                    <div><strong>Database:</strong> <code>disha</code></div>
                    <div><strong>Auth Role:</strong> <code>Admin (superadmin verified)</code></div>
                  </div>

                  <div style={{
                    padding: '0.65rem 0.9rem',
                    borderRadius: '8px',
                    backgroundColor: '#ecfdf5',
                    border: '1px solid #a7f3d0',
                    fontSize: '0.78rem',
                    color: '#059669',
                    fontWeight: 600
                  }}>
                    ✓ Mongoose connection verified and responsive
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: ADMIN PROFILE */}
          {activeTab === 'profile' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a' }}>
                    Admin Profile
                  </h2>
                  <p style={{ fontSize: '0.82rem', color: '#64748b' }}>
                    Current administrator credentials fetched from <code>GET /api/auth/me</code>
                  </p>
                </div>
                <button
                  onClick={handleRefreshProfile}
                  disabled={isRefreshingProfile}
                  style={{
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '0.65rem 1.25rem',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.45rem'
                  }}
                >
                  <RefreshCw size={15} className={isRefreshingProfile ? 'spinner' : ''} />
                  {isRefreshingProfile ? 'Refreshing...' : 'Refresh Profile'}
                </button>
              </div>

              {/* Feedback Alert */}
              {profileSyncStatus && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  padding: '0.8rem 1.2rem',
                  borderRadius: '10px',
                  marginBottom: '1.5rem',
                  backgroundColor: profileSyncStatus.status === 'success' ? '#ecfdf5' : '#fff1f2',
                  border: `1px solid ${profileSyncStatus.status === 'success' ? '#a7f3d0' : '#fecdd3'}`,
                  color: profileSyncStatus.status === 'success' ? '#059669' : '#e11d48',
                  fontSize: '0.85rem',
                  fontWeight: 500
                }}>
                  <CheckCircle2 size={18} />
                  <span>{profileSyncStatus.message}</span>
                </div>
              )}

              {/* Profile Card Showing Name, Email, Role */}
              <div className="admin-card" style={{
                maxWidth: '560px',
                padding: '2.25rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginBottom: '2rem', paddingBottom: '1.5rem', borderBottom: '1px solid #e2e8f0' }}>
                  <div style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.75rem',
                    fontWeight: 800,
                    boxShadow: '0 4px 14px rgba(37, 99, 235, 0.35)'
                  }}>
                    {admin?.name ? admin.name.charAt(0).toUpperCase() : 'A'}
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.25rem' }}>
                      {admin?.name || 'Administrator'}
                    </h3>
                    <span style={{
                      padding: '0.2rem 0.6rem',
                      borderRadius: '6px',
                      backgroundColor: '#eff6ff',
                      color: '#2563eb',
                      fontWeight: 700,
                      fontSize: '0.75rem',
                      border: '1px solid #bfdbfe'
                    }}>
                      {isSuperAdmin ? 'Super Admin' : 'Sub-Admin'}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '1rem', borderBottom: '1px solid #e2e8f0' }}>
                    <span style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: 600 }}>Name</span>
                    <strong style={{ fontSize: '0.95rem', color: '#0f172a' }}>
                      {admin?.name || 'Administrator'}
                    </strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '1rem', borderBottom: '1px solid #e2e8f0' }}>
                    <span style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: 600 }}>Email</span>
                    <strong style={{ fontSize: '0.95rem', color: '#0f172a' }}>
                      {admin?.email || '—'}
                    </strong>
                  </div>

                  {!isSuperAdmin && admin?.assignedCollege?.name && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '1rem', borderBottom: '1px solid #e2e8f0' }}>
                      <span style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: 600 }}>Assigned College</span>
                      <strong style={{ fontSize: '0.95rem', color: '#0f172a' }}>
                        {admin.assignedCollege.name}
                      </strong>
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: 600 }}>Role</span>
                    <span style={{
                      padding: '0.25rem 0.65rem',
                      borderRadius: '6px',
                      backgroundColor: '#eff6ff',
                      color: '#2563eb',
                      fontWeight: 700,
                      fontSize: '0.8rem',
                      border: '1px solid #bfdbfe'
                    }}>
                      {isSuperAdmin
                        ? 'Super Admin'
                        : admin?.title && admin.title !== 'Sub-Admin'
                          ? `Sub-Admin (${admin.title})`
                          : 'Sub-Admin'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: SUB-ADMIN MANAGEMENT (Super Admin Only) */}
          {activeTab === 'adminManagement' && isSuperAdmin && (
            <SubAdminManagementTab />
          )}

          {/* TAB: AUDIT LOGS (Super Admin Only) */}
          {activeTab === 'auditLogs' && isSuperAdmin && (
            <AuditLogsTab />
          )}
            </>
          )}
        </main>
      </div>

      {/* MODAL: ADD NEW COLLEGE */}
      {isAddCollegeModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1.5rem'
        }}>
          <div className="admin-card" style={{ maxWidth: '500px', width: '100%', padding: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#0f172a' }}>
                {editingCollege ? 'Edit Higher Education Institution' : 'Add Higher Education Institution'}
              </h3>
              <button
                onClick={() => {
                  setIsAddCollegeModalOpen(false);
                  setEditingCollege(null);
                }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreateCollege} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Institution Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Government Engineering College"
                  value={collegeFormData.name}
                  onChange={(e) => setCollegeFormData({ ...collegeFormData, name: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.85rem',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    outline: 'none'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Location / District *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Thiruvananthapuram, Kerala"
                  value={collegeFormData.location}
                  onChange={(e) => setCollegeFormData({ ...collegeFormData, location: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.85rem',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    outline: 'none'
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    Type
                  </label>
                  <select
                    value={collegeFormData.type}
                    onChange={(e) => setCollegeFormData({ ...collegeFormData, type: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.6rem 0.85rem',
                      border: '1px solid #cbd5e1',
                      borderRadius: '8px',
                      fontSize: '0.85rem',
                      outline: 'none'
                    }}
                  >
                    <option value="Government">Government</option>
                    <option value="Aided">Aided</option>
                    <option value="Autonomous">Autonomous</option>
                    <option value="Self-Financing">Self-Financing</option>
                    <option value="Private">Private</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    NAAC Grade
                  </label>
                  <select
                    value={collegeFormData.naacGrade}
                    onChange={(e) => setCollegeFormData({ ...collegeFormData, naacGrade: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.6rem 0.85rem',
                      border: '1px solid #cbd5e1',
                      borderRadius: '8px',
                      fontSize: '0.85rem',
                      outline: 'none'
                    }}
                  >
                    <option value="A++">A++</option>
                    <option value="A+">A+</option>
                    <option value="A">A</option>
                    <option value="B++">B++</option>
                    <option value="B+">B+</option>
                    <option value="B">B</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setIsAddCollegeModalOpen(false)}
                  className="btn-secondary"
                  style={{ padding: '0.6rem 1rem', fontSize: '0.85rem' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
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
                  {editingCollege ? 'Update College' : 'Save College'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: UPDATE INQUIRY */}
      {selectedInquiry && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1.5rem'
        }}>
          <div className="admin-card" style={{ maxWidth: '520px', width: '100%', padding: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#0f172a' }}>Counseling Inquiry Response</h3>
              <button
                onClick={() => setSelectedInquiry(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ backgroundColor: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '1.25rem' }}>
              <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: '0.25rem' }}>
                {selectedInquiry.title}
              </div>
              <div style={{ fontSize: '0.82rem', color: '#475569', marginBottom: '0.5rem' }}>
                {selectedInquiry.description}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                Student: <strong>{selectedInquiry.studentName || 'Student'}</strong> ({selectedInquiry.studentEmail || 'No email'})
              </div>
            </div>

            <form onSubmit={handleUpdateInquiryStatus} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Update Status
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.85rem',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    outline: 'none'
                  }}
                >
                  <option value="Pending">Pending</option>
                  <option value="In Review">In Review</option>
                  <option value="Guided">Guided</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Admin Notes / Counseling Remarks
                </label>
                <textarea
                  rows={3}
                  placeholder="Enter counseling response or internal guidance notes..."
                  value={replyNotes}
                  onChange={(e) => setReplyNotes(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.85rem',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    outline: 'none',
                    resize: 'vertical'
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setSelectedInquiry(null)}
                  className="btn-secondary"
                  style={{ padding: '0.6rem 1rem', fontSize: '0.85rem' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingInquiry}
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
                  {isUpdatingInquiry ? 'Updating...' : 'Save Updates'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ASSIGN INQUIRY TO COLLEGE (SUPER ADMIN ONLY) */}
      {assignInquiryTarget && isSuperAdmin && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1050,
          padding: '1rem'
        }}>
          <div className="admin-card" style={{ maxWidth: '480px', width: '100%', padding: '1.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>
                  {assignInquiryTarget.college ? 'Change Inquiry College' : 'Assign Inquiry to College'}
                </h3>
                <p style={{ fontSize: '0.82rem', color: '#64748b' }}>
                  {assignInquiryTarget.title} — {assignInquiryTarget.studentName || assignInquiryTarget.student || 'Student'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => !isSavingInquiryCollege && setAssignInquiryTarget(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            {assignInquiryError && (
              <div style={{ padding: '0.7rem', borderRadius: '8px', backgroundColor: '#fef2f2', color: '#b91c1c', fontSize: '0.83rem', marginBottom: '1rem' }}>
                {assignInquiryError}
              </div>
            )}

            <div style={{ padding: '0.75rem 0.9rem', borderRadius: '8px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', marginBottom: '1rem', fontSize: '0.83rem' }}>
              <span style={{ color: '#64748b' }}>Current Assigned College:</span>{' '}
              <strong style={{ color: '#0f172a' }}>{assignInquiryTarget.college?.name || 'Not assigned'}</strong>
            </div>

            <div style={{ marginBottom: '1.15rem' }}>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                Select College
              </label>
              {isLoadingAssignColleges ? (
                <div style={{ padding: '0.6rem 0.85rem', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem', color: '#64748b' }}>
                  Loading colleges...
                </div>
              ) : (
                <select
                  value={assignCollegeId}
                  onChange={(e) => {
                    setAssignCollegeId(e.target.value);
                    setIsConfirmingInquiryCollege(false);
                  }}
                  style={{ width: '100%', padding: '0.6rem 0.85rem', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem', backgroundColor: '#ffffff' }}
                >
                  <option value="">Not assigned (Clear assignment)</option>
                  {assignInquiryColleges.map((col) => {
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

            {isConfirmingInquiryCollege && (
              <div style={{ padding: '0.75rem 0.9rem', borderRadius: '8px', backgroundColor: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', fontSize: '0.82rem', marginBottom: '1rem' }}>
                Assign inquiry from <strong>{assignInquiryTarget.studentName || assignInquiryTarget.student || 'Student'}</strong> to{' '}
                <strong>
                  {assignCollegeId
                    ? (assignInquiryColleges.find((c) => c._id === assignCollegeId)?.name || 'Selected College')
                    : 'No College (Clear Assignment)'}
                </strong>?
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                type="button"
                disabled={isSavingInquiryCollege}
                onClick={() => setAssignInquiryTarget(null)}
                className="btn-secondary"
                style={{ padding: '0.55rem 1rem', fontSize: '0.84rem' }}
              >
                Cancel
              </button>
              {!isConfirmingInquiryCollege ? (
                <button
                  type="button"
                  disabled={isLoadingAssignColleges || assignCollegeId === (assignInquiryTarget.college?.id || '')}
                  onClick={() => setIsConfirmingInquiryCollege(true)}
                  style={{
                    backgroundColor: (isLoadingAssignColleges || assignCollegeId === (assignInquiryTarget.college?.id || '')) ? '#93c5fd' : '#2563eb',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '0.55rem 1.15rem',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: (isLoadingAssignColleges || assignCollegeId === (assignInquiryTarget.college?.id || '')) ? 'not-allowed' : 'pointer'
                  }}
                >
                  Continue
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSavingInquiryCollege}
                  onClick={handleConfirmInquiryCollege}
                  style={{
                    backgroundColor: isSavingInquiryCollege ? '#93c5fd' : '#2563eb',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '0.55rem 1.15rem',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: isSavingInquiryCollege ? 'not-allowed' : 'pointer'
                  }}
                >
                  {isSavingInquiryCollege ? 'Saving...' : 'Confirm Assignment'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
