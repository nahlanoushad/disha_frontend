import React, { useEffect, useState, useRef } from 'react';
import { Megaphone, Play, Pause, ChevronRight, Sparkles, ExternalLink, Calendar } from 'lucide-react';
import { studentApi } from '../../services/studentApi.js';

/**
 * AdmissionTicker - Top Breaking-News & Entrance Exam Announcement Ticker
 * 
 * - Seamless horizontal news marquee
 * - Displays live entrance exams, registration deadlines, and test dates
 * - Pause on hover or manual pause/resume toggle for accessibility
 * - Opens exam details callback or links directly
 * - Respects prefers-reduced-motion
 */
const AdmissionTicker = ({ onSelectExam, className = '' }) => {
  const [items, setItems] = useState([]);
  const [isPaused, setIsPaused] = useState(false);
  const [loading, setLoading] = useState(true);
  const tickerTrackRef = useRef(null);

  useEffect(() => {
    let isMounted = true;

    const fetchAnnouncements = async () => {
      try {
        const response = await studentApi.getEntranceExams();
        const exams = response.data?.entranceExams || response.data?.exams || (Array.isArray(response.data) ? response.data : []);
        
        const extracted = [];
        const now = new Date();

        exams.forEach(exam => {
          const name = exam.name || exam.shortName || exam.title || 'Exam';

          // Registration closing deadline
          if (exam.registrationEndDate) {
            const regDate = new Date(exam.registrationEndDate);
            extracted.push({
              id: `${exam._id || exam.id}-reg`,
              examId: exam._id || exam.id,
              examData: exam,
              badge: 'REGISTRATION DEADLINE',
              badgeColor: '#dc2626',
              badgeBg: '#fef2f2',
              title: `${name} Registration Closing`,
              dateStr: regDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
              isUrgent: regDate > now && (regDate - now) < (7 * 24 * 60 * 60 * 1000)
            });
          }

          // Exam Conduct Date
          if (exam.examDate) {
            const examDate = new Date(exam.examDate);
            extracted.push({
              id: `${exam._id || exam.id}-date`,
              examId: exam._id || exam.id,
              examData: exam,
              badge: 'EXAM DATE',
              badgeColor: '#2563eb',
              badgeBg: '#eff6ff',
              title: `${name} Examination Schedule`,
              dateStr: examDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
              isUrgent: false
            });
          }

          // Admit Card Release
          if (exam.admitCardRelease) {
            const admitDate = new Date(exam.admitCardRelease);
            extracted.push({
              id: `${exam._id || exam.id}-admit`,
              examId: exam._id || exam.id,
              examData: exam,
              badge: 'ADMIT CARD',
              badgeColor: '#0d9488',
              badgeBg: '#f0fdfa',
              title: `${name} Admit Card Release`,
              dateStr: admitDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
              isUrgent: false
            });
          }
        });

        // Fallback default announcements if no exams found
        if (extracted.length === 0) {
          extracted.push(
            {
              id: 'def-1',
              badge: 'ADMISSION UPDATE',
              badgeColor: '#2563eb',
              badgeBg: '#eff6ff',
              title: 'Kerala Engineering Architecture Medical (KEAM) Admissions Portal Open',
              dateStr: 'Active Now',
              isUrgent: false
            },
            {
              id: 'def-2',
              badge: 'CAREER GUIDANCE',
              badgeColor: '#0d9488',
              badgeBg: '#f0fdfa',
              title: 'Plus Two Higher Secondary Career Assessment & Stream Selector Available',
              dateStr: 'Live',
              isUrgent: false
            }
          );
        }

        if (isMounted) {
          setItems(extracted);
          setLoading(false);
        }
      } catch (err) {
        console.warn('AdmissionTicker fetch failed, using fallback:', err.message);
        if (isMounted) {
          setItems([
            {
              id: 'def-fallback',
              badge: 'ADMISSION UPDATES',
              badgeColor: '#2563eb',
              badgeBg: '#eff6ff',
              title: 'Explore Higher Education Programs, Government Quotas & Entrance Dates',
              dateStr: '2026-27 Session',
              isUrgent: false
            }
          ]);
          setLoading(false);
        }
      }
    };

    fetchAnnouncements();
    return () => { isMounted = false; };
  }, []);

  if (loading && items.length === 0) return null;

  return (
    <div 
      className={`disha-ticker-container ${className}`}
      role="region"
      aria-label="DISHA Live Admission and Exam Announcements"
      style={{
        background: 'linear-gradient(90deg, #0b1329 0%, #0f172a 100%)',
        color: '#f8fafc',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        fontSize: '0.82rem',
        position: 'relative',
        zIndex: 50,
        overflow: 'hidden'
      }}
    >
      <div 
        style={{
          maxWidth: '1440px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          padding: '0.45rem 1rem',
          minHeight: '38px',
          gap: '0.75rem'
        }}
      >
        {/* Ticker Badge / Label */}
        <div 
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
            color: '#ffffff',
            padding: '0.2rem 0.65rem',
            borderRadius: '9999px',
            fontWeight: 700,
            fontSize: '0.72rem',
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            boxShadow: '0 2px 8px rgba(37, 99, 235, 0.4)',
            flexShrink: 0,
            whiteSpace: 'nowrap'
          }}
        >
          <span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#4ade80', animation: 'disha-pulse 2s infinite' }} />
          <span>ADMISSION UPDATES</span>
        </div>

        {/* Ticker Track Marquee */}
        <div 
          style={{
            flex: 1,
            overflow: 'hidden',
            position: 'relative',
            maskImage: 'linear-gradient(to right, transparent, black 20px, black calc(100% - 20px), transparent)',
            WebkitMaskImage: 'linear-gradient(to right, transparent, black 20px, black calc(100% - 20px), transparent)'
          }}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocus={() => setIsPaused(true)}
          onBlur={() => setIsPaused(false)}
        >
          <div 
            ref={tickerTrackRef}
            className={`disha-ticker-marquee ${isPaused ? 'is-paused' : ''}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              whiteSpace: 'nowrap',
              gap: '2.5rem'
            }}
          >
            {/* Render 2 identical loops to make seamless continuous scroll */}
            {[...items, ...items].map((item, idx) => (
              <div 
                key={`${item.id}-${idx}`}
                className="disha-ticker-item"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  cursor: item.examData ? 'pointer' : 'default',
                  transition: 'opacity 0.2s ease'
                }}
                onClick={() => {
                  if (item.examData && onSelectExam) {
                    onSelectExam(item.examData);
                  }
                }}
                tabIndex={0}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && item.examData && onSelectExam) {
                    e.preventDefault();
                    onSelectExam(item.examData);
                  }
                }}
              >
                <span 
                  style={{
                    backgroundColor: item.badgeBg || 'rgba(37, 99, 235, 0.2)',
                    color: item.badgeColor || '#60a5fa',
                    padding: '0.12rem 0.45rem',
                    borderRadius: '4px',
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    letterSpacing: '0.02em'
                  }}
                >
                  {item.badge}
                </span>

                <span style={{ color: '#f1f5f9', fontWeight: 500 }}>
                  {item.title}
                </span>

                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', color: '#94a3b8', fontSize: '0.75rem' }}>
                  <Calendar size={12} color="#64748b" />
                  {item.dateStr}
                </span>

                {item.examData && (
                  <span style={{ color: '#38bdf8', display: 'inline-flex', alignItems: 'center', fontSize: '0.72rem', fontWeight: 600 }}>
                    Details <ChevronRight size={12} />
                  </span>
                )}

                <span style={{ color: '#334155', margin: '0 0.5rem' }}>•</span>
              </div>
            ))}
          </div>
        </div>

        {/* Marquee Pause / Play Control */}
        <button
          type="button"
          onClick={() => setIsPaused(!isPaused)}
          aria-label={isPaused ? "Resume ticker animation" : "Pause ticker animation"}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#94a3b8',
            cursor: 'pointer',
            padding: '0.25rem',
            borderRadius: '4px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'color 0.2s ease',
            flexShrink: 0
          }}
          onMouseEnter={(e) => e.currentTarget.style.color = '#ffffff'}
          onMouseLeave={(e) => e.currentTarget.style.color = '#94a3b8'}
          title={isPaused ? "Resume announcements" : "Pause announcements"}
        >
          {isPaused ? <Play size={13} fill="currentColor" /> : <Pause size={13} fill="currentColor" />}
        </button>
      </div>
    </div>
  );
};

export default AdmissionTicker;
