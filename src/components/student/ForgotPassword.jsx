import React, { useState, useEffect } from 'react';
import { KeyRound, ArrowLeft } from 'lucide-react';
import studentApi from '../../services/studentApi.js';

const RESEND_SECONDS = 60;

const boxStyle = (isError) => ({
  backgroundColor: isError ? '#fff1f2' : '#f0fdf4',
  border: `1px solid ${isError ? '#fecdd3' : '#bbf7d0'}`,
  color: isError ? '#be123c' : '#15803d',
  padding: '0.8rem 1rem',
  borderRadius: '8px',
  fontSize: '0.88rem',
  marginBottom: '1.25rem'
});

const linkStyle = {
  background: 'none', border: 'none', color: '#1d4ed8', fontWeight: 700,
  fontSize: '0.88rem', cursor: 'pointer', padding: 0
};

const Field = ({ id, label, ...props }) => (
  <div style={{ marginBottom: '1.15rem' }}>
    <label htmlFor={id} style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '0.4rem' }}>
      {label}
    </label>
    <input id={id} className="form-input" required {...props} />
  </div>
);

/**
 * Two steps: ask for a code by email, then enter it with a new password.
 * onDone is called with the email after the password has been changed.
 */
const ForgotPassword = ({ initialEmail = '', onBack, onDone }) => {
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const [wait, setWait] = useState(0);

  // Resend countdown
  useEffect(() => {
    if (wait <= 0) return undefined;
    const timer = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const cleanEmail = email.trim().toLowerCase();

  const requestCode = async () => {
    setIsBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await studentApi.forgotPassword(cleanEmail);
      setNotice(res.message);
      setWait(res.retryAfter || RESEND_SECONDS);
      setStep('reset');
    } catch (err) {
      setError(err.message || 'Could not send the code. Please try again.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleEmailSubmit = (e) => {
    e.preventDefault();
    requestCode();
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('The two passwords do not match.');
      return;
    }
    setIsBusy(true);
    try {
      await studentApi.resetPassword({ email: cleanEmail, otp, password });
      onDone(cleanEmail);
    } catch (err) {
      setError(err.message || 'Could not reset the password. Please try again.');
      setIsBusy(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f8fafc', color: '#0f172a', padding: '2rem 1rem' }}>
      <div style={{ width: '100%', maxWidth: '420px' }}>
        <button type="button" onClick={onBack} style={{ ...linkStyle, color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', marginBottom: '1.5rem' }}>
          <ArrowLeft size={16} /> Back to Sign In
        </button>

        <div className="disha-card" style={{ padding: '2.5rem 2rem', boxShadow: '0 4px 20px rgba(15, 23, 42, 0.08)' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '1.5rem' }}>
            <div style={{ width: '50px', height: '50px', borderRadius: '12px', backgroundColor: '#1d4ed8', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', marginBottom: '1rem' }}>
              <KeyRound size={26} />
            </div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.25rem' }}>
              {step === 'email' ? 'Forgot password?' : 'Set a new password'}
            </h2>
            <p style={{ fontSize: '0.88rem', color: '#64748b', textAlign: 'center' }}>
              {step === 'email'
                ? 'Enter your email and we will send you a 6-digit code.'
                : `Enter the code sent to ${cleanEmail}.`}
            </p>
          </div>

          {error && <div role="alert" style={boxStyle(true)}>{error}</div>}
          {notice && !error && <div role="status" style={boxStyle(false)}>{notice}</div>}

          {step === 'email' ? (
            <form key="email" onSubmit={handleEmailSubmit}>
              <Field
                id="forgot-email" label="Email Address" type="email" autoFocus autoComplete="email"
                placeholder="student@example.com" value={email} onChange={(e) => setEmail(e.target.value)}
              />
              <button type="submit" className="btn-primary" disabled={isBusy} style={{ width: '100%', padding: '0.85rem', fontSize: '0.95rem' }}>
                {isBusy ? 'Sending...' : 'Send Code'}
              </button>
            </form>
          ) : (
            <form key="reset" onSubmit={handleResetSubmit}>
              <Field
                id="reset-otp" label="Verification code" type="text" inputMode="numeric" autoFocus
                autoComplete="one-time-code" placeholder="123456" value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                style={{ textAlign: 'center', fontSize: '1.3rem', letterSpacing: '0.35em' }}
              />
              <Field
                id="reset-password" label="New password" type="password" autoComplete="new-password"
                placeholder="Minimum 6 characters" value={password} onChange={(e) => setPassword(e.target.value)}
              />
              <Field
                id="reset-confirm" label="Confirm new password" type="password" autoComplete="new-password"
                placeholder="Type it again" value={confirm} onChange={(e) => setConfirm(e.target.value)}
              />
              <button type="submit" className="btn-primary" disabled={isBusy || otp.length !== 6} style={{ width: '100%', padding: '0.85rem', fontSize: '0.95rem' }}>
                {isBusy ? 'Please wait...' : 'Reset Password'}
              </button>
              <p style={{ fontSize: '0.88rem', color: '#64748b', textAlign: 'center', marginTop: '1.25rem' }}>
                Didn&apos;t get it? Check spam, or{' '}
                <button type="button" onClick={requestCode} disabled={wait > 0 || isBusy} style={{ ...linkStyle, color: wait > 0 ? '#94a3b8' : '#1d4ed8', cursor: wait > 0 ? 'default' : 'pointer' }}>
                  {wait > 0 ? `resend in ${wait}s` : 'resend the code'}
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
