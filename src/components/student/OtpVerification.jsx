import React, { useState, useEffect, useRef } from 'react';
import { MailCheck, ArrowLeft } from 'lucide-react';
import { useStudentAuth } from '../../context/StudentAuthContext.jsx';
import studentApi from '../../services/studentApi.js';
import { getDeviceRegistration } from '../../notifications/fcm.js';

const RESEND_SECONDS = 60;
const PUSH_WAIT_MS = 15000;

// Notifications are optional: an ignored permission prompt or a Firebase error
// must not stop the student from verifying their email.
const getDeviceSafely = () =>
  Promise.race([
    getDeviceRegistration().catch((err) => {
      console.warn('Push registration skipped:', err.message);
      return null;
    }),
    new Promise((resolve) => setTimeout(() => resolve(null), PUSH_WAIT_MS))
  ]);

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

/**
 * Email verification step shown after sign-up, or when an unverified student signs in.
 * Set sendCodeOnOpen when no code has just been emailed.
 */
const OtpVerification = ({ email, sendCodeOnOpen = false, onBack }) => {
  const { verifyOtp } = useStudentAuth();
  const [otp, setOtp] = useState('');
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(sendCodeOnOpen ? null : `We sent a 6-digit code to ${email}.`);
  const [isVerifying, setIsVerifying] = useState(false);
  const [wait, setWait] = useState(sendCodeOnOpen ? 0 : RESEND_SECONDS);
  const hasSentOnOpen = useRef(false);

  const resend = async () => {
    setError(null);
    setNotice(null);
    setWait(RESEND_SECONDS); // blocks double clicks while the request runs
    try {
      await studentApi.resendOtp(email);
      setNotice(`A new code was sent to ${email}.`);
    } catch (err) {
      setWait(err.data?.retryAfter || 0);
      setError(err.message || 'Could not send a new code.');
    }
  };

  useEffect(() => {
    if (sendCodeOnOpen && !hasSentOnOpen.current) {
      hasSentOnOpen.current = true;
      resend();
    }
    // Runs once when the screen opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Resend countdown
  useEffect(() => {
    if (wait <= 0) return undefined;
    const timer = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) {
      setError('Enter the 6-digit code from your email.');
      return;
    }
    setIsVerifying(true);
    setError(null);
    try {
      const device = await getDeviceSafely();
      await verifyOtp(email, otp, device);
      // Success signs the student in, and the app moves on from this screen
    } catch (err) {
      setError(err.message || 'Verification failed. Please try again.');
      setIsVerifying(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f8fafc', color: '#0f172a', padding: '2rem 1rem' }}>
      <div style={{ width: '100%', maxWidth: '420px' }}>
        <button onClick={onBack} style={{ ...linkStyle, color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', marginBottom: '1.5rem' }}>
          <ArrowLeft size={16} /> Back
        </button>

        <div className="disha-card" style={{ padding: '2.5rem 2rem', boxShadow: '0 4px 20px rgba(15, 23, 42, 0.08)' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '1.5rem' }}>
            <div style={{ width: '50px', height: '50px', borderRadius: '12px', backgroundColor: '#1d4ed8', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', marginBottom: '1rem' }}>
              <MailCheck size={26} />
            </div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.25rem' }}>Verify your email</h2>
            <p style={{ fontSize: '0.88rem', color: '#64748b', textAlign: 'center' }}>
              Enter the code to activate your account. Allow notifications when asked to receive exam alerts.
            </p>
          </div>

          {error && <div role="alert" style={boxStyle(true)}>{error}</div>}
          {notice && !error && <div role="status" style={boxStyle(false)}>{notice}</div>}

          <form onSubmit={handleSubmit}>
            <label htmlFor="otp-input" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '0.4rem' }}>
              Verification code
            </label>
            <input
              id="otp-input"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              placeholder="123456"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="form-input"
              style={{ textAlign: 'center', fontSize: '1.4rem', letterSpacing: '0.4em' }}
            />
            <button type="submit" className="btn-primary" disabled={isVerifying || otp.length !== 6} style={{ width: '100%', padding: '0.85rem', marginTop: '1.25rem', fontSize: '0.95rem' }}>
              {isVerifying ? 'Verifying...' : 'Verify and Continue'}
            </button>
          </form>

          <p style={{ fontSize: '0.88rem', color: '#64748b', textAlign: 'center', marginTop: '1.5rem' }}>
            Didn&apos;t get it? Check spam, or{' '}
            <button type="button" onClick={resend} disabled={wait > 0 || isVerifying} style={{ ...linkStyle, color: wait > 0 ? '#94a3b8' : '#1d4ed8', cursor: wait > 0 ? 'default' : 'pointer' }}>
              {wait > 0 ? `resend in ${wait}s` : 'resend the code'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

export default OtpVerification;
