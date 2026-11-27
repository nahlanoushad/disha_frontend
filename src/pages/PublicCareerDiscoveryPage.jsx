import React, { useState } from 'react';
import {
  GraduationCap,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Menu,
  X,
  Compass
} from 'lucide-react';
import AptitudeAssessment from '../components/student/AptitudeAssessment.jsx';

const PublicCareerDiscoveryPage = ({
  onNavigateToPublic = () => {},
  onNavigateToCourses = () => {},
  onNavigateToLogin = () => {},
  onNavigateToRegister = () => {},
  onGoToDashboard = () => {},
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
              onClick={onNavigateToCourses}
              style={{ background: 'none', border: 'none', fontSize: '0.88rem', fontWeight: 500, color: '#334155', cursor: 'pointer', padding: '0.35rem 0.2rem', transition: 'color 0.15s' }}
              onMouseOver={(e) => (e.target.style.color = '#1d4ed8')}
              onMouseOut={(e) => (e.target.style.color = '#334155')}
            >
              Courses
            </button>
            <button
              style={{ background: 'none', border: 'none', fontSize: '0.88rem', fontWeight: 700, color: '#0d9488', cursor: 'default', display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.35rem 0.2rem' }}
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
              onClick={() => { setMobileMenuOpen(false); onNavigateToCourses(); }}
              style={{ background: 'none', border: 'none', textAlign: 'left', fontSize: '1rem', fontWeight: 500, color: '#334155', padding: '0.4rem 0' }}
            >
              Courses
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
          backgroundColor: '#f0fdfa',
          borderBottom: '1px solid #ccfbf1',
          padding: '2.5rem 1.5rem'
        }}
      >
        <div className="disha-container" style={{ maxWidth: '1000px' }}>
          <button
            onClick={onNavigateToPublic}
            style={{
              background: 'none',
              border: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              color: '#0d9488',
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
                border: '1px solid #99f6e4',
                padding: '0.25rem 0.75rem',
                borderRadius: '9999px',
                fontSize: '0.78rem',
                fontWeight: 700,
                color: '#0d9488'
              }}
            >
              <Compass size={13} />
              Career Discovery Assessment
            </span>
          </div>

          <h1
            style={{
              fontSize: 'clamp(1.75rem, 3.5vw, 2.5rem)',
              fontWeight: 800,
              color: '#134e4a',
              letterSpacing: '-0.02em',
              marginBottom: '0.5rem'
            }}
          >
            Discover Your Higher Education Path
          </h1>

          <p
            style={{
              fontSize: '1rem',
              color: '#0f766e',
              maxWidth: '750px',
              lineHeight: 1.5
            }}
          >
            Answer straightforward questions about what you studied in Plus Two and what kind of work excites you. Complete the assessment to unlock personalized undergraduate degree recommendations.
          </p>
        </div>
      </div>

      {/* Main Content Area: AptitudeAssessment */}
      <main style={{ flex: 1, padding: '2.5rem 1rem' }}>
        <div className="disha-container" style={{ maxWidth: '960px' }}>
          <AptitudeAssessment
            initialView="question"
            onRequireAuth={onNavigateToLogin}
            onNavigateToCourse={onNavigateToCourses}
          />
        </div>
      </main>

      {/* Footer */}
      <footer style={{ backgroundColor: '#f8fafc', borderTop: '1px solid #e2e8f0', padding: '2rem 1.5rem', textAlign: 'center' }}>
        <div className="disha-container" style={{ maxWidth: '1000px', color: '#64748b', fontSize: '0.85rem' }}>
          DISHA — Digital Intelligent System for Higher Education Assistance. Psychometric career interest alignment for Plus Two students.
        </div>
      </footer>

    </div>
  );
};

export default PublicCareerDiscoveryPage;
