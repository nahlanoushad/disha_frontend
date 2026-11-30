import React, { useState, useMemo, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  BookOpen,
  Award,
  Filter,
  CheckCircle2,
  FileText,
  AlertCircle,
  Bell,
  Search,
  Check,
  X,
  TrendingUp,
  AlertTriangle,
  MapPin,
  Sparkles
} from 'lucide-react';
import studentApi from '../../services/studentApi.js';
import ExamDetailsModal from './ExamDetailsModal.jsx';

const STREAM_OPTIONS = [
  'All Streams',
  'Engineering',
  'Medical',
  'Science',
  'Commerce',
  'Humanities',
  'Law',
  'Management',
  'General'
];

const EVENT_TYPE_OPTIONS = [
  { id: 'all', label: 'All Event Types' },
  { id: 'application_closing', label: 'Application Deadlines' },
  { id: 'examination', label: 'Examination Dates' },
  { id: 'admit_card_release', label: 'Admit Card Releases' },
  { id: 'application_opening', label: 'Registration Openings' },
  { id: 'counselling_start', label: 'Counselling & Allotment' },
  { id: 'result', label: 'Results & Keys' }
];

const ExamCalendar = ({
  exams = [],
  trackedExams = [],
  onSelectExam = () => {},
  onTrackingUpdated = () => {}
}) => {
  // Navigation & View mode
  const [viewMode, setViewMode] = useState('month'); // 'month' | 'list' | 'timeline'
  const [filterTrackedOnly, setFilterTrackedOnly] = useState(false);
  const [selectedStream, setSelectedStream] = useState('All Streams');
  const [selectedEventType, setSelectedEventType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected date on calendar (defaults to today's date in local time)
  const [selectedDate, setSelectedDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  });

  // Current month displayed in the calendar
  const [currentDate, setCurrentDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  // Detailed Exam Modal
  const [modalExam, setModalExam] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Quick tracked exam set for O(1) checks
  const trackedExamMap = useMemo(() => {
    const map = new Map();
    trackedExams.forEach((t) => {
      const id = t.examId?._id || t.examId || t.exam?._id;
      if (id) map.set(id, t);
    });
    return map;
  }, [trackedExams]);

  // Consolidate & generate events across all real EntranceExam records
  const allEvents = useMemo(() => {
    const list = [];
    const seenEventKeys = new Set();

    exams.forEach((exam) => {
      // Filter: Tracked Only
      if (filterTrackedOnly && !trackedExamMap.has(exam._id)) {
        return;
      }
      // Filter: Stream
      if (
        selectedStream !== 'All Streams' &&
        exam.streamCategory &&
        exam.streamCategory.toLowerCase() !== selectedStream.toLowerCase()
      ) {
        return;
      }
      // Filter: Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = (exam.name || '').toLowerCase().includes(q);
        const matchesAuth = (exam.conductingAuthority || '').toLowerCase().includes(q);
        if (!matchesName && !matchesAuth) return;
      }

      // Collect structured importantDates
      if (Array.isArray(exam.importantDates) && exam.importantDates.length > 0) {
        exam.importantDates.forEach((item) => {
          if (!item.date) return;
          const d = new Date(item.date);
          if (isNaN(d.getTime())) return;

          const key = `${exam._id}_${item.eventType}_${d.toISOString()}`;
          if (seenEventKeys.has(key)) return;
          seenEventKeys.add(key);

          // Event type filter
          if (selectedEventType !== 'all' && item.eventType !== selectedEventType) return;

          list.push({
            id: key,
            eventType: item.eventType || 'other',
            title: item.title || getEventFallbackTitle(item.eventType),
            dateObj: d,
            isTentative: Boolean(item.isTentative),
            officialSourceUrl: item.officialSourceUrl || exam.officialWebsite || '',
            description: item.description || '',
            exam
          });
        });
      }

      // Collect fallback top-level dates if not duplicated in importantDates
      const fallbackDefs = [
        { type: 'application_opening', title: 'Application Window Opens', val: exam.registrationStartDate },
        { type: 'application_closing', title: 'Application Deadline', val: exam.registrationEndDate },
        { type: 'admit_card_release', title: 'Admit Card Available', val: exam.admitCardRelease },
        { type: 'examination', title: 'Examination Date', val: exam.examDate }
      ];

      fallbackDefs.forEach((fb) => {
        if (!fb.val) return;
        const d = new Date(fb.val);
        if (isNaN(d.getTime())) return;

        const key = `${exam._id}_${fb.type}_${d.toISOString()}`;
        if (seenEventKeys.has(key)) return;
        seenEventKeys.add(key);

        if (selectedEventType !== 'all' && fb.type !== selectedEventType) return;

        list.push({
          id: key,
          eventType: fb.type,
          title: fb.title,
          dateObj: d,
          isTentative: false,
          officialSourceUrl: exam.officialWebsite || '',
          description: '',
          exam
        });
      });
    });

    // Chronological sorting (earliest first)
    return list.sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime());
  }, [exams, trackedExamMap, filterTrackedOnly, selectedStream, selectedEventType, searchQuery]);

  function getEventFallbackTitle(type) {
    switch (type) {
      case 'application_closing': return 'Application Deadline';
      case 'application_opening': return 'Registration Opens';
      case 'examination': return 'Entrance Examination';
      case 'admit_card_release': return 'Admit Card Release';
      case 'result': return 'Result Declaration';
      case 'counselling_start': return 'Counselling / Allotment';
      default: return 'Exam Event';
    }
  }

  // Today reference in Asia/Kolkata context
  const now = new Date();
  const todayZero = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  // Calculations for Summary Cards
  const summaryCounts = useMemo(() => {
    let deadlines = 0;
    let examsCount = 0;
    let admitCards = 0;
    let counselling = 0;

    allEvents.forEach((ev) => {
      const isUpcoming = ev.dateObj.getTime() >= todayZero.getTime();
      if (!isUpcoming) return;

      if (ev.eventType === 'application_closing') deadlines++;
      else if (ev.eventType === 'examination') examsCount++;
      else if (ev.eventType === 'admit_card_release') admitCards++;
      else if (ev.eventType === 'counselling_start' || ev.eventType === 'counselling_round') counselling++;
    });

    return { deadlines, examsCount, admitCards, counselling };
  }, [allEvents, todayZero]);

  // Urgent upcoming deadlines (within next 30 days, sorted nearest)
  const urgentDeadlines = useMemo(() => {
    return allEvents
      .filter((ev) => {
        const diffMs = ev.dateObj.getTime() - todayZero.getTime();
        const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
        return diffDays >= 0 && diffDays <= 45;
      })
      .slice(0, 6);
  }, [allEvents, todayZero]);

  // Calendar dates matrix calculations
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthName = currentDate.toLocaleString('en-IN', {
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata'
  });

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleToday = () => {
    const today = new Date();
    setCurrentDate(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedDate(new Date(today.getFullYear(), today.getMonth(), today.getDate()));
  };

  // Color & Badge Tokens
  const getEventBadgeStyle = (eventType) => {
    switch (eventType) {
      case 'application_closing':
        return { bg: '#fff1f2', color: '#e11d48', border: '#fecdd3', label: 'Deadline' };
      case 'examination':
        return { bg: '#eff6ff', color: '#2563eb', border: '#bfdbfe', label: 'Exam Day' };
      case 'admit_card_release':
        return { bg: '#fffbeb', color: '#d97706', border: '#fde68a', label: 'Admit Card' };
      case 'application_opening':
      case 'counselling_start':
      case 'counselling_round':
        return { bg: '#ecfdf5', color: '#059669', border: '#a7f3d0', label: 'Milestone' };
      case 'result':
        return { bg: '#f0fdfa', color: '#0d9488', border: '#99f6e4', label: 'Result' };
      default:
        return { bg: '#f8fafc', color: '#475569', border: '#e2e8f0', label: 'Event' };
    }
  };

  const formatDateIndian = (d) => {
    return d.toLocaleDateString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const getRelativeDayText = (dateObj) => {
    const targetZero = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
    const diff = Math.round((targetZero.getTime() - todayZero.getTime()) / (1000 * 60 * 60 * 24));

    if (diff < 0) return `${Math.abs(diff)} days ago`;
    if (diff === 0) return 'Today!';
    if (diff === 1) return 'Tomorrow';
    if (diff <= 7) return `In ${diff} days`;
    if (diff <= 30) return `In ${Math.ceil(diff / 7)} weeks`;
    return `In ${Math.round(diff / 30)} months`;
  };

  // Events on the currently selected calendar date
  const selectedDateEvents = useMemo(() => {
    if (!selectedDate) return [];
    const selUTC = Date.UTC(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
    return allEvents.filter((ev) => {
      const evUTC = Date.UTC(ev.dateObj.getFullYear(), ev.dateObj.getMonth(), ev.dateObj.getDate());
      return evUTC === selUTC;
    });
  }, [allEvents, selectedDate]);

  const handleOpenExamDetails = (exam) => {
    setModalExam(exam);
    setIsModalOpen(true);
    if (onSelectExam) onSelectExam(exam);
  };

  const handleToggleTrack = async (exam) => {
    const existing = trackedExamMap.get(exam._id);
    try {
      if (existing) {
        await studentApi.untrackExam(exam._id);
      } else {
        await studentApi.trackExam({
          examId: exam._id,
          reminderOffsets: [7, 3, 1, 0],
          selectedEventTypes: ['application_closing', 'admit_card_release', 'examination', 'result']
        });
      }
      if (onTrackingUpdated) onTrackingUpdated();
    } catch (err) {
      console.error('Failed to toggle tracking:', err);
    }
  };

  const handleClearFilters = () => {
    setFilterTrackedOnly(false);
    setSelectedStream('All Streams');
    setSelectedEventType('all');
    setSearchQuery('');
  };

  return (
    <div style={{ animation: 'fadeIn 0.25s ease-out' }}>
      {/* 1. PAGE HEADER & SUBTITLE */}
      <div style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em', margin: 0 }}>
            Examination & Admission Planner
          </h1>
          <span style={{
            fontSize: '0.72rem',
            fontWeight: 700,
            backgroundColor: '#eff6ff',
            color: '#2563eb',
            padding: '0.15rem 0.55rem',
            borderRadius: '6px',
            border: '1px solid #bfdbfe'
          }}>
            Asia/Kolkata
          </span>
        </div>
        <p style={{ fontSize: '0.92rem', color: '#64748b', margin: 0, lineHeight: 1.5 }}>
          Stay informed about important entrance examination dates and plan your next academic step.
        </p>
      </div>

      {/* 2. SECTION A: UPCOMING EVENTS OVERVIEW (COMPACT SUMMARY CARDS) */}
      <div className="disha-kpi-grid">
        {/* Card 1: Upcoming Deadlines */}
        <div
          onClick={() => setSelectedEventType('application_closing')}
          className="admin-card disha-kpi-card"
          style={{
            cursor: 'pointer',
            borderLeft: '4px solid #e11d48',
            backgroundColor: selectedEventType === 'application_closing' ? '#fff1f2' : '#ffffff'
          }}
        >
          <div className="disha-kpi-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span className="disha-kpi-label" style={{ fontSize: '0.8rem', fontWeight: 700, color: '#e11d48' }}>Upcoming Deadlines</span>
            <div className="disha-kpi-icon-wrap" style={{ display: 'flex', alignItems: 'center' }}>
              <AlertCircle size={18} color="#e11d48" />
            </div>
          </div>
          <div className="disha-kpi-value" style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a' }}>
            {summaryCounts.deadlines}
          </div>
          <div className="disha-kpi-subtext" style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '0.2rem' }}>
            Registration closing alerts
          </div>
        </div>

        {/* Card 2: Upcoming Examinations */}
        <div
          onClick={() => setSelectedEventType('examination')}
          className="admin-card disha-kpi-card"
          style={{
            cursor: 'pointer',
            borderLeft: '4px solid #2563eb',
            backgroundColor: selectedEventType === 'examination' ? '#eff6ff' : '#ffffff'
          }}
        >
          <div className="disha-kpi-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span className="disha-kpi-label" style={{ fontSize: '0.8rem', fontWeight: 700, color: '#2563eb' }}>Upcoming Exams</span>
            <div className="disha-kpi-icon-wrap" style={{ display: 'flex', alignItems: 'center' }}>
              <Award size={18} color="#2563eb" />
            </div>
          </div>
          <div className="disha-kpi-value" style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a' }}>
            {summaryCounts.examsCount}
          </div>
          <div className="disha-kpi-subtext" style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '0.2rem' }}>
            Entrance test dates
          </div>
        </div>

        {/* Card 3: Admit Card Releases */}
        <div
          onClick={() => setSelectedEventType('admit_card_release')}
          className="admin-card disha-kpi-card"
          style={{
            cursor: 'pointer',
            borderLeft: '4px solid #d97706',
            backgroundColor: selectedEventType === 'admit_card_release' ? '#fffbeb' : '#ffffff'
          }}
        >
          <div className="disha-kpi-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span className="disha-kpi-label" style={{ fontSize: '0.8rem', fontWeight: 700, color: '#d97706' }}>Admit Card Releases</span>
            <div className="disha-kpi-icon-wrap" style={{ display: 'flex', alignItems: 'center' }}>
              <FileText size={18} color="#d97706" />
            </div>
          </div>
          <div className="disha-kpi-value" style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a' }}>
            {summaryCounts.admitCards}
          </div>
          <div className="disha-kpi-subtext" style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '0.2rem' }}>
            Hall ticket download windows
          </div>
        </div>

        {/* Card 4: Counselling Events */}
        <div
          onClick={() => setSelectedEventType('counselling_start')}
          className="admin-card disha-kpi-card"
          style={{
            cursor: 'pointer',
            borderLeft: '4px solid #059669',
            backgroundColor: selectedEventType === 'counselling_start' ? '#ecfdf5' : '#ffffff'
          }}
        >
          <div className="disha-kpi-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span className="disha-kpi-label" style={{ fontSize: '0.8rem', fontWeight: 700, color: '#059669' }}>Counselling Events</span>
            <div className="disha-kpi-icon-wrap" style={{ display: 'flex', alignItems: 'center' }}>
              <CheckCircle2 size={18} color="#059669" />
            </div>
          </div>
          <div className="disha-kpi-value" style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a' }}>
            {summaryCounts.counselling}
          </div>
          <div className="disha-kpi-subtext" style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '0.2rem' }}>
            Choice filling & seat allotments
          </div>
        </div>
      </div>

      {/* 3. SECTION B: IMPORTANT UPCOMING DEADLINES ("Don't Miss These Deadlines") */}
      {urgentDeadlines.length > 0 && (
        <div style={{ marginBottom: '2.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ padding: '0.35rem', borderRadius: '8px', backgroundColor: '#fff1f2', color: '#e11d48' }}>
                <Clock size={18} />
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Don't Miss These Deadlines
              </h3>
            </div>
            <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
              Actionable milestones scheduled within the nearest academic cycle
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '1rem'
            }}
          >
            {urgentDeadlines.map((ev) => {
              const diffMs = ev.dateObj.getTime() - todayZero.getTime();
              const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
              const isClosingWithin7Days = diffDays >= 0 && diffDays <= 7;
              const isOverdue = diffDays < 0;
              const isTracked = trackedExamMap.has(ev.exam._id);
              const badgeStyle = getEventBadgeStyle(ev.eventType);

              return (
                <div
                  key={ev.id}
                  className="admin-card"
                  style={{
                    padding: '1.25rem',
                    border: isClosingWithin7Days ? '1.5px solid #fecdd3' : '1px solid #e2e8f0',
                    backgroundColor: isClosingWithin7Days ? '#fffbfb' : '#ffffff',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '0.85rem'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.45rem', gap: '0.5rem' }}>
                      <span style={{
                        fontSize: '0.75rem',
                        fontWeight: 800,
                        color: '#0f172a'
                      }}>
                        {ev.exam.name}
                      </span>
                      <span style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        backgroundColor: badgeStyle.bg,
                        color: badgeStyle.color,
                        padding: '0.15rem 0.5rem',
                        borderRadius: '6px',
                        border: `1px solid ${badgeStyle.border}`
                      }}>
                        {badgeStyle.label}
                      </span>
                    </div>

                    <h4 style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.35rem 0' }}>
                      {ev.title}
                    </h4>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', color: '#64748b' }}>
                      <CalendarIcon size={13} color="#2563eb" />
                      <strong>{formatDateIndian(ev.dateObj)}</strong>
                      {ev.isTentative && (
                        <span style={{ fontSize: '0.68rem', color: '#d97706', fontStyle: 'italic' }}>(Tentative)</span>
                      )}
                    </div>
                  </div>

                  {/* Days remaining badge & Actions */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #f1f5f9', paddingTop: '0.75rem', gap: '0.5rem' }}>
                    <span style={{
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      color: isOverdue ? '#94a3b8' : isClosingWithin7Days ? '#e11d48' : '#059669',
                      backgroundColor: isOverdue ? '#f1f5f9' : isClosingWithin7Days ? '#fee2e2' : '#ecfdf5',
                      padding: '0.15rem 0.5rem',
                      borderRadius: '4px'
                    }}>
                      {isOverdue ? 'Overdue' : diffDays === 0 ? 'Today!' : diffDays === 1 ? 'Tomorrow' : `${diffDays} days left`}
                    </span>

                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button
                        type="button"
                        onClick={() => handleToggleTrack(ev.exam)}
                        style={{
                          padding: '0.35rem 0.65rem',
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          backgroundColor: isTracked ? '#eff6ff' : '#ffffff',
                          color: isTracked ? '#2563eb' : '#64748b',
                          border: `1px solid ${isTracked ? '#bfdbfe' : '#cbd5e1'}`,
                          borderRadius: '6px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem'
                        }}
                      >
                        <Bell size={12} fill={isTracked ? '#2563eb' : 'none'} />
                        {isTracked ? 'Tracked' : 'Track'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenExamDetails(ev.exam)}
                        style={{
                          padding: '0.35rem 0.65rem',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          backgroundColor: '#2563eb',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer'
                        }}
                      >
                        Details
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. DYNAMIC FILTERS TOOLBAR */}
      <div
        className="admin-card"
        style={{
          padding: '1rem 1.25rem',
          marginBottom: '1.75rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          {/* Quick search input */}
          <div style={{ position: 'relative' }}>
            <Search size={15} color="#94a3b8" style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="Search entrance exams..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                padding: '0.45rem 0.85rem 0.45rem 2.2rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.82rem',
                outline: 'none',
                width: '210px'
              }}
            />
          </div>

          {/* Stream Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748b' }}>Stream:</span>
            <select
              value={selectedStream}
              onChange={(e) => setSelectedStream(e.target.value)}
              style={{
                padding: '0.45rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.82rem',
                fontWeight: 600,
                color: '#0f172a',
                outline: 'none',
                backgroundColor: '#ffffff'
              }}
            >
              {STREAM_OPTIONS.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>

          {/* Event Type Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748b' }}>Event:</span>
            <select
              value={selectedEventType}
              onChange={(e) => setSelectedEventType(e.target.value)}
              style={{
                padding: '0.45rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.82rem',
                fontWeight: 600,
                color: '#0f172a',
                outline: 'none',
                backgroundColor: '#ffffff'
              }}
            >
              {EVENT_TYPE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>{opt.label}</option>
              ))}
            </select>
          </div>

          {/* Only My Tracked checkbox */}
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600, color: '#0f172a' }}>
            <input
              type="checkbox"
              checked={filterTrackedOnly}
              onChange={(e) => setFilterTrackedOnly(e.target.checked)}
              style={{ width: '16px', height: '16px', accentColor: '#2563eb' }}
            />
            Show Only Tracked ({trackedExamMap.size})
          </label>
        </div>

        {/* Clear Filters & View Mode Tabs */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          {(filterTrackedOnly || selectedStream !== 'All Streams' || selectedEventType !== 'all' || searchQuery) && (
            <button
              type="button"
              onClick={handleClearFilters}
              style={{
                background: 'none',
                border: 'none',
                color: '#e11d48',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem'
              }}
            >
              <X size={14} /> Clear Filters
            </button>
          )}

          <div
            style={{
              display: 'flex',
              backgroundColor: '#f1f5f9',
              borderRadius: '8px',
              padding: '0.2rem',
              gap: '0.2rem'
            }}
          >
            {[
              { id: 'month', label: 'Monthly Calendar' },
              { id: 'list', label: 'Upcoming Events' },
              { id: 'timeline', label: 'Admission Timeline' }
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setViewMode(mode.id)}
                style={{
                  padding: '0.4rem 0.85rem',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: viewMode === mode.id ? '#ffffff' : 'transparent',
                  color: viewMode === mode.id ? '#2563eb' : '#64748b',
                  fontWeight: viewMode === mode.id ? 700 : 500,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  boxShadow: viewMode === mode.id ? '0 2px 4px rgba(15, 23, 42, 0.08)' : 'none',
                  transition: 'all 0.2s'
                }}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 5. VIEW 1: INTERACTIVE MONTHLY CALENDAR + SELECTED DATE PANEL */}
      {viewMode === 'month' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) 340px',
            gap: '1.5rem',
            alignItems: 'flex-start'
          }}
          className="disha-grid-2col"
        >
          {/* Main Month Grid Card */}
          <div className="admin-card" style={{ padding: '1.5rem', overflowX: 'auto' }}>
            {/* Header: Month name & navigation */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  {monthName}
                </h3>
                <button
                  type="button"
                  onClick={handleToday}
                  style={{
                    padding: '0.3rem 0.75rem',
                    borderRadius: '6px',
                    border: '1px solid #bfdbfe',
                    backgroundColor: '#eff6ff',
                    color: '#2563eb',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Today
                </button>
              </div>

              {/* Prev / Next Month Controls */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    color: '#475569',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer'
                  }}
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    color: '#475569',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer'
                  }}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            {/* Days of week header */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, minmax(90px, 1fr))',
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '10px 10px 0 0',
                textAlign: 'center',
                fontWeight: 700,
                fontSize: '0.76rem',
                color: '#64748b',
                padding: '0.6rem 0'
              }}
            >
              <div>Sun</div>
              <div>Mon</div>
              <div>Tue</div>
              <div>Wed</div>
              <div>Thu</div>
              <div>Fri</div>
              <div>Sat</div>
            </div>

            {/* Calendar Cells Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, minmax(90px, 1fr))',
                gap: '1px',
                backgroundColor: '#e2e8f0',
                border: '1px solid #e2e8f0',
                borderTop: 'none',
                borderRadius: '0 0 10px 10px',
                overflow: 'hidden'
              }}
            >
              {/* Empty leading slots */}
              {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                <div
                  key={`empty-${i}`}
                  style={{
                    minHeight: '105px',
                    backgroundColor: '#fafbfc'
                  }}
                />
              ))}

              {/* Month Days */}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const dayNum = i + 1;
                const cellDate = new Date(year, month, dayNum);
                const cellUTC = Date.UTC(year, month, dayNum);

                // Matches on this date
                const dayEvents = allEvents.filter((ev) => {
                  const evUTC = Date.UTC(ev.dateObj.getFullYear(), ev.dateObj.getMonth(), ev.dateObj.getDate());
                  return evUTC === cellUTC;
                });

                const isToday =
                  now.getDate() === dayNum &&
                  now.getMonth() === month &&
                  now.getFullYear() === year;

                const isSelected =
                  selectedDate &&
                  selectedDate.getDate() === dayNum &&
                  selectedDate.getMonth() === month &&
                  selectedDate.getFullYear() === year;

                return (
                  <div
                    key={`day-${dayNum}`}
                    onClick={() => setSelectedDate(cellDate)}
                    style={{
                      minHeight: '105px',
                      padding: '0.45rem',
                      backgroundColor: isSelected ? '#f0f9ff' : isToday ? '#fafafa' : '#ffffff',
                      border: isSelected ? '2px solid #2563eb' : 'none',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.25rem',
                      transition: 'background 0.2s'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span
                        style={{
                          width: '24px',
                          height: '24px',
                          borderRadius: '50%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.8rem',
                          fontWeight: isToday || isSelected ? 800 : 600,
                          backgroundColor: isToday ? '#2563eb' : isSelected ? '#1e3a8a' : 'transparent',
                          color: isToday || isSelected ? '#ffffff' : '#0f172a'
                        }}
                      >
                        {dayNum}
                      </span>

                      {dayEvents.length > 0 && (
                        <span style={{ fontSize: '0.65rem', fontWeight: 700, color: '#2563eb' }}>
                          {dayEvents.length} event{dayEvents.length > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>

                    {/* Event Chips */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', overflowY: 'hidden' }}>
                      {dayEvents.slice(0, 3).map((ev, evIdx) => {
                        const style = getEventBadgeStyle(ev.eventType);
                        return (
                          <div
                            key={evIdx}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenExamDetails(ev.exam);
                            }}
                            title={`${ev.exam.name}: ${ev.title}`}
                            style={{
                              fontSize: '0.67rem',
                              fontWeight: 700,
                              padding: '0.2rem 0.35rem',
                              borderRadius: '4px',
                              backgroundColor: style.bg,
                              color: style.color,
                              border: `1px solid ${style.border}`,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis'
                            }}
                          >
                            <strong>{ev.exam.name}:</strong> {ev.title}
                          </div>
                        );
                      })}
                      {dayEvents.length > 3 && (
                        <span style={{ fontSize: '0.65rem', color: '#64748b', fontWeight: 600 }}>
                          +{dayEvents.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Legend bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '1rem', flexWrap: 'wrap', fontSize: '0.75rem', color: '#64748b' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#e11d48' }} />
                Deadline
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#2563eb' }} />
                Exam Day
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#d97706' }} />
                Admit Card
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#059669' }} />
                Milestone
              </span>
            </div>
          </div>

          {/* SECTION D: SELECTED DATE EVENT PANEL */}
          <div className="admin-card" style={{ padding: '1.5rem', position: 'sticky', top: '90px' }}>
            <div style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: '0.85rem', marginBottom: '1rem' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#2563eb', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Day Schedule
              </span>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: '0.15rem 0 0 0' }}>
                Events on {formatDateIndian(selectedDate)}
              </h3>
            </div>

            {selectedDateEvents.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {selectedDateEvents.map((ev, idx) => {
                  const style = getEventBadgeStyle(ev.eventType);
                  const isTracked = trackedExamMap.has(ev.exam._id);

                  return (
                    <div
                      key={idx}
                      style={{
                        padding: '1rem',
                        borderRadius: '10px',
                        backgroundColor: '#f8fafc',
                        border: `1px solid ${style.border}`,
                        borderLeft: `4px solid ${style.color}`
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.35rem' }}>
                        <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a' }}>
                          {ev.exam.name}
                        </span>
                        <span style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          backgroundColor: style.bg,
                          color: style.color,
                          padding: '0.1rem 0.45rem',
                          borderRadius: '4px'
                        }}>
                          {style.label}
                        </span>
                      </div>

                      <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.35rem 0' }}>
                        {ev.title}
                      </h4>

                      {ev.description && (
                        <p style={{ fontSize: '0.78rem', color: '#64748b', margin: '0 0 0.5rem 0', lineHeight: 1.4 }}>
                          {ev.description}
                        </p>
                      )}

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.5rem' }}>
                        <button
                          type="button"
                          onClick={() => handleToggleTrack(ev.exam)}
                          style={{
                            background: 'none',
                            border: 'none',
                            padding: 0,
                            color: isTracked ? '#2563eb' : '#64748b',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.3rem'
                          }}
                        >
                          <Bell size={13} fill={isTracked ? '#2563eb' : 'none'} />
                          {isTracked ? 'Tracked' : 'Set Reminder'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenExamDetails(ev.exam)}
                          style={{
                            padding: '0.35rem 0.75rem',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            backgroundColor: '#2563eb',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer'
                          }}
                        >
                          View Exam
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ padding: '2rem 1rem', textAlign: 'center', color: '#64748b' }}>
                <CalendarIcon size={32} color="#cbd5e1" style={{ margin: '0 auto 0.75rem' }} />
                <p style={{ fontSize: '0.85rem', fontWeight: 600, color: '#0f172a', margin: '0 0 0.35rem 0' }}>
                  No examination events scheduled for this date.
                </p>
                <p style={{ fontSize: '0.78rem', color: '#94a3b8', margin: '0 0 1rem 0' }}>
                  Pick another highlighted date or switch to the Upcoming Events list.
                </p>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  style={{
                    padding: '0.45rem 0.95rem',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    backgroundColor: '#eff6ff',
                    color: '#2563eb',
                    border: '1px solid #bfdbfe',
                    borderRadius: '6px',
                    cursor: 'pointer'
                  }}
                >
                  View All Upcoming Events
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 6. VIEW 2: UPCOMING EVENTS VIEW (Grouped by 7 Days, 30 Days, Later) */}
      {viewMode === 'list' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {allEvents.length === 0 ? (
            <div className="admin-card" style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
              <CalendarIcon size={36} color="#cbd5e1" style={{ margin: '0 auto 0.75rem' }} />
              <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                No examination events matching current filters
              </h4>
              <p style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
                Clear search terms or stream filters to explore all nationwide entrance examination timelines.
              </p>
            </div>
          ) : (
            (() => {
              // Group into 7 days, 30 days, and later
              const next7Days = [];
              const next30Days = [];
              const laterEvents = [];
              const pastEvents = [];

              allEvents.forEach((ev) => {
                const diffDays = Math.ceil((ev.dateObj.getTime() - todayZero.getTime()) / (1000 * 60 * 60 * 24));
                if (diffDays < 0) pastEvents.push(ev);
                else if (diffDays <= 7) next7Days.push(ev);
                else if (diffDays <= 30) next30Days.push(ev);
                else laterEvents.push(ev);
              });

              const renderEventGroup = (title, items, badgeColor) => {
                if (items.length === 0) return null;
                return (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.85rem' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: badgeColor }} />
                      <h4 style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                        {title} ({items.length})
                      </h4>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {items.map((ev) => {
                        const style = getEventBadgeStyle(ev.eventType);
                        const relText = getRelativeDayText(ev.dateObj);
                        const isTracked = trackedExamMap.has(ev.exam._id);

                        return (
                          <div
                            key={ev.id}
                            className="admin-card"
                            style={{
                              padding: '1.15rem 1.4rem',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '1rem',
                              flexWrap: 'wrap',
                              borderLeft: `4px solid ${style.color}`
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                              <div
                                style={{
                                  padding: '0.5rem 0.85rem',
                                  borderRadius: '10px',
                                  backgroundColor: style.bg,
                                  border: `1px solid ${style.border}`,
                                  textAlign: 'center',
                                  minWidth: '68px'
                                }}
                              >
                                <span style={{ fontSize: '0.68rem', fontWeight: 800, color: style.color, textTransform: 'uppercase', display: 'block' }}>
                                  {ev.dateObj.toLocaleString('en-IN', { month: 'short' })}
                                </span>
                                <strong style={{ fontSize: '1.3rem', color: style.color, display: 'block', lineHeight: 1.1 }}>
                                  {ev.dateObj.getDate()}
                                </strong>
                              </div>

                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem', flexWrap: 'wrap' }}>
                                  <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#0f172a' }}>
                                    {ev.exam.name}
                                  </span>
                                  <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                                    • {ev.exam.conductingAuthority || 'National Agency'}
                                  </span>
                                  <span style={{
                                    fontSize: '0.68rem',
                                    fontWeight: 700,
                                    backgroundColor: style.bg,
                                    color: style.color,
                                    padding: '0.1rem 0.45rem',
                                    borderRadius: '4px'
                                  }}>
                                    {style.label}
                                  </span>
                                </div>

                                <h4 style={{ fontSize: '0.98rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.25rem 0' }}>
                                  {ev.title}
                                </h4>

                                {ev.description && (
                                  <p style={{ fontSize: '0.8rem', color: '#64748b', margin: 0 }}>
                                    {ev.description}
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Right Actions */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                              <span style={{
                                fontSize: '0.78rem',
                                fontWeight: 700,
                                color: style.color,
                                backgroundColor: style.bg,
                                padding: '0.25rem 0.65rem',
                                borderRadius: '6px'
                              }}>
                                {relText}
                              </span>

                              <button
                                type="button"
                                onClick={() => handleToggleTrack(ev.exam)}
                                style={{
                                  padding: '0.45rem 0.85rem',
                                  fontSize: '0.75rem',
                                  fontWeight: 600,
                                  backgroundColor: isTracked ? '#eff6ff' : '#ffffff',
                                  color: isTracked ? '#2563eb' : '#64748b',
                                  border: `1px solid ${isTracked ? '#bfdbfe' : '#cbd5e1'}`,
                                  borderRadius: '6px',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.35rem'
                                }}
                              >
                                <Bell size={13} fill={isTracked ? '#2563eb' : 'none'} />
                                {isTracked ? 'Tracked' : 'Track'}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleOpenExamDetails(ev.exam)}
                                style={{
                                  padding: '0.45rem 1rem',
                                  fontSize: '0.78rem',
                                  fontWeight: 700,
                                  backgroundColor: '#2563eb',
                                  color: '#ffffff',
                                  border: 'none',
                                  borderRadius: '6px',
                                  cursor: 'pointer'
                                }}
                              >
                                View Details
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              };

              return (
                <>
                  {renderEventGroup('Next 7 Days (Critical)', next7Days, '#e11d48')}
                  {renderEventGroup('Next 30 Days', next30Days, '#2563eb')}
                  {renderEventGroup('Later Milestones', laterEvents, '#059669')}
                  {renderEventGroup('Completed / Archived Dates', pastEvents, '#94a3b8')}
                </>
              );
            })()
          )}
        </div>
      )}

      {/* 7. VIEW 3: ADMISSION TIMELINE (Chronological Stages per Examination) */}
      {viewMode === 'timeline' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {exams
            .filter((e) => !filterTrackedOnly || trackedExamMap.has(e._id))
            .filter((e) => selectedStream === 'All Streams' || e.streamCategory?.toLowerCase() === selectedStream.toLowerCase())
            .filter((e) => !searchQuery.trim() || e.name.toLowerCase().includes(searchQuery.toLowerCase().trim()))
            .map((exam) => {
              const isTracked = trackedExamMap.has(exam._id);

              // Extract real chronological milestones from importantDates and top-level fields
              const milestones = [];
              if (Array.isArray(exam.importantDates) && exam.importantDates.length > 0) {
                exam.importantDates.forEach((it) => {
                  if (it.date) {
                    milestones.push({
                      title: it.title || it.eventType,
                      date: new Date(it.date),
                      isTentative: Boolean(it.isTentative),
                      officialSourceUrl: it.officialSourceUrl || exam.officialWebsite
                    });
                  }
                });
              } else {
                if (exam.registrationStartDate) milestones.push({ title: 'Registration Opens', date: new Date(exam.registrationStartDate), isTentative: false });
                if (exam.registrationEndDate) milestones.push({ title: 'Registration Closes', date: new Date(exam.registrationEndDate), isTentative: false });
                if (exam.admitCardRelease) milestones.push({ title: 'Admit Card Release', date: new Date(exam.admitCardRelease), isTentative: false });
                if (exam.examDate) milestones.push({ title: 'Examination Date', date: new Date(exam.examDate), isTentative: false });
              }

              milestones.sort((a, b) => a.date.getTime() - b.date.getTime());

              return (
                <div key={exam._id} className="admin-card" style={{ padding: '1.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
                        <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                          {exam.name}
                        </h3>
                        {exam.streamCategory && (
                          <span style={{
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            padding: '0.15rem 0.5rem',
                            borderRadius: '4px',
                            backgroundColor: '#eff6ff',
                            color: '#2563eb'
                          }}>
                            {exam.streamCategory}
                          </span>
                        )}
                        {isTracked && (
                          <span style={{
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            backgroundColor: '#ecfdf5',
                            color: '#059669',
                            padding: '0.15rem 0.5rem',
                            borderRadius: '4px'
                          }}>
                            ✓ Tracked
                          </span>
                        )}
                      </div>
                      <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0 }}>
                        {exam.conductingAuthority} {exam.counsellingSchedule ? `• Counselling: ${exam.counsellingSchedule}` : ''}
                      </p>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        type="button"
                        onClick={() => handleToggleTrack(exam)}
                        style={{
                          padding: '0.45rem 0.85rem',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          backgroundColor: isTracked ? '#eff6ff' : '#ffffff',
                          color: isTracked ? '#2563eb' : '#64748b',
                          border: `1px solid ${isTracked ? '#bfdbfe' : '#cbd5e1'}`,
                          borderRadius: '8px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.35rem'
                        }}
                      >
                        <Bell size={13} fill={isTracked ? '#2563eb' : 'none'} />
                        {isTracked ? 'Tracked' : 'Track'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenExamDetails(exam)}
                        style={{
                          padding: '0.45rem 1rem',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          backgroundColor: '#2563eb',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '8px',
                          cursor: 'pointer'
                        }}
                      >
                        Complete Details
                      </button>
                    </div>
                  </div>

                  {/* Milestones Flow Grid */}
                  {milestones.length > 0 ? (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                        gap: '0.85rem'
                      }}
                    >
                      {milestones.map((st, sIdx) => {
                        const isPast = st.date.getTime() < todayZero.getTime();
                        return (
                          <div
                            key={sIdx}
                            style={{
                              padding: '0.85rem',
                              borderRadius: '10px',
                              backgroundColor: isPast ? '#f8fafc' : '#eff6ff',
                              border: `1px solid ${isPast ? '#e2e8f0' : '#bfdbfe'}`,
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '0.25rem'
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontSize: '0.68rem', fontWeight: 800, color: isPast ? '#94a3b8' : '#2563eb', textTransform: 'uppercase' }}>
                                Stage {sIdx + 1}
                              </span>
                              <span style={{
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                color: isPast ? '#64748b' : '#059669'
                              }}>
                                {isPast ? 'Passed' : 'Upcoming'}
                              </span>
                            </div>

                            <strong style={{ fontSize: '0.86rem', color: '#0f172a', lineHeight: 1.3 }}>
                              {st.title}
                            </strong>

                            <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
                              {formatDateIndian(st.date)}
                              {st.isTentative && ' (Tentative)'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p style={{ fontSize: '0.82rem', color: '#94a3b8', fontStyle: 'italic', margin: 0 }}>
                      No structured milestones announced yet. Official schedule pending release.
                    </p>
                  )}
                </div>
              );
            })}
        </div>
      )}

      {/* DETAILED EXAMINATION MODAL */}
      {modalExam && (
        <ExamDetailsModal
          exam={modalExam}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          trackedInfo={trackedExamMap.get(modalExam._id)}
          onTrackingUpdated={() => {
            if (onTrackingUpdated) onTrackingUpdated();
          }}
        />
      )}
    </div>
  );
};

export default ExamCalendar;
