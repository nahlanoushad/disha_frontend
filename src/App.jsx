import React, { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { StudentAuthProvider, useStudentAuth } from './context/StudentAuthContext.jsx';
import AdminLogin from './pages/AdminLogin.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import StudentLogin from './pages/student/StudentLogin.jsx';
import StudentRegister from './pages/student/StudentRegister.jsx';
import StudentDashboard from './pages/student/StudentDashboard.jsx';
import LocationOnboarding from './pages/student/LocationOnboarding.jsx';
import ForgotPassword from './pages/student/ForgotPassword.jsx';
import ResetPassword from './pages/student/ResetPassword.jsx';
import PublicHomePage from './pages/PublicHomePage.jsx';
import PublicCoursesPage from './pages/PublicCoursesPage.jsx';
import PublicCareerDiscoveryPage from './pages/PublicCareerDiscoveryPage.jsx';
import {
  GraduationCap,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  BookOpen,
  Compass,
  Award
} from 'lucide-react';
import { initializeFCM } from './notifications/fcm';

/* =========================================================
   PUBLIC LANDING PAGE
   ========================================================= */

const PublicLanding = ({ onGoToAdmin, onGoToStudent }) => {
  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#fbfaff',
        color: '#1e1035',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'var(--font-sans)',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* Ambient Violet Glow */}
      <div
        style={{
          position: 'absolute',
          top: '-15%',
          left: '20%',
          width: '600px',
          height: '600px',
          background:
            'radial-gradient(circle, rgba(124, 58, 237, 0.12) 0%, rgba(124, 58, 237, 0) 70%)',
          filter: 'blur(80px)',
          pointerEvents: 'none'
        }}
      />

      {/* Top Navbar */}
      <header
        style={{
          height: '74px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 3rem',
          borderBottom: '1.5px solid #ede9fe',
          backgroundColor: '#ffffff',
          position: 'sticky',
          top: 0,
          zIndex: 50,
          boxShadow: '0 1px 3px rgba(124, 58, 237, 0.04)'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.85rem'
          }}
        >
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              background:
                'linear-gradient(135deg, #7c3aed 0%, #8b5cf6 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(124, 58, 237, 0.3)'
            }}
          >
            <GraduationCap size={22} color="#ffffff" />
          </div>

          <span
            style={{
              fontSize: '1.25rem',
              fontWeight: 800,
              letterSpacing: '-0.02em',
              color: '#1e1035'
            }}
          >
            DISHA
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}
        >
          <button
            onClick={onGoToStudent}
            style={{
              padding: '0.6rem 1.15rem',
              fontSize: '0.85rem',
              backgroundColor: 'transparent',
              border: 'none',
              color: '#1e1035',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              transition: 'color 0.2s'
            }}
            onMouseOver={(e) => e.target.style.color = '#7c3aed'}
            onMouseOut={(e) => e.target.style.color = '#1e1035'}
          >
            Student Portal
          </button>
          <button
            onClick={onGoToAdmin}
            className="btn-primary"
            style={{
              padding: '0.6rem 1.15rem',
              fontSize: '0.85rem'
            }}
          >
            <ShieldCheck size={16} />
            Admin Portal
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <main
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: '4rem 1.5rem',
          position: 'relative',
          zIndex: 1
        }}
      >
        <div
          className="badge badge-violet"
          style={{
            marginBottom: '1.5rem',
            padding: '0.4rem 1rem',
            fontSize: '0.8rem'
          }}
        >
          <Sparkles size={14} />
          AI-Powered Higher Education Guidance
        </div>

        <h1
          style={{
            fontSize: 'clamp(2.5rem, 5vw, 4rem)',
            fontWeight: 800,
            letterSpacing: '-0.03em',
            maxWidth: '850px',
            lineHeight: 1.15,
            marginBottom: '1.25rem',
            color: '#1e1035'
          }}
        >
          Navigate Your Higher Education Journey with Confidence
        </h1>

        <p
          style={{
            fontSize: '1.15rem',
            color: '#5b5273',
            maxWidth: '650px',
            marginBottom: '2.5rem',
            lineHeight: 1.6
          }}
        >
          Digital Intelligent System for Higher Education Assistance (DISHA)
          provides personalized college cutoffs, career streams, and entrance
          exam alerts for students.
        </p>

        <div
          style={{
            display: 'flex',
            gap: '1rem',
            flexWrap: 'wrap',
            justifyContent: 'center'
          }}
        >
          <button
            onClick={onGoToAdmin}
            className="btn-primary"
            style={{
              padding: '0.85rem 1.75rem',
              fontSize: '1rem'
            }}
          >
            Enter Admin Portal
            <ArrowRight size={18} />
          </button>
        </div>

        {/* 3 Value Pillars */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '1.5rem',
            maxWidth: '1000px',
            width: '100%',
            marginTop: '4.5rem'
          }}
        >
          <div
            className="glass-panel"
            style={{
              padding: '1.75rem',
              textAlign: 'left'
            }}
          >
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '10px',
                backgroundColor: '#f5f3ff',
                color: '#7c3aed',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1rem',
                border: '1px solid #ddd6fe'
              }}
            >
              <Compass size={22} />
            </div>

            <h3
              style={{
                fontSize: '1.05rem',
                fontWeight: 700,
                color: '#1e1035',
                marginBottom: '0.4rem'
              }}
            >
              Career Pathfinding
            </h3>

            <p
              style={{
                fontSize: '0.85rem',
                color: '#5b5273'
              }}
            >
              Tailored roadmap matching student aptitude and aspirations with
              academic disciplines.
            </p>
          </div>

          <div
            className="glass-panel"
            style={{
              padding: '1.75rem',
              textAlign: 'left'
            }}
          >
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '10px',
                backgroundColor: '#ecfdf5',
                color: '#059669',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1rem',
                border: '1px solid #a7f3d0'
              }}
            >
              <BookOpen size={22} />
            </div>

            <h3
              style={{
                fontSize: '1.05rem',
                fontWeight: 700,
                color: '#1e1035',
                marginBottom: '0.4rem'
              }}
            >
              Institution Catalog
            </h3>

            <p
              style={{
                fontSize: '0.85rem',
                color: '#5b5273'
              }}
            >
              Verified databases of premier colleges, NAAC ratings, seat
              intakes, and fee structures.
            </p>
          </div>

          <div
            className="glass-panel"
            style={{
              padding: '1.75rem',
              textAlign: 'left'
            }}
          >
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '10px',
                backgroundColor: '#fffbeb',
                color: '#d97706',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1rem',
                border: '1px solid #fde68a'
              }}
            >
              <Award size={22} />
            </div>

            <h3
              style={{
                fontSize: '1.05rem',
                fontWeight: 700,
                color: '#1e1035',
                marginBottom: '0.4rem'
              }}
            >
              Entrance Exam Radar
            </h3>

            <p
              style={{
                fontSize: '0.85rem',
                color: '#5b5273'
              }}
            >
              Timely deadline reminders, syllabus trackers, and rank cutoff
              predictions.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

