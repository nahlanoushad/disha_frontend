import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  GraduationCap,
  Clock,
  Mail,
  Briefcase,
  Building2
} from 'lucide-react';
import api from '../services/api.js';
import { MODULE_PERMISSION_LABELS } from '../constants/adminPermissions.js';

const AcceptAdminInvite = ({ onNavigateToLogin, onNavigateToPublic }) => {
  const [token] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get('token')?.trim() || '';
    } catch {
      return '';
    }
  });

  const [isVerifying, setIsVerifying] = useState(true);
  const [verifyError, setVerifyError] = useState('');
  const [invitation, setInvitation] = useState(null);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [isAccepted, setIsAccepted] = useState(false);

  useEffect(() => {
    const verify = async () => {
      if (!token) {
        setVerifyError('Invitation token is missing from the link.');
        setIsVerifying(false);
        return;
      }

      setIsVerifying(true);
      setVerifyError('');
      try {
        const res = await api.verifyAdminInvitation(token);
        if (res?.data?.invitation) {
          setInvitation(res.data.invitation);
        } else {
          setVerifyError('Invalid invitation response received.');
        }
      } catch (err) {
        setVerifyError(
          err.message || 'This invitation link is invalid, expired, or has already been used.'
        );
      } finally {
        setIsVerifying(false);
      }
    };

    verify();
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!password || password.length < 6) {
      setSubmitError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setSubmitError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.acceptAdminInvitation({
        token,
        password
      });
      // Ensure any prior Admin session in this browser is cleared before navigating to login
      localStorage.removeItem('disha_admin_token');
      setIsAccepted(true);
      setTimeout(() => {
        onNavigateToLogin();
      }, 2500);
    } catch (err) {
      setSubmitError(err.message || 'Failed to accept invitation. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
        padding: '1.5rem 1rem',
        backgroundColor: '#f8fafc',
        fontFamily: 'var(--font-sans)'
      }}
    >
      {/* Ambient Royal Blue & Navy Accents */}
      <div
        style={{
          position: 'absolute',
          top: '-15%',
          left: '-10%',
          width: '550px',
          height: '550px',
          maxWidth: '100vw',
          background: 'radial-gradient(circle, rgba(37, 99, 235, 0.12) 0%, rgba(37, 99, 235, 0) 70%)',
          filter: 'blur(70px)',
          pointerEvents: 'none'
        }}
      />

      <div
        style={{
          width: '100%',
          maxWidth: '500px',
          padding: 'clamp(1.5rem, 5vw, 2.5rem)',
          position: 'relative',
          zIndex: 1,
          borderRadius: '20px',
          border: '1px solid #e2e8f0',
          background: '#ffffff',
          boxShadow: '0 20px 45px -10px rgba(15, 23, 42, 0.12), 0 4px 12px -2px rgba(0, 0, 0, 0.04)'
        }}
      >
        {/* Header Branding */}
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div
            style={{
              width: '52px',
              height: '52px',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 6px 18px rgba(37, 99, 235, 0.35)',
              marginBottom: '1rem'
            }}
          >
            <GraduationCap size={26} color="#ffffff" />
          </div>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.35rem' }}>
            DISHA Admin Invitation
          </h1>
          <p style={{ fontSize: '0.88rem', color: '#64748b' }}>
            Complete your Sub-Admin account setup
          </p>
        </div>

        {/* Loading State */}
        {isVerifying && (
          <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
            <div
              className="spinner"
              style={{
                width: '32px',
                height: '32px',
                border: '3px solid #e2e8f0',
                borderTopColor: '#2563eb',
                borderRadius: '50%',
                margin: '0 auto 1rem'
              }}
            />
            <p style={{ fontSize: '0.9rem', color: '#475569', fontWeight: 500 }}>
              Verifying your invitation link...
            </p>
          </div>
        )}

        {/* Invalid / Expired / Revoked State */}
        {!isVerifying && verifyError && (
          <div style={{ textAlign: 'center' }}>
            <div
              style={{
                padding: '1.15rem',
                borderRadius: '12px',
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#b91c1c',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.75rem',
                textAlign: 'left',
                marginBottom: '1.5rem'
              }}
            >
              <AlertCircle size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.2rem' }}>
                  Invitation Unavailable
                </div>
                <div style={{ fontSize: '0.84rem', lineHeight: 1.5 }}>{verifyError}</div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={onNavigateToLogin}
                style={{
                  padding: '0.65rem 1.25rem',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  fontSize: '0.88rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Go to Admin Sign In
              </button>
              <button
                type="button"
                onClick={onNavigateToPublic}
                style={{
                  padding: '0.65rem 1.25rem',
                  borderRadius: '10px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  color: '#334155',
                  fontSize: '0.88rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Back to Home
              </button>
            </div>
          </div>
        )}

        {/* Accepted Success State */}
        {!isVerifying && isAccepted && (
          <div style={{ textAlign: 'center' }}>
            <div
              style={{
                padding: '1.25rem',
                borderRadius: '12px',
                backgroundColor: '#ecfdf5',
                border: '1px solid #a7f3d0',
                color: '#065f46',
                marginBottom: '1.5rem'
              }}
            >
              <CheckCircle2 size={32} color="#059669" style={{ margin: '0 auto 0.65rem' }} />
              <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.35rem' }}>
                Account Created Successfully!
              </div>
              <p style={{ fontSize: '0.85rem', lineHeight: 1.5, margin: 0 }}>
                Your Sub-Admin account is now active. Redirecting you to the Admin Login page — please sign in using your invited email address and your newly created password.
              </p>
            </div>

            <button
              type="button"
              onClick={onNavigateToLogin}
              style={{
                width: '100%',
                padding: '0.75rem 1.25rem',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: '#2563eb',
                color: '#ffffff',
                fontSize: '0.92rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem'
              }}
            >
              Proceed to Admin Sign In
              <ArrowRight size={17} />
            </button>
          </div>
        )}

        {/* Valid Invitation Details + Password Setup Form */}
        {!isVerifying && !verifyError && invitation && !isAccepted && (
          <>
            <div
              style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '1rem 1.15rem',
                marginBottom: '1.5rem'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.65rem' }}>
                <ShieldCheck size={17} color="#2563eb" />
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>
                  Invitation Details for {invitation.name}
                </span>
              </div>

              {invitation.assignedCollege?.name && (
                <div
                  style={{
                    marginBottom: '0.75rem',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '10px',
                    backgroundColor: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.55rem'
                  }}
                >
                  <Building2 size={16} color="#1d4ed8" style={{ flexShrink: 0 }} />
                  <div style={{ fontSize: '0.82rem', color: '#1e3a8a' }}>
                    <span style={{ display: 'block', fontSize: '0.72rem', fontWeight: 600, color: '#3b82f6' }}>
                      You have been invited to manage
                    </span>
                    <strong style={{ fontSize: '0.9rem', color: '#0f172a' }}>
                      {invitation.assignedCollege.name}
                    </strong>
                  </div>
                </div>
              )}

              <div style={{ display: 'grid', gap: '0.45rem', fontSize: '0.82rem', color: '#475569' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Mail size={14} color="#64748b" />
                  <span>
                    Email: <strong style={{ color: '#0f172a' }}>{invitation.email}</strong>
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Briefcase size={14} color="#64748b" />
                  <span>
                    Designation: <strong style={{ color: '#0f172a' }}>{invitation.title || 'Sub-Admin'}</strong>
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Building2 size={14} color="#64748b" />
                  <span>
                    Assigned College:{' '}
                    <strong style={{ color: '#0f172a' }}>
                      {invitation.assignedCollege?.name || 'College unavailable'}
                    </strong>
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Clock size={14} color="#64748b" />
                  <span>
                    Expires: <strong style={{ color: '#0f172a' }}>{new Date(invitation.expiresAt).toLocaleString()}</strong>
                  </span>
                </div>
              </div>

              {Array.isArray(invitation.permissions) && invitation.permissions.length > 0 && (
                <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', marginBottom: '0.45rem' }}>
                    Assigned Modules
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                    {invitation.permissions.map((perm) => (
                      <span
                        key={perm}
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          padding: '0.2rem 0.55rem',
                          borderRadius: '9999px',
                          backgroundColor: '#eff6ff',
                          color: '#1d4ed8',
                          border: '1px solid #bfdbfe'
                        }}
                      >
                        {MODULE_PERMISSION_LABELS[perm] || perm}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {submitError && (
              <div
                style={{
                  padding: '0.75rem 1rem',
                  borderRadius: '10px',
                  backgroundColor: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#b91c1c',
                  fontSize: '0.84rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  marginBottom: '1rem'
                }}
              >
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{submitError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label
                  htmlFor="accept-password"
                  style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.4rem' }}
                >
                  Create Password <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock
                    size={16}
                    color="#94a3b8"
                    style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }}
                  />
                  <input
                    id="accept-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    placeholder="Minimum 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.7rem 2.6rem 0.7rem 2.5rem',
                      border: '1px solid #cbd5e1',
                      borderRadius: '10px',
                      fontSize: '0.9rem',
                      outline: 'none'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute',
                      right: '0.75rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: '#64748b',
                      cursor: 'pointer',
                      padding: '0.2rem'
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="accept-confirm-password"
                  style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.4rem' }}
                >
                  Confirm Password <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock
                    size={16}
                    color="#94a3b8"
                    style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }}
                  />
                  <input
                    id="accept-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.7rem 2.6rem 0.7rem 2.5rem',
                      border: '1px solid #cbd5e1',
                      borderRadius: '10px',
                      fontSize: '0.9rem',
                      outline: 'none'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    style={{
                      position: 'absolute',
                      right: '0.75rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: '#64748b',
                      cursor: 'pointer',
                      padding: '0.2rem'
                    }}
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                style={{
                  width: '100%',
                  marginTop: '0.4rem',
                  padding: '0.78rem 1.25rem',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: isSubmitting ? '#93c5fd' : '#2563eb',
                  color: '#ffffff',
                  fontSize: '0.92rem',
                  fontWeight: 600,
                  cursor: isSubmitting ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem'
                }}
              >
                {isSubmitting ? 'Activating Account...' : 'Activate Sub-Admin Account'}
                {!isSubmitting && <ArrowRight size={17} />}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default AcceptAdminInvite;
