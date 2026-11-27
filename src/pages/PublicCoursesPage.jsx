import React, { useState } from 'react';
import {
  GraduationCap,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  BookOpen,
  Menu,
  X,
  ShieldCheck
} from 'lucide-react';
import CourseExplorer from '../components/student/CourseExplorer.jsx';

const PublicCoursesPage = ({
  onNavigateToPublic = () => {},
  onNavigateToCareerDiscovery = () => {},
  onNavigateToLogin = () => {},
  onNavigateToRegister = () => {},
  onGoToDashboard = () => {},
  onGoToAdmin = () => {},
  isStudentAuthenticated = false,
  isAdminAuthenticated = false
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', color: '#0f172a' }}>
      
      {/* Top Navigation Bar */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 100,
          backgroundColor: '#ffffff',
          borderBottom: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05)'
        }}
      >
        <div
          className="disha-container"
          style={{
            maxWidth: '1360px',
            height: '74px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem'
          }}
        >
          {/* Logo */}
          <div
            onClick={onNavigateToPublic}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              cursor: 'pointer',
              flexShrink: 0
            }}
          >
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '10px',
                backgroundColor: '#1d4ed8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                boxShadow: '0 2px 8px rgba(29, 78, 216, 0.25)',
                flexShrink: 0
              }}
            >
              <GraduationCap size={24} />
            </div>
            <div style={{ whiteSpace: 'nowrap' }}>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, letterSpacing: '-0.02em', color: '#0f172a', lineHeight: 1 }}>
                DISHA
              </div>
              <div style={{ fontSize: '0.7rem', fontWeight: 600, color: '#0d9488', letterSpacing: '0.04em', textTransform: 'uppercase', marginTop: '2px' }}>
                Higher Education Guidance
              </div>
            </div>
          </div>

          {/* Desktop Links */}
          <nav
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '1.25rem',
              flexShrink: 0
            }}
            className="hide-on-mobile"
          >
            <button
              onClick={onNavigateToPublic}
              style={{ background: 'none', border: 'none', fontSize: '0.88rem', fontWeight: 500, color: '#334155', cursor: 'pointer', padding: '0.35rem 0.2rem', transition: 'color 0.15s' }}
              onMouseOver={(e) => (e.target.style.color = '#1d4ed8')}
              onMouseOut={(e) => (e.target.style.color = '#334155')}
            >
              Home
            </button>
            <button
              style={{ background: 'none', border: 'none', fontSize: '0.88rem', fontWeight: 700, color: '#1d4ed8', cursor: 'default', padding: '0.35rem 0.2rem' }}
            >
              Courses
            </button>
            <button
              onClick={onNavigateToCareerDiscovery}
              style={{ background: 'none', border: 'none', fontSize: '0.88rem', fontWeight: 600, color: '#0d9488', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.35rem 0.2rem' }}
              onMouseOver={(e) => (e.target.style.color = '#0f766e')}
              onMouseOut={(e) => (e.target.style.color = '#0d9488')}
            >
              <Sparkles size={14} />
              Career Guidance
            </button>
          </nav>

          {/* Action Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexShrink: 0 }} className="hide-on-mobile">
            {isStudentAuthenticated ? (
              <button
                onClick={onGoToDashboard}
                className="disha-btn-primary"
                style={{ padding: '0.5rem 0.95rem', fontSize: '0.86rem' }}
              >
                Student Dashboard
                <ArrowRight size={15} />
              </button>
            ) : (
              <>
                <button
                  onClick={onNavigateToLogin}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#1e293b',
                    fontWeight: 600,
                    fontSize: '0.86rem',
                    cursor: 'pointer',
                    padding: '0.45rem 0.75rem',
                    borderRadius: '8px',
                    transition: 'all 0.15s'
                  }}
                  onMouseOver={(e) => (e.target.style.backgroundColor = '#f1f5f9')}
                  onMouseOut={(e) => (e.target.style.backgroundColor = 'transparent')}
                >
                  Student Sign In
                </button>
                <button
                  onClick={onNavigateToRegister}
                  className="disha-btn-primary"
                  style={{ padding: '0.5rem 0.95rem', fontSize: '0.86rem' }}
                >
                  Get Started
                  <ArrowRight size={15} />
                </button>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{
              background: 'none',
              border: 'none',
              color: '#0f172a',
              cursor: 'pointer',
              padding: '0.5rem'
            }}
            className="show-on-mobile"
          >
            {mobileMenuOpen ? <X size={26} /> : <Menu size={26} />}
          </button>
        </div>

        {/* Mobile Dropdown */}
        {mobileMenuOpen && (
          <div
            style={{
              backgroundColor: '#ffffff',
              borderTop: '1px solid #e2e8f0',
              padding: '1.25rem 1.5rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem',
              boxShadow: '0 8px 16px rgba(0,0,0,0.06)'
            }}
          >
            <button
              onClick={() => { setMobileMenuOpen(false); onNavigateToPublic(); }}
              style={{ background: 'none', border: 'none', textAlign: 'left', fontSize: '1rem', fontWeight: 500, color: '#334155', padding: '0.4rem 0' }}
            >
              Home
            </button>
            <button
              onClick={() => { setMobileMenuOpen(false); onNavigateToCareerDiscovery(); }}
              style={{ background: 'none', border: 'none', textAlign: 'left', fontSize: '1rem', fontWeight: 600, color: '#0d9488', padding: '0.4rem 0', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <Sparkles size={16} /> Career Guidance
            </button>
            <div style={{ height: '1px', backgroundColor: '#e2e8f0', margin: '0.5rem 0' }} />
            {isStudentAuthenticated ? (
              <button
                onClick={() => { setMobileMenuOpen(false); onGoToDashboard(); }}
                className="disha-btn-primary"
                style={{ width: '100%', padding: '0.65rem' }}
              >
                Go to Student Dashboard
              </button>
            ) : (
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  onClick={() => { setMobileMenuOpen(false); onNavigateToLogin(); }}
                  className="btn-outline"
                  style={{ flex: 1, padding: '0.65rem', fontSize: '0.9rem' }}
                >
                  Sign In
                </button>
                <button
                  onClick={() => { setMobileMenuOpen(false); onNavigateToRegister(); }}
                  className="disha-btn-primary"
                  style={{ flex: 1, padding: '0.65rem', fontSize: '0.9rem' }}
                >
                  Register
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Hero Header Strip */}
      <div
        style={{
          backgroundColor: '#eff6ff',
          borderBottom: '1px solid #dbeafe',
          padding: '2.5rem 1.5rem'
        }}
      >
        <div className="disha-container" style={{ maxWidth: '1360px' }}>
          <button
            onClick={onNavigateToPublic}
            style={{
              background: 'none',
              border: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              color: '#1d4ed8',
              fontSize: '0.86rem',
              fontWeight: 600,
              cursor: 'pointer',
              marginBottom: '1rem',
              padding: 0
            }}
          >
            <ArrowLeft size={16} /> Back to DISHA Home
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                backgroundColor: '#ffffff',
                border: '1px solid #bfdbfe',
                padding: '0.25rem 0.75rem',
                borderRadius: '9999px',
                fontSize: '0.78rem',
                fontWeight: 700,
                color: '#1d4ed8'
              }}
            >
              <BookOpen size={13} />
              Public Course Explorer
            </span>
          </div>

          <h1
            style={{
              fontSize: 'clamp(1.75rem, 3.5vw, 2.5rem)',
              fontWeight: 800,
              color: '#1e3a8a',
              letterSpacing: '-0.02em',
              marginBottom: '0.5rem'
            }}
          >
            Undergraduate Degree Programs
          </h1>

          <p
            style={{
              fontSize: '1rem',
              color: '#3b82f6',
              maxWidth: '750px',
              lineHeight: 1.5
            }}
          >
            Search verified 3-year and 4-year degree programs across Technology, Medicine, Commerce, Science, and Humanities. View eligibility, durations, and career pathways.
          </p>
        </div>
      </div>

      {/* Main Content Area: CourseExplorer */}
      <main style={{ flex: 1, padding: '2.5rem 0' }}>
        <div className="disha-container" style={{ maxWidth: '1360px' }}>
          <CourseExplorer onSelectCollege={() => {}} />
        </div>
      </main>

      {/* Footer */}
      <footer style={{ backgroundColor: '#f8fafc', borderTop: '1px solid #e2e8f0', padding: '2rem 1.5rem', textAlign: 'center' }}>
        <div className="disha-container" style={{ maxWidth: '1360px', color: '#64748b', fontSize: '0.85rem' }}>
          DISHA — Digital Intelligent System for Higher Education Assistance. Verified academic programs for Plus Two students.
        </div>
      </footer>

    </div>
  );
};

export default PublicCoursesPage;