/* =========================================================
   FCM INITIALIZER
   Runs only after the user is authenticated
   ========================================================= */

const FCMInitializer = () => {
  const { isAuthenticated: isStudentAuthenticated } = useStudentAuth();

  useEffect(() => {
    if (!isStudentAuthenticated) {
      return;
    }

    initializeFCM();
  }, [isStudentAuthenticated]);

  return null;
};

/* =========================================================
   MAIN APPLICATION CONTENT
   ========================================================= */

const AppContent = () => {
  const { isAuthenticated: isAdminAuthenticated, isLoading: isAdminLoading } = useAuth();
  const {
    isAuthenticated: isStudentAuthenticated,
    isLoading: isStudentLoading,
    student,
    refreshProfile
  } = useStudentAuth();

  const getNormalizedPath = () => {
    try {
      const rawPath = window.location.pathname.toLowerCase().replace(/\/$/, '') || '/';
      const urlParams = new URLSearchParams(window.location.search);

      // Explicit pathname takes first precedence:
      if (rawPath === '/admin' || rawPath.startsWith('/admin/')) {
        return '/admin';
      }
      if (rawPath === '/student' || rawPath.startsWith('/student/')) {
        return rawPath;
      }
      if (rawPath === '/courses' || rawPath.startsWith('/courses/')) {
        return '/courses';
      }
      if (rawPath === '/career-discovery' || rawPath === '/aptitude' || rawPath.startsWith('/career-discovery/')) {
        return '/career-discovery';
      }
      if (rawPath === '/home') {
        return '/';
      }

      // Query param fallback when on root path '/':
      if (urlParams.get('test_admin_token') || urlParams.get('view') === 'admin' || urlParams.get('view') === 'adminLogin') {
        return '/admin';
      }
      if (urlParams.get('test_student_token') || urlParams.get('view') === 'student') {
        return '/student';
      }

      return rawPath;
    } catch {
      return '/';
    }
  };

  const [currentPath, setCurrentPath] = useState(getNormalizedPath);

  // Sync state on browser back/forward buttons
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(getNormalizedPath());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (toPath) => {
    if (window.location.pathname !== toPath) {
      window.history.pushState({}, '', toPath);
    }
    setCurrentPath(toPath.toLowerCase().replace(/\/$/, '') || '/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // When student authenticates and has a pending assessment, route directly to career discovery
  useEffect(() => {
    if (isStudentAuthenticated && sessionStorage.getItem('disha_pending_assessment')) {
      if (currentPath === '/student/login' || currentPath === '/student/register') {
        navigate('/career-discovery');
      }
    }
  }, [isStudentAuthenticated, currentPath]);

  if (isAdminLoading || isStudentLoading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#fbfaff',
          color: '#1e1035'
        }}
      >
        <div
          style={{
            width: '56px',
            height: '56px',
            borderRadius: '16px',
            background:
              'linear-gradient(135deg, #7c3aed 0%, #8b5cf6 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 8px 24px rgba(124, 58, 237, 0.3)',
            marginBottom: '1.5rem'
          }}
        >
          <GraduationCap size={30} color="#ffffff" />
        </div>

        <div
          className="spinner"
          style={{
            width: '32px',
            height: '32px',
            border: '3px solid #ede9fe',
            borderTopColor: '#7c3aed',
            borderRadius: '50%',
            marginBottom: '1rem'
          }}
        />

        <p
          style={{
            fontSize: '0.9rem',
            color: '#7c6f93'
          }}
        >
          Initializing DISHA Session...
        </p>
      </div>
    );
  }

  /* =======================================================
     1. ADMIN ROUTE: /admin (AND /admin/*)
     ======================================================= */
  if (currentPath === '/admin' || currentPath.startsWith('/admin/')) {
    if (isAdminAuthenticated) {
      return (
        <AdminDashboard
          onNavigateToPublic={() => navigate('/')}
        />
      );
    }
    return (
      <AdminLogin
        onNavigateToPublic={() => navigate('/')}
      />
    );
  }

  /* =======================================================
     2. STUDENT ROUTES: /student, /student/login, /student/register, /student/forgot-password, /student/reset-password
     ======================================================= */
  if (currentPath === '/student/login') {
    if (isStudentAuthenticated) {
      if (sessionStorage.getItem('disha_pending_assessment')) {
        return (
          <PublicCareerDiscoveryPage
            onNavigateToPublic={() => navigate('/')}
            onNavigateToCourses={() => navigate('/courses')}
            onNavigateToLogin={() => navigate('/student/login')}
            onNavigateToRegister={() => navigate('/student/register')}
            onGoToDashboard={() => navigate('/student')}
            isStudentAuthenticated={isStudentAuthenticated}
            isAdminAuthenticated={isAdminAuthenticated}
          />
        );
      }
      if (!student?.locationSetupCompleted) {
        return <LocationOnboarding onComplete={() => refreshProfile()} />;
      }
      return (
        <StudentDashboard
          onNavigateToPublic={() => navigate('/')}
        />
      );
    }
    return (
      <StudentLogin
        onNavigateToRegister={() => navigate('/student/register')}
        onNavigateToPublic={() => navigate('/')}
        onNavigateToForgotPassword={() => navigate('/student/forgot-password')}
      />
    );
  }

  if (currentPath === '/student/forgot-password') {
    return (
      <ForgotPassword
        onNavigateToLogin={() => navigate('/student/login')}
        onNavigateToPublic={() => navigate('/')}
      />
    );
  }

  if (currentPath === '/student/reset-password' || currentPath.startsWith('/student/reset-password/')) {
    return (
      <ResetPassword
        onNavigateToLogin={() => navigate('/student/login')}
        onNavigateToForgotPassword={() => navigate('/student/forgot-password')}
      />
    );
  }

  if (currentPath === '/student/register') {
    if (isStudentAuthenticated) {
      if (sessionStorage.getItem('disha_pending_assessment')) {
        return (
          <PublicCareerDiscoveryPage
            onNavigateToPublic={() => navigate('/')}
            onNavigateToCourses={() => navigate('/courses')}
            onNavigateToLogin={() => navigate('/student/login')}
            onNavigateToRegister={() => navigate('/student/register')}
            onGoToDashboard={() => navigate('/student')}
            isStudentAuthenticated={isStudentAuthenticated}
            isAdminAuthenticated={isAdminAuthenticated}
          />
        );
      }
      if (!student?.locationSetupCompleted) {
        return <LocationOnboarding onComplete={() => refreshProfile()} />;
      }
      return (
        <StudentDashboard
          onNavigateToPublic={() => navigate('/')}
        />
      );
    }
    return (
      <StudentRegister
        onNavigateToLogin={() => navigate('/student/login')}
        onNavigateToPublic={() => navigate('/')}
      />
    );
  }

  if (currentPath === '/student' || currentPath.startsWith('/student/')) {
    if (isStudentAuthenticated) {
      if (!student?.locationSetupCompleted) {
        return <LocationOnboarding onComplete={() => refreshProfile()} />;
      }
      return (
        <StudentDashboard
          onNavigateToPublic={() => navigate('/')}
        />
      );
    }
    return (
      <StudentLogin
        onNavigateToRegister={() => navigate('/student/register')}
        onNavigateToPublic={() => navigate('/')}
        onNavigateToForgotPassword={() => navigate('/student/forgot-password')}
      />
    );
  }

  /* =======================================================
     3. PUBLIC COURSES ROUTE: /courses
     ======================================================= */
  if (currentPath === '/courses' || currentPath.startsWith('/courses/')) {
    return (
      <PublicCoursesPage
        onNavigateToPublic={() => navigate('/')}
        onNavigateToCareerDiscovery={() => navigate('/career-discovery')}
        onNavigateToLogin={() => navigate('/student/login')}
        onNavigateToRegister={() => navigate('/student/register')}
        onGoToDashboard={() => navigate('/student')}
        onGoToAdmin={() => navigate('/admin')}
        isStudentAuthenticated={isStudentAuthenticated}
        isAdminAuthenticated={isAdminAuthenticated}
      />
    );
  }

  /* =======================================================
     4. PUBLIC CAREER DISCOVERY ROUTE: /career-discovery & /aptitude
     ======================================================= */
  if (currentPath === '/career-discovery' || currentPath === '/aptitude' || currentPath.startsWith('/career-discovery/')) {
    return (
      <PublicCareerDiscoveryPage
        onNavigateToPublic={() => navigate('/')}
        onNavigateToCourses={() => navigate('/courses')}
        onNavigateToLogin={() => navigate('/student/login')}
        onNavigateToRegister={() => navigate('/student/register')}
        onGoToDashboard={() => navigate('/student')}
        isStudentAuthenticated={isStudentAuthenticated}
        isAdminAuthenticated={isAdminAuthenticated}
      />
    );
  }

  /* =======================================================
     5. PUBLIC HOMEPAGE: / and /home (DEFAULT)
     ======================================================= */
  return (
    <PublicHomePage
      onGoToAdmin={() => navigate('/admin')}
      onGoToCourses={() => navigate('/courses')}
      onGoToAptitude={() => navigate('/career-discovery')}
      onGoToStudentLogin={() => {
        if (isStudentAuthenticated) {
          navigate('/student');
        } else {
          navigate('/student/login');
        }
      }}
      onGoToStudentRegister={() => {
        if (isStudentAuthenticated) {
          navigate('/student');
        } else {
          navigate('/student/register');
        }
      }}
      isAdminAuthenticated={isAdminAuthenticated}
      isStudentAuthenticated={isStudentAuthenticated}
    />
  );
};

/* =========================================================
   ROOT APP
   ========================================================= */

function App() {
  return (
    <AuthProvider>
      <StudentAuthProvider>
        {/* FCM can safely use useAuth because it is inside AuthProvider */}
        <FCMInitializer />

        {/* Existing DISHA application */}
        <AppContent />
      </StudentAuthProvider>
    </AuthProvider>
  );
}

export default App;