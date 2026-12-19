import React, { useState, useEffect } from 'react';
import {
  X,
  BookOpen,
  Clock,
  CheckCircle2,
  Award,
  Briefcase,
  Building2,
  MapPin,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  AlertCircle,
  Search,
  Globe,
  RefreshCw,
  Scale,
  Bookmark,
  Check
} from 'lucide-react';
import { useStudentAuth } from '../../context/StudentAuthContext.jsx';
import studentApi from '../../services/studentApi.js';
import LocationChangeModal from './LocationChangeModal.jsx';

const CourseDetailsModal = ({
  course,
  onClose,
  onSelectCollege,
  onCompareCollege,
  comparisonList = []
}) => {
  const { student, refreshProfile } = useStudentAuth();

  // Baseline location from student profile or default fallback
  const getInitialLocation = () => {
    if (student?.location?.displayName) {
      return student.location;
    }
    return {
      displayName: student?.location?.city
        ? `${student.location.city}, ${student.location.state || 'Kerala'}`
        : 'Perinthalmanna, Kerala',
      city: student?.location?.city || 'Perinthalmanna',
      district: student?.location?.district || 'Malappuram',
      state: student?.location?.state || 'Kerala',
      country: 'India',
      coordinates: {
        latitude: student?.location?.coordinates?.latitude ?? 10.9760,
        longitude: student?.location?.coordinates?.longitude ?? 76.2254
      }
    };
  };

  const [searchLocation, setSearchLocation] = useState(getInitialLocation);
  const [isTemporaryLocation, setIsTemporaryLocation] = useState(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [geoScope, setGeoScope] = useState('nearby'); // 'nearby', 'district', 'state', 'all_india'
  const [colleges, setColleges] = useState([]);
  const [loadingColleges, setLoadingColleges] = useState(false);
  const [collegeError, setCollegeError] = useState(null);
  const [isSavingDefault, setIsSavingDefault] = useState(false);
  const [savedSuccessMsg, setSavedSuccessMsg] = useState('');
  const [bookmarkedColleges, setBookmarkedColleges] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('disha_saved_colleges') || '[]');
    } catch {
      return [];
    }
  });

  // Lock background scrolling when course modal is open
  useEffect(() => {
    if (course) {
      document.body.style.overflow = 'hidden';
      document.body.classList.add('disha-modal-open');
    }
    return () => {
      document.body.style.overflow = '';
      document.body.classList.remove('disha-modal-open');
    };
  }, [course]);

  // Keep search location aligned with student profile unless temporary location was picked
  useEffect(() => {
    if (student?.location && !isTemporaryLocation) {
      setSearchLocation(getInitialLocation());
    }
  }, [student?.location]);

  // Fetch colleges whenever course, search location, or geographical scope changes
  useEffect(() => {
    if (course?.name) {
      fetchCollegesForCourse();
    }
  }, [course?.name, searchLocation, geoScope]);

  const fetchCollegesForCourse = async () => {
    setLoadingColleges(true);
    setCollegeError(null);
    try {
      const params = {
        course: course.name,
        format: 'envelope',
        sort: 'distance'
      };

      if (geoScope === 'nearby') {
        if (searchLocation?.coordinates?.latitude) {
          params.lat = searchLocation.coordinates.latitude;
          params.lng = searchLocation.coordinates.longitude;
        }
        if (searchLocation?.city) params.studentCity = searchLocation.city;
        if (searchLocation?.district) params.studentDistrict = searchLocation.district;
        if (searchLocation?.state) params.studentState = searchLocation.state;
        params.maxDistance = '60'; // 60 km radius
      } else if (geoScope === 'district') {
        if (searchLocation?.district) {
          params.district = searchLocation.district;
        } else if (searchLocation?.city) {
          params.district = searchLocation.city;
        }
        if (searchLocation?.coordinates?.latitude) {
          params.lat = searchLocation.coordinates.latitude;
          params.lng = searchLocation.coordinates.longitude;
        }
      } else if (geoScope === 'state') {
        params.state = searchLocation?.state || 'Kerala';
        if (searchLocation?.coordinates?.latitude) {
          params.lat = searchLocation.coordinates.latitude;
          params.lng = searchLocation.coordinates.longitude;
        }
      } else if (geoScope === 'all_india') {
        // No location filter, retrieve everywhere offering this course
        params.state = 'all';
      }

      const res = await studentApi.getColleges(params);
      let list = [];
      if (Array.isArray(res)) {
        list = res;
      } else if (res?.data?.colleges) {
        list = res.data.colleges;
      }
      setColleges(list);
    } catch (err) {
      console.warn('Could not load offering colleges for course:', err);
      setCollegeError('Could not retrieve colleges for this course. Please try again.');
      setColleges([]);
    } finally {
      setLoadingColleges(false);
    }
  };

  // Temporary location change handler from modal
  const handleApplyTemporaryLocation = (loc) => {
    setSearchLocation(loc);
    setIsTemporaryLocation(true);
    setIsLocationModalOpen(false);
  };

  // Permanent save as student's default location
  const handleSaveAsDefault = async (locToSave = searchLocation) => {
    setIsSavingDefault(true);
    try {
      const payload = {
        displayName: locToSave.displayName || `${locToSave.city || ''}, ${locToSave.state || ''}`,
        locality: locToSave.locality || '',
        city: locToSave.city || '',
        district: locToSave.district || '',
        state: locToSave.state || '',
        country: locToSave.country || 'India',
        pincode: locToSave.pincode || '',
        coordinates: locToSave.coordinates || { latitude: null, longitude: null },
        source: 'user_selected'
      };

      await studentApi.updateLocation(payload);
      if (refreshProfile) await refreshProfile();
      setIsTemporaryLocation(false);
      setSavedSuccessMsg('Saved as your default location!');
      setTimeout(() => setSavedSuccessMsg(''), 4000);
    } catch (err) {
      alert(err.message || 'Failed to save default location.');
    } finally {
      setIsSavingDefault(false);
    }
  };

  const handleToggleBookmark = (col) => {
    setBookmarkedColleges((prev) => {
      const exists = prev.some((c) => c._id === col._id);
      let updated;
      if (exists) {
        updated = prev.filter((c) => c._id !== col._id);
      } else {
        updated = [...prev, col];
      }
      try {
        localStorage.setItem('disha_saved_colleges', JSON.stringify(updated));
      } catch (err) {
        console.warn('Could not save to bookmarks:', err);
      }
      return updated;
    });
  };

  if (!course) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'clamp(0.5rem, 2vw, 1.25rem)',
        animation: 'fadeIn 0.25s ease-out'
      }}
      onClick={onClose}
    >
      <div
        className="disha-modal-dialog"
        style={{
          width: '100%',
          maxWidth: '840px',
          maxHeight: '90vh',
          backgroundColor: '#ffffff',
          borderRadius: '20px',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)',
          overflow: 'hidden',
          border: '1px solid #e2e8f0'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '1.5rem 2rem',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)'
              }}
            >
              <BookOpen size={24} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#2563eb', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {course.category?.name || 'Higher Secondary Discipline'}
                </span>
                {course.duration && (
                  <span style={{
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    backgroundColor: '#eff6ff',
                    color: '#1d4ed8',
                    padding: '0.1rem 0.5rem',
                    borderRadius: '6px',
                    border: '1px solid #bfdbfe'
                  }}>
                    {course.duration}
                  </span>
                )}
              </div>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: '0.15rem 0 0 0' }}>
                {course.name}
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              border: '1px solid #e2e8f0',
              backgroundColor: '#ffffff',
              color: '#64748b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#f1f5f9';
              e.currentTarget.style.color = '#0f172a';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#ffffff';
              e.currentTarget.style.color = '#64748b';
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div style={{ padding: '2rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
          {/* Top Quick Attributes Banner */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '1rem',
              padding: '1.25rem',
              borderRadius: '14px',
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0'
            }}
          >
            <div>
              <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <Clock size={13} color="#2563eb" /> Duration
              </span>
              <p style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0f172a', marginTop: '0.2rem' }}>
                {course.duration || '3 - 4 Years'}
              </p>
            </div>

            <div>
              <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <CheckCircle2 size={13} color="#059669" /> Minimum Eligibility
              </span>
              <p style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0f172a', marginTop: '0.2rem' }}>
                {course.eligibility || '10+2 Higher Secondary'}
              </p>
            </div>

            <div>
              <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <TrendingUp size={13} color="#d97706" /> Typical Salary Range
              </span>
              <p style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0f172a', marginTop: '0.2rem' }}>
                {course.expectedSalaryRange || '₹3.5 - 8.5 LPA'}
              </p>
            </div>
          </div>

          {/* Section 1: Description & Overview */}
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <BookOpen size={16} color="#2563eb" /> Program Overview
            </h3>
            <p style={{ fontSize: '0.88rem', color: '#475569', lineHeight: 1.6 }}>
              {course.description || 'This undergraduate curriculum provides comprehensive foundational and practical competencies in the chosen specialization.'}
            </p>
          </div>

          {/* Section 2: Admission Procedure & Entrance Exams */}
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.65rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Award size={16} color="#2563eb" /> Admission Procedure & Entrance Exams
            </h3>
            <p style={{ fontSize: '0.86rem', color: '#475569', lineHeight: 1.6, marginBottom: '0.75rem' }}>
              {course.admissionProcedure || 'Admission is based on merit in the qualifying higher-secondary examination or scores in centralized national/state entrance examinations.'}
            </p>

            {course.entranceExams && course.entranceExams.length > 0 ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0f172a' }}>
                  Recognized Entrance Exams:
                </span>
                {course.entranceExams.map((exam, idx) => (
                  <span
                    key={idx}
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      backgroundColor: '#fffbeb',
                      color: '#d97706',
                      padding: '0.2rem 0.6rem',
                      borderRadius: '6px',
                      border: '1px solid #fde68a'
                    }}
                  >
                    {exam}
                  </span>
                ))}
              </div>
            ) : (
              <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>No specific entrance test required (Merit-based admission).</span>
            )}
          </div>

          {/* Section 3: Career Opportunities & Higher Study */}
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Briefcase size={16} color="#2563eb" /> Career Pathways & Industry Roles
            </h3>

            {course.careerOpportunities && course.careerOpportunities.length > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
                {course.careerOpportunities.map((opp, idx) => (
                  <span
                    key={idx}
                    style={{
                      padding: '0.4rem 0.8rem',
                      borderRadius: '8px',
                      backgroundColor: '#eff6ff',
                      color: '#1d4ed8',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      border: '1px solid #bfdbfe'
                    }}
                  >
                    ✓ {opp}
                  </span>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: '0.82rem', color: '#64748b' }}>Information not available.</p>
            )}

            {course.higherStudyOptions && course.higherStudyOptions.length > 0 && (
              <div style={{ marginTop: '0.75rem' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0f172a', display: 'block', marginBottom: '0.35rem' }}>
                  Advanced Higher Study Options:
                </span>
                <p style={{ fontSize: '0.82rem', color: '#475569' }}>
                  {course.higherStudyOptions.join(' • ')}
                </p>
              </div>
            )}
          </div>

          {/* =========================================================
              SECTION 4: DEDICATED LOCATION-BASED COLLEGE DISCOVERY
              "Colleges Offering This Course"
              ========================================================= */}
          <div
            style={{
              paddingTop: '1.75rem',
              borderTop: '2px solid #e2e8f0',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.25rem'
            }}
          >
            {/* Section Title & Subtitle */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                  <Building2 size={20} color="#2563eb" /> Colleges Offering This Course
                </h3>
                <p style={{ fontSize: '0.84rem', color: '#64748b', marginTop: '0.25rem' }}>
                  Discover colleges offering this programme in your preferred location.
                </p>
              </div>

              {/* Saved success notification */}
              {savedSuccessMsg && (
                <div style={{
                  padding: '0.4rem 0.85rem',
                  borderRadius: '8px',
                  backgroundColor: '#ecfdf5',
                  color: '#059669',
                  border: '1px solid #a7f3d0',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem'
                }}>
                  <Check size={14} /> {savedSuccessMsg}
                </div>
              )}
            </div>

            {/* LOCATION SELECTOR BAR */}
            <div
              style={{
                padding: '1rem 1.25rem',
                backgroundColor: '#f8fafc',
                border: '1px solid #cbd5e1',
                borderRadius: '14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '1rem'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  backgroundColor: '#eff6ff',
                  color: '#2563eb',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <MapPin size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
                    Active Search Location:
                  </div>
                  <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    Showing colleges near {searchLocation?.displayName || `${searchLocation?.city || 'Kerala'}, India`}
                    {isTemporaryLocation && (
                      <span style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        backgroundColor: '#fffbeb',
                        color: '#d97706',
                        padding: '0.1rem 0.45rem',
                        borderRadius: '4px',
                        border: '1px solid #fde68a'
                      }}>
                        Temporary Search
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action buttons: Change Location & Optional Set as Default */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setIsLocationModalOpen(true)}
                  style={{
                    padding: '0.45rem 0.95rem',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    backgroundColor: '#ffffff',
                    color: '#2563eb',
                    border: '1.5px solid #2563eb',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem'
                  }}
                >
                  <MapPin size={13} /> Change Location
                </button>

                {isTemporaryLocation && (
                  <button
                    type="button"
                    onClick={() => handleSaveAsDefault()}
                    disabled={isSavingDefault}
                    style={{
                      padding: '0.45rem 0.95rem',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      backgroundColor: '#1e3a8a',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      cursor: isSavingDefault ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem'
                    }}
                  >
                    <CheckCircle2 size={13} />
                    {isSavingDefault ? 'Saving...' : 'Set as My Default'}
                  </button>
                )}
              </div>
            </div>

            {/* Geographical Search Scope Filter Pills */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b', marginRight: '0.25rem' }}>
                Search Scope:
              </span>
              {[
                { id: 'nearby', label: 'Nearby (Within 60 km)' },
                { id: 'district', label: `In District (${searchLocation?.district || searchLocation?.city || 'Local'})` },
                { id: 'state', label: `Across State (${searchLocation?.state || 'Kerala'})` },
                { id: 'all_india', label: 'Anywhere in India' }
              ].map(({ id, label }) => {
                const isActive = geoScope === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setGeoScope(id)}
                    style={{
                      padding: '0.35rem 0.8rem',
                      fontSize: '0.75rem',
                      fontWeight: isActive ? 700 : 500,
                      borderRadius: '20px',
                      border: `1px solid ${isActive ? '#2563eb' : '#cbd5e1'}`,
                      backgroundColor: isActive ? '#eff6ff' : '#ffffff',
                      color: isActive ? '#1d4ed8' : '#475569',
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* ERROR ALERT */}
            {collegeError && (
              <div style={{
                padding: '0.85rem 1rem',
                borderRadius: '10px',
                backgroundColor: '#fff1f2',
                color: '#e11d48',
                border: '1px solid #fecdd3',
                fontSize: '0.82rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <AlertCircle size={16} />
                  <span>{collegeError}</span>
                </div>
                <button
                  type="button"
                  onClick={fetchCollegesForCourse}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#e11d48',
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontSize: '0.78rem',
                    textDecoration: 'underline'
                  }}
                >
                  Retry
                </button>
              </div>
            )}

            {/* DYNAMIC COLLEGE RESULTS CARDS */}
            {loadingColleges ? (
              <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b' }}>
                <RefreshCw size={24} className="spinner" style={{ margin: '0 auto 0.75rem', color: '#2563eb' }} />
                <p style={{ fontSize: '0.88rem', fontWeight: 600, color: '#0f172a', margin: 0 }}>
                  Searching colleges offering {course.name}...
                </p>
                <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.25rem' }}>
                  Filtering by {searchLocation?.displayName || 'selected area'}
                </p>
              </div>
            ) : colleges.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {colleges.map((col) => {
                  const locStr =
                    typeof col.location === 'object' && col.location !== null
                      ? col.location.address || `${col.district || ''}, ${col.state || ''}`
                      : col.district
                      ? `${col.district}, ${col.state || ''}`
                      : col.location || 'Kerala';

                  const isSaved = bookmarkedColleges.some((c) => c._id === col._id);
                  const isCompared = comparisonList.some((c) => c._id === col._id);

                  return (
                    <div
                      key={col._id}
                      style={{
                        padding: '1.25rem 1.4rem',
                        borderRadius: '14px',
                        border: '1px solid #e2e8f0',
                        backgroundColor: '#ffffff',
                        boxShadow: '0 2px 8px -1px rgba(15, 23, 42, 0.05)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '1rem',
                        flexWrap: 'wrap',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      {/* Left: Info */}
                      <div style={{ flex: 1, minWidth: '240px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
                          <h4 style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                            {col.name}
                          </h4>
                          {col.naacGrade && (
                            <span style={{
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              backgroundColor: '#f0fdfa',
                              color: '#0d9488',
                              padding: '0.15rem 0.5rem',
                              borderRadius: '6px',
                              border: '1px solid #99f6e4'
                            }}>
                              NAAC {col.naacGrade}
                            </span>
                          )}
                          {col.type && (
                            <span style={{
                              fontSize: '0.68rem',
                              fontWeight: 600,
                              backgroundColor: '#f8fafc',
                              color: '#475569',
                              padding: '0.15rem 0.5rem',
                              borderRadius: '6px',
                              border: '1px solid #e2e8f0'
                            }}>
                              {col.type}
                            </span>
                          )}
                          {col.distanceKm !== null && col.distanceKm !== undefined && (
                            <span
                              style={{
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                padding: '0.12rem 0.5rem',
                                borderRadius: '6px',
                                backgroundColor: '#eff6ff',
                                color: '#1d4ed8',
                                border: '1px solid #bfdbfe',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.25rem'
                              }}
                            >
                              <MapPin size={11} /> {col.distanceKm} km away
                            </span>
                          )}
                        </div>

                        <p style={{ fontSize: '0.78rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.35rem', margin: '0 0 0.45rem 0' }}>
                          <MapPin size={13} color="#2563eb" /> {locStr}
                        </p>

                        {/* Verified Offering Tag */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', color: '#059669', fontWeight: 600 }}>
                          <CheckCircle2 size={13} /> Offers {course.name}
                        </div>
                      </div>

                      {/* Right: Functional Action Buttons */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        {/* Bookmark / Shortlist button */}
                        <button
                          type="button"
                          onClick={() => handleToggleBookmark(col)}
                          title={isSaved ? 'Remove from Saved' : 'Save to Shortlist'}
                          style={{
                            padding: '0.5rem 0.75rem',
                            borderRadius: '8px',
                            border: `1px solid ${isSaved ? '#fde68a' : '#e2e8f0'}`,
                            backgroundColor: isSaved ? '#fffbeb' : '#ffffff',
                            color: isSaved ? '#d97706' : '#64748b',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                            fontSize: '0.76rem',
                            fontWeight: 600
                          }}
                        >
                          <Bookmark size={14} fill={isSaved ? '#d97706' : 'none'} />
                          <span>{isSaved ? 'Saved' : 'Save'}</span>
                        </button>

                        {/* Compare button */}
                        {onCompareCollege && (
                          <button
                            type="button"
                            onClick={() => onCompareCollege(col)}
                            title={isCompared ? 'Remove from Comparison' : 'Add to Comparison'}
                            style={{
                              padding: '0.5rem 0.75rem',
                              borderRadius: '8px',
                              border: `1px solid ${isCompared ? '#bfdbfe' : '#e2e8f0'}`,
                              backgroundColor: isCompared ? '#eff6ff' : '#ffffff',
                              color: isCompared ? '#2563eb' : '#64748b',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                              fontSize: '0.76rem',
                              fontWeight: 600
                            }}
                          >
                            <Scale size={14} />
                            <span>{isCompared ? 'Comparing' : 'Compare'}</span>
                          </button>
                        )}

                        {/* View College Details button */}
                        {onSelectCollege && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onSelectCollege(col);
                            }}
                            style={{
                              padding: '0.5rem 0.95rem',
                              borderRadius: '8px',
                              backgroundColor: '#2563eb',
                              color: '#ffffff',
                              border: 'none',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.35rem'
                            }}
                          >
                            View College <ChevronRight size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* EMPTY STATE WITH HELPFUL EXPANSION SHORTCUTS */
              <div
                style={{
                  padding: '2rem 1.5rem',
                  backgroundColor: '#f8fafc',
                  borderRadius: '14px',
                  border: '1.5px dashed #cbd5e1',
                  textAlign: 'center'
                }}
              >
                <div style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: '50%',
                  backgroundColor: '#eff6ff',
                  color: '#2563eb',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 0.75rem auto'
                }}>
                  <Building2 size={24} />
                </div>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.35rem 0' }}>
                  No colleges offering {course.name} in this immediate search area.
                </h4>
                <p style={{ fontSize: '0.82rem', color: '#64748b', maxWidth: '480px', margin: '0 auto 1.25rem auto', lineHeight: 1.5 }}>
                  We couldn't find accredited institutions offering this course matching the current geographical radius. Expand your search to discover options across Kerala or India.
                </p>

                <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  {geoScope !== 'state' && (
                    <button
                      type="button"
                      onClick={() => setGeoScope('state')}
                      style={{
                        padding: '0.5rem 1rem',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        backgroundColor: '#2563eb',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer'
                      }}
                    >
                      Search Across Kerala
                    </button>
                  )}
                  {geoScope !== 'all_india' && (
                    <button
                      type="button"
                      onClick={() => setGeoScope('all_india')}
                      style={{
                        padding: '0.5rem 1rem',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        backgroundColor: '#ffffff',
                        color: '#2563eb',
                        border: '1.5px solid #2563eb',
                        borderRadius: '8px',
                        cursor: 'pointer'
                      }}
                    >
                      Search Anywhere in India
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Bottom Close Footer */}
        <div
          style={{
            padding: '1.15rem 2rem',
            borderTop: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '0.75rem',
            backgroundColor: '#ffffff'
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '0.6rem 1.5rem',
              fontSize: '0.88rem',
              fontWeight: 700,
              backgroundColor: '#0f172a',
              color: '#ffffff',
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            Close
          </button>
        </div>
      </div>

      {/* Embedded Location Change Modal */}
      {isLocationModalOpen && (
        <LocationChangeModal
          isOpen={isLocationModalOpen}
          onClose={() => setIsLocationModalOpen(false)}
          currentLocation={searchLocation}
          title="Change Search Location for Course Colleges"
          onSelectTemporary={handleApplyTemporaryLocation}
          onSavePermanent={async (permanentLoc) => {
            await handleSaveAsDefault(permanentLoc);
            setIsLocationModalOpen(false);
          }}
        />
      )}
    </div>
  );
};

export default CourseDetailsModal;
