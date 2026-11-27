import React, { useState } from 'react';
import { Mail, ArrowRight, ArrowLeft, CheckCircle2, AlertCircle, KeyRound, GraduationCap } from 'lucide-react';
import studentApi from '../../services/studentApi.js';

const ForgotPassword = ({ onNavigateToLogin, onNavigateToPublic }) => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [devLink, setDevLink] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Please enter your email address');
      return;
    }

    setIsLoading(true);
    setError(null);
    setDevLink('');

    try {
      await studentApi.forgotPassword(email.trim());
      setIsSubmitted(true);
    } catch (err) {
      setError(err.message || 'Failed to process password reset request. Please try again.');
      if (err.data?.devResetUrl) {
        setDevLink(err.data.devResetUrl);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f8fafc',
        color: '#0f172a',
        padding: '2rem 1rem',
        position: 'relative'
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '440px',
          position: 'relative',
          zIndex: 1
        }}
      >
        {/* Back to Sign In button */}
        <button
          onClick={onNavigateToLogin}
          style={{
            background: 'none',
            border: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            color: '#64748b',
            fontSize: '0.88rem',
            fontWeight: 600,
            cursor: 'pointer',
            marginBottom: '1.5rem',
            padding: 0
          }}
          onMouseOver={(e) => (e.currentTarget.style.color = '#1d4ed8')}
          onMouseOut={(e) => (e.currentTarget.style.color = '#64748b')}
        >
          <ArrowLeft size={16} /> Back to Sign In
        </button>

        {/* Card */}
        <div
          className="disha-card"
          style={{
            padding: '2.5rem 2rem',
            boxShadow: '0 4px 20px rgba(15, 23, 42, 0.08)'
          }}
        >
          {isSubmitted ? (
            /* Confirmation screen */
            <div style={{ textAlign: 'center' }}>
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  backgroundColor: '#ecfdf5',
                  border: '2px solid #a7f3d0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 1.25rem',
                  color: '#059669'
                }}
              >
                <CheckCircle2 size={32} />
              </div>

              <h2
                style={{
                  fontSize: '1.45rem',
                  fontWeight: 800,
                  color: '#0f172a',
                  marginBottom: '0.5rem',
                  letterSpacing: '-0.02em'
                }}
              >
                Check Your Email
              </h2>

              <p
                style={{
                  fontSize: '0.9rem',
                  color: '#475569',
                  lineHeight: 1.6,
                  marginBottom: '1.5rem'
                }}
              >
                If an account exists for <strong style={{ color: '#0f172a' }}>{email}</strong>, a secure password reset link has been sent. The link expires in <strong>30 minutes</strong>.
              </p>

              <div
                style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  padding: '1rem',
                  fontSize: '0.82rem',
                  color: '#64748b',
                  marginBottom: '1.75rem',
                  textAlign: 'left',
                  lineHeight: 1.5
                }}
              >
                💡 <strong>Tip:</strong> Be sure to check your spam or junk folder if you don't see the email within a couple of minutes.
              </div>

              <button
                onClick={onNavigateToLogin}
                className="btn-primary"
                style={{
                  width: '100%',
                  padding: '0.85rem',
                  fontSize: '0.95rem'
                }}
              >
                Return to Sign In
              </button>

              <div style={{ marginTop: '1.25rem' }}>
                <button
                  onClick={() => setIsSubmitted(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#64748b',
                    fontSize: '0.84rem',
                    fontWeight: 500,
                    cursor: 'pointer',
                    padding: 0
                  }}
                  onMouseOver={(e) => (e.target.style.color = '#1d4ed8')}
                  onMouseOut={(e) => (e.target.style.color = '#64748b')}
                >
                  Didn't receive email? Try again &rarr;
                </button>
              </div>
            </div>
          ) : (
            /* Forgot Password Form */
            <>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  marginBottom: '2rem'
                }}
              >
                <div
                  style={{
                    width: '50px',
                    height: '50px',
                    borderRadius: '12px',
                    backgroundColor: '#1d4ed8',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 4px 12px rgba(29, 78, 216, 0.25)',
                    marginBottom: '1rem',
                    color: '#ffffff'
                  }}
                >
                  <KeyRound size={26} />
                </div>
                <h2
                  style={{
                    fontSize: '1.5rem',
                    fontWeight: 800,
                    color: '#0f172a',
                    marginBottom: '0.35rem',
                    letterSpacing: '-0.02em',
                    textAlign: 'center'
                  }}
                >
                  Forgot Password?
                </h2>
                <p
                  style={{
                    fontSize: '0.88rem',
                    color: '#64748b',
                    textAlign: 'center',
                    lineHeight: 1.5
                  }}
                >
                  Enter your registered student email address and we'll send you a link to reset your password.
                </p>
              </div>

              {error && (
                <div
                  style={{
                    backgroundColor: '#fff1f2',
                    border: '1px solid #fecdd3',
                    color: '#be123c',
                    padding: '0.85rem 1rem',
                    borderRadius: '8px',
                    fontSize: '0.88rem',
                    marginBottom: '1.5rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '0.15rem' }} />
                    <span style={{ lineHeight: 1.5 }}>{error}</span>
                  </div>

                  {devLink && (
                    <div
                      style={{
                        marginTop: '0.75rem',
                        padding: '0.75rem',
                        backgroundColor: '#ffffff',
                        border: '1px solid #cbd5e1',
                        borderRadius: '6px'
                      }}
                    >
                      <p style={{ margin: '0 0 0.35rem 0', fontSize: '0.8rem', fontWeight: 700, color: '#0f172a' }}>
                        🔗 Direct Reset Link (Development Fallback):
                      </p>
                      <a
                        href={devLink}
                        style={{
                          fontSize: '0.8rem',
                          color: '#1d4ed8',
                          wordBreak: 'break-all',
                          textDecoration: 'underline'
                        }}
                      >
                        {devLink}
                      </a>
                    </div>
                  )}
                </div>
              )}

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      color: '#334155',
                      marginBottom: '0.4rem'
                    }}
                  >
                    Registered Email Address
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Mail
                      size={18}
                      color="#94a3b8"
                      style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }}
                    />
                    <input
                      type="email"
                      required
                      placeholder="student@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="form-input"
                      style={{ paddingLeft: '2.75rem' }}
                      disabled={isLoading}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="btn-primary"
                  style={{
                    width: '100%',
                    padding: '0.85rem',
                    marginTop: '0.5rem',
                    fontSize: '0.95rem'
                  }}
                >
                  {isLoading ? (
                    <>
                      <div
                        className="spinner"
                        style={{
                          width: '18px',
                          height: '18px',
                          border: '2px solid rgba(255, 255, 255, 0.4)',
                          borderTopColor: '#ffffff',
                          borderRadius: '50%'
                        }}
                      />
                      <span>Sending Reset Link...</span>
                    </>
                  ) : (
                    <>
                      <span>Send Reset Link</span>
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </form>

              {/* Footer */}
              <div
                style={{
                  marginTop: '2rem',
                  paddingTop: '1.25rem',
                  borderTop: '1px solid #e2e8f0',
                  textAlign: 'center'
                }}
              >
                <button
                  onClick={onNavigateToLogin}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#1d4ed8',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                    padding: 0
                  }}
                  onMouseOver={(e) => (e.target.style.textDecoration = 'underline')}
                  onMouseOut={(e) => (e.target.style.textDecoration = 'none')}
                >
                  &larr; Remember your password? Sign In
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;

