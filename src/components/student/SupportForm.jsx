import React, { useState } from 'react';
import { LifeBuoy, Send, CheckCircle2, AlertCircle, ArrowLeft } from 'lucide-react';
import studentApi from '../../services/studentApi.js';

// ─── Shared input styles (match student portal design) ────────────────────────

const inputBase = {
  width: '100%',
  padding: '0.75rem 1rem',
  borderRadius: '10px',
  border: '1.5px solid #e2e8f0',
  fontSize: '0.92rem',
  color: '#0f172a',
  backgroundColor: '#ffffff',
  outline: 'none',
  boxSizing: 'border-box',
  transition: 'border-color 0.15s, box-shadow 0.15s',
  fontFamily: 'inherit'
};

const labelBase = {
  display: 'block',
  fontSize: '0.82rem',
  fontWeight: 600,
  color: '#334155',
  marginBottom: '0.5rem'
};

// ─── SupportForm Component ────────────────────────────────────────────────────

export default function SupportForm({ student, onBack }) {
  const [title,       setTitle]       = useState('');
  const [description, setDescription] = useState('');
  const [errors,      setErrors]      = useState({});
  const [submitting,  setSubmitting]  = useState(false);
  const [submitted,   setSubmitted]   = useState(false);
  const [apiError,    setApiError]    = useState('');

  // ── Validation ──────────────────────────────────────────────────────────────

  const validate = () => {
    const e = {};
    if (!title.trim())       e.title       = 'Please enter a title for your request.';
    if (!description.trim()) e.description = 'Please describe your issue or question.';
    return e;
  };

  // ── Submit ──────────────────────────────────────────────────────────────────

  const handleSubmit = async (e) => {
    e.preventDefault();
    const valErrors = validate();
    if (Object.keys(valErrors).length) { setErrors(valErrors); return; }

    setSubmitting(true);
    setApiError('');
    try {
      await studentApi.submitSupportRequest({ title: title.trim(), description: description.trim() });
      setSubmitted(true);
    } catch (err) {
      setApiError(err.message || 'Failed to submit your request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleNew = () => {
    setTitle('');
    setDescription('');
    setErrors({});
    setApiError('');
    setSubmitted(false);
  };

  // ── Success screen ──────────────────────────────────────────────────────────

  if (submitted) {
    return (
      <div style={{ maxWidth: '640px', margin: '0 auto', padding: '2rem 1rem' }}>
        <div style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 4px 24px rgba(15,23,42,0.07)',
          padding: '3rem 2.5rem',
          textAlign: 'center'
        }}>
          <div style={{
            width: '64px', height: '64px', borderRadius: '50%',
            backgroundColor: '#f0fdf4', border: '2px solid #bbf7d0',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 1.25rem'
          }}>
            <CheckCircle2 size={32} color="#16a34a" />
          </div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.5rem' }}>
            Request Submitted!
          </h2>
          <p style={{ fontSize: '0.92rem', color: '#475569', marginBottom: '0.4rem' }}>
            Your support request has been received by the DISHA team.
          </p>
          <p style={{ fontSize: '0.84rem', color: '#64748b', marginBottom: '2rem' }}>
            We will review your request and get back to you shortly.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={handleNew}
              style={{
                padding: '0.65rem 1.4rem', borderRadius: '10px',
                border: '1.5px solid #e2e8f0', backgroundColor: '#f8fafc',
                color: '#334155', fontSize: '0.9rem', fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Submit Another Request
            </button>
            {onBack && (
              <button
                onClick={onBack}
                style={{
                  padding: '0.65rem 1.4rem', borderRadius: '10px',
                  border: 'none', backgroundColor: '#1d4ed8',
                  color: '#ffffff', fontSize: '0.9rem', fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Back to Dashboard
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── Form ────────────────────────────────────────────────────────────────────

  return (
    <div style={{ maxWidth: '640px', margin: '0 auto', padding: '2rem 1rem' }}>
      {/* Page header */}
      <div style={{ marginBottom: '1.75rem' }}>
        {onBack && (
          <button
            onClick={onBack}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.4rem',
              background: 'none', border: 'none', cursor: 'pointer',
              color: '#64748b', fontSize: '0.84rem', fontWeight: 500,
              padding: 0, marginBottom: '1rem'
            }}
          >
            <ArrowLeft size={15} /> Back
          </button>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <div style={{
            width: '46px', height: '46px', borderRadius: '12px',
            backgroundColor: '#eff6ff', border: '1.5px solid #bfdbfe',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <LifeBuoy size={22} color="#1d4ed8" />
          </div>
          <div>
            <h1 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              Contact Support
            </h1>
            <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0 }}>
              Submit a request and our team will respond promptly.
            </p>
          </div>
        </div>
      </div>

      {/* Form card */}
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '16px',
        border: '1px solid #e2e8f0',
        boxShadow: '0 4px 24px rgba(15,23,42,0.07)',
        padding: '2rem'
      }}>
        {/* Student info strip */}
        {student && (
          <div style={{
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '10px',
            padding: '0.75rem 1rem',
            marginBottom: '1.5rem',
            fontSize: '0.84rem',
            color: '#475569'
          }}>
            Submitting as: <strong style={{ color: '#0f172a' }}>{student.name}</strong>
            {student.email && <span style={{ marginLeft: '0.75rem', color: '#94a3b8' }}>{student.email}</span>}
          </div>
        )}

        {/* API error */}
        {apiError && (
          <div style={{
            display: 'flex', alignItems: 'flex-start', gap: '0.6rem',
            backgroundColor: '#fef2f2', border: '1px solid #fecaca',
            borderRadius: '10px', padding: '0.85rem 1rem',
            color: '#dc2626', fontSize: '0.88rem', marginBottom: '1.25rem'
          }}>
            <AlertCircle size={16} style={{ marginTop: '0.1rem', flexShrink: 0 }} />
            <span>{apiError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {/* Title field */}
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={labelBase} htmlFor="support-title">
              Title <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <input
              id="support-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors((p) => ({ ...p, title: '' }));
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#1d4ed8';
                e.target.style.boxShadow   = '0 0 0 3px rgba(29,78,216,0.1)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = errors.title ? '#ef4444' : '#e2e8f0';
                e.target.style.boxShadow   = 'none';
              }}
              style={{
                ...inputBase,
                borderColor: errors.title ? '#ef4444' : '#e2e8f0'
              }}
              placeholder="e.g. Issue with college search results"
              maxLength={150}
              disabled={submitting}
            />
            {errors.title ? (
              <p style={{ fontSize: '0.78rem', color: '#ef4444', marginTop: '0.35rem' }}>{errors.title}</p>
            ) : (
              <p style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: '0.3rem' }}>
                {title.length}/150 characters
              </p>
            )}
          </div>

          {/* Description field */}
          <div style={{ marginBottom: '1.75rem' }}>
            <label style={labelBase} htmlFor="support-description">
              Description <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <textarea
              id="support-description"
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (errors.description) setErrors((p) => ({ ...p, description: '' }));
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#1d4ed8';
                e.target.style.boxShadow   = '0 0 0 3px rgba(29,78,216,0.1)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = errors.description ? '#ef4444' : '#e2e8f0';
                e.target.style.boxShadow   = 'none';
              }}
              style={{
                ...inputBase,
                borderColor: errors.description ? '#ef4444' : '#e2e8f0',
                minHeight: '140px',
                resize: 'vertical',
                lineHeight: 1.6
              }}
              placeholder="Describe your issue or question in detail. Include any error messages or steps you have already tried."
              maxLength={2000}
              disabled={submitting}
            />
            {errors.description ? (
              <p style={{ fontSize: '0.78rem', color: '#ef4444', marginTop: '0.35rem' }}>{errors.description}</p>
            ) : (
              <p style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: '0.3rem' }}>
                {description.length}/2000 characters
              </p>
            )}
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={submitting}
            style={{
              width: '100%',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
              padding: '0.8rem 1.5rem', borderRadius: '10px',
              border: 'none',
              backgroundColor: submitting ? '#93c5fd' : '#1d4ed8',
              color: '#ffffff',
              fontSize: '0.95rem', fontWeight: 700,
              cursor: submitting ? 'not-allowed' : 'pointer',
              transition: 'background-color 0.15s'
            }}
          >
            {submitting ? (
              <>
                <span style={{
                  width: '16px', height: '16px', border: '2px solid #ffffff',
                  borderTopColor: 'transparent', borderRadius: '50%',
                  animation: 'spin 0.7s linear infinite', display: 'inline-block'
                }} />
                Submitting…
              </>
            ) : (
              <>
                <Send size={16} />
                Submit Request
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

