import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Building2,
  MapPin,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Globe,
  Phone,
  Mail,
  ChevronLeft,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';
import api from '../services/api.js';

// ─── Constants ────────────────────────────────────────────────────────────────

const COLLEGE_TYPES = [
  'Government',
  'Government Aided',
  'Self-Financing',
  'Govt. Controlled Self-Financing',
  'Autonomous',
  'Institute of National Importance',
  'Deemed University',
  'Private University',
  'Government Medical',
  'Arts & Science',
  'Engineering',
  'Polytechnic',
  'Other'
];

const NAAC_GRADES = ['A++', 'A+', 'A', 'B++', 'B+', 'B', 'C', 'Not Accredited'];

const VERIFICATION_STATUSES = ['Verified', 'Pending Verification', 'Unverified'];

const ITEMS_PER_PAGE = 8;

const EMPTY_FORM = {
  name: '',
  type: '',
  'location.address': '',
  naacGrade: '',
  ranking: '',
  state: '',
  district: '',
  city: '',
  description: '',
  website: '',
  contactEmail: '',
  contactPhone: '',
  affiliation: '',
  establishedYear: '',
  verificationStatus: 'Verified',
  feeRange: '',
  eligibility: ''
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildPayload(form) {
  const payload = {
    name: form.name.trim(),
    type: form.type.trim(),
    location: {
      address: form['location.address'].trim(),
      latitude: null,
      longitude: null
    }
  };

  const optionals = [
    'naacGrade', 'ranking', 'state', 'district', 'city',
    'description', 'website', 'contactEmail', 'contactPhone',
    'affiliation', 'feeRange', 'eligibility', 'verificationStatus'
  ];
  optionals.forEach((k) => {
    if (form[k] !== '' && form[k] !== null && form[k] !== undefined) {
      payload[k] = typeof form[k] === 'string' ? form[k].trim() : form[k];
    }
  });

  if (form.establishedYear !== '' && !isNaN(Number(form.establishedYear))) {
    payload.establishedYear = Number(form.establishedYear);
  }

  return payload;
}

function formFromCollege(college) {
  return {
    name: college.name || '',
    type: college.type || '',
    'location.address': college.location?.address || '',
    naacGrade: college.naacGrade || '',
    ranking: college.ranking || '',
    state: college.state || '',
    district: college.district || '',
    city: college.city || '',
    description: college.description || '',
    website: college.website || '',
    contactEmail: college.contactEmail || '',
    contactPhone: college.contactPhone || '',
    affiliation: college.affiliation || '',
    establishedYear: college.establishedYear ? String(college.establishedYear) : '',
    verificationStatus: college.verificationStatus || 'Verified',
    feeRange: college.feeRange || '',
    eligibility: college.eligibility || ''
  };
}

// ─── Shared style helpers ─────────────────────────────────────────────────────

const sidebarBtn = (active) => ({
  width: '100%',
  display: 'flex',
  alignItems: 'center',
  gap: '0.75rem',
  padding: '0.7rem 0.85rem',
  borderRadius: '8px',
  border: 'none',
  cursor: 'pointer',
  fontSize: '0.88rem',
  fontWeight: active ? 600 : 500,
  color: active ? '#7c3aed' : '#5b5273',
  backgroundColor: active ? '#f5f3ff' : 'transparent',
  borderLeft: active ? '3px solid #7c3aed' : '3px solid transparent',
  marginBottom: '0.25rem',
  transition: 'all 0.15s ease'
});

const inputStyle = {
  width: '100%',
  padding: '0.65rem 0.9rem',
  borderRadius: '8px',
  border: '1.5px solid #ddd6fe',
  fontSize: '0.88rem',
  color: '#1e1035',
  backgroundColor: '#fff',
  outline: 'none',
  boxSizing: 'border-box',
  transition: 'border-color 0.15s'
};

const labelStyle = {
  display: 'block',
  fontSize: '0.78rem',
  fontWeight: 600,
  color: '#5b5273',
  marginBottom: '0.35rem',
  textTransform: 'uppercase',
  letterSpacing: '0.04em'
};

// ─── Badge helper ─────────────────────────────────────────────────────────────

function VerificationBadge({ status }) {
  const map = {
    'Verified': { cls: 'badge-emerald', label: '✓ Verified' },
    'Pending Verification': { cls: 'badge-amber', label: '⏳ Pending' },
    'Unverified': { cls: 'badge-rose', label: '✗ Unverified' }
  };
  const { cls, label } = map[status] || map['Unverified'];
  return <span className={`badge ${cls}`}>{label}</span>;
}

// ─── Form Modal ───────────────────────────────────────────────────────────────

function CollegeFormModal({ mode, initialData, onClose, onSaved }) {
  const [form, setForm] = useState(initialData || EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');

  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => { const e = { ...prev }; delete e[key]; return e; });
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'College name is required.';
    if (!form.type.trim()) e.type = 'College type is required.';
    if (!form['location.address'].trim()) e['location.address'] = 'Address is required.';
    if (form.establishedYear && isNaN(Number(form.establishedYear))) {
      e.establishedYear = 'Must be a valid year (e.g. 1985).';
    }
    if (form.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail)) {
      e.contactEmail = 'Enter a valid email address.';
    }
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const valErrors = validate();
    if (Object.keys(valErrors).length) { setErrors(valErrors); return; }

    setSubmitting(true);
    setApiError('');
    try {
      const payload = buildPayload(form);
      if (mode === 'add') {
        await api.createCollege(payload);
      } else {
        await api.updateCollege(initialData._id, payload);
      }
      onSaved();
    } catch (err) {
      setApiError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const title = mode === 'add' ? 'Add New College' : 'Edit College';

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1000,
      backgroundColor: 'rgba(30,16,53,0.45)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '1rem'
    }}>
      <div style={{
        backgroundColor: '#fff',
        borderRadius: '16px',
        width: '100%',
        maxWidth: '680px',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 20px 60px rgba(124,58,237,0.18)'
      }}>
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '1.25rem 1.5rem',
          borderBottom: '1.5px solid #ede9fe'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div style={{
              width: '36px', height: '36px', borderRadius: '10px',
              background: 'linear-gradient(135deg, #7c3aed, #8b5cf6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <Building2 size={18} color="#fff" />
            </div>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#1e1035', margin: 0 }}>{title}</h3>
              <p style={{ fontSize: '0.74rem', color: '#7c6f93', margin: 0 }}>
                {mode === 'add' ? 'Fill in the details to register a new institution.' : 'Update the institution details below.'}
              </p>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#7c6f93', padding: '0.25rem' }}>
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} style={{ padding: '1.5rem' }}>
          {apiError && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              backgroundColor: '#fef2f2', border: '1px solid #fecaca',
              borderRadius: '8px', padding: '0.75rem 1rem',
              color: '#dc2626', fontSize: '0.84rem', marginBottom: '1.25rem'
            }}>
              <AlertCircle size={16} /> {apiError}
            </div>
          )}

          {/* Required fields */}
          <p style={{ fontSize: '0.72rem', fontWeight: 700, color: '#7c3aed', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.85rem' }}>
            Required Information
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
            {/* Name */}
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>College Name *</label>
              <input
                style={{ ...inputStyle, borderColor: errors.name ? '#f87171' : '#ddd6fe' }}
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                placeholder="e.g. College of Engineering Trivandrum"
              />
              {errors.name && <p style={{ fontSize: '0.74rem', color: '#dc2626', marginTop: '0.3rem' }}>{errors.name}</p>}
            </div>

            {/* Type */}
            <div>
              <label style={labelStyle}>College Type *</label>
              <select
                style={{ ...inputStyle, borderColor: errors.type ? '#f87171' : '#ddd6fe' }}
                value={form.type}
                onChange={(e) => set('type', e.target.value)}
              >
                <option value="">Select type…</option>
                {COLLEGE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              {errors.type && <p style={{ fontSize: '0.74rem', color: '#dc2626', marginTop: '0.3rem' }}>{errors.type}</p>}
            </div>

            {/* Verification Status */}
            <div>
              <label style={labelStyle}>Verification Status</label>
              <select
                style={inputStyle}
                value={form.verificationStatus}
                onChange={(e) => set('verificationStatus', e.target.value)}
              >
                {VERIFICATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            {/* Address */}
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>Address *</label>
              <input
                style={{ ...inputStyle, borderColor: errors['location.address'] ? '#f87171' : '#ddd6fe' }}
                value={form['location.address']}
                onChange={(e) => set('location.address', e.target.value)}
                placeholder="e.g. Thiruvananthapuram, Kerala, India"
              />
              {errors['location.address'] && <p style={{ fontSize: '0.74rem', color: '#dc2626', marginTop: '0.3rem' }}>{errors['location.address']}</p>}
            </div>
          </div>

          {/* Optional fields */}
          <p style={{ fontSize: '0.72rem', fontWeight: 700, color: '#7c3aed', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.85rem', marginTop: '0.5rem' }}>
            Optional Details
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
            <div>
              <label style={labelStyle}>State</label>
              <input style={inputStyle} value={form.state} onChange={(e) => set('state', e.target.value)} placeholder="e.g. Kerala" />
            </div>
            <div>
              <label style={labelStyle}>District</label>
              <input style={inputStyle} value={form.district} onChange={(e) => set('district', e.target.value)} placeholder="e.g. Thiruvananthapuram" />
            </div>
            <div>
              <label style={labelStyle}>City</label>
              <input style={inputStyle} value={form.city} onChange={(e) => set('city', e.target.value)} placeholder="e.g. Trivandrum" />
            </div>
            <div>
              <label style={labelStyle}>Established Year</label>
              <input
                style={{ ...inputStyle, borderColor: errors.establishedYear ? '#f87171' : '#ddd6fe' }}
                value={form.establishedYear}
                onChange={(e) => set('establishedYear', e.target.value)}
                placeholder="e.g. 1957"
                type="number"
                min="1800"
                max="2099"
              />
              {errors.establishedYear && <p style={{ fontSize: '0.74rem', color: '#dc2626', marginTop: '0.3rem' }}>{errors.establishedYear}</p>}
            </div>
            <div>
              <label style={labelStyle}>NAAC Grade</label>
              <select style={inputStyle} value={form.naacGrade} onChange={(e) => set('naacGrade', e.target.value)}>
                <option value="">Select grade…</option>
                {NAAC_GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Ranking</label>
              <input style={inputStyle} value={form.ranking} onChange={(e) => set('ranking', e.target.value)} placeholder="e.g. #1 State, #23 NIRF" />
            </div>
            <div>
              <label style={labelStyle}>Affiliation</label>
              <input style={inputStyle} value={form.affiliation} onChange={(e) => set('affiliation', e.target.value)} placeholder="e.g. University of Kerala" />
            </div>
            <div>
              <label style={labelStyle}>Fee Range</label>
              <input style={inputStyle} value={form.feeRange} onChange={(e) => set('feeRange', e.target.value)} placeholder="e.g. ₹25,000 – ₹1,20,000/yr" />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>Eligibility</label>
              <input style={inputStyle} value={form.eligibility} onChange={(e) => set('eligibility', e.target.value)} placeholder="e.g. KEAM / JEE rank holders" />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>Description</label>
              <textarea
                style={{ ...inputStyle, minHeight: '72px', resize: 'vertical' }}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                placeholder="Short description of the institution…"
              />
            </div>
            <div>
              <label style={labelStyle}>Website</label>
              <input style={inputStyle} value={form.website} onChange={(e) => set('website', e.target.value)} placeholder="https://…" />
            </div>
            <div>
              <label style={labelStyle}>Contact Email</label>
              <input
                style={{ ...inputStyle, borderColor: errors.contactEmail ? '#f87171' : '#ddd6fe' }}
                value={form.contactEmail}
                onChange={(e) => set('contactEmail', e.target.value)}
                placeholder="principal@college.edu"
              />
              {errors.contactEmail && <p style={{ fontSize: '0.74rem', color: '#dc2626', marginTop: '0.3rem' }}>{errors.contactEmail}</p>}
            </div>
            <div>
              <label style={labelStyle}>Contact Phone</label>
              <input style={inputStyle} value={form.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} placeholder="+91 471 …" />
            </div>
          </div>

          {/* Footer buttons */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
            <button type="button" onClick={onClose} className="btn-secondary" style={{ fontSize: '0.88rem' }} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" style={{ fontSize: '0.88rem', minWidth: '130px' }} disabled={submitting}>
              {submitting
                ? (mode === 'add' ? 'Adding…' : 'Saving…')
                : (mode === 'add' ? '+ Add College' : 'Save Changes')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Delete Confirm Modal ─────────────────────────────────────────────────────

function DeleteConfirmModal({ college, onClose, onDeleted }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const handleDelete = async () => {
    setDeleting(true);
    setError('');
    try {
      await api.deleteCollege(college._id);
      onDeleted();
    } catch (err) {
      setError(err.message || 'Failed to delete. Try again.');
      setDeleting(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1000,
      backgroundColor: 'rgba(30,16,53,0.45)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '1rem'
    }}>
      <div style={{
        backgroundColor: '#fff', borderRadius: '16px',
        width: '100%', maxWidth: '420px',
        padding: '2rem',
        boxShadow: '0 20px 60px rgba(124,58,237,0.18)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
          <div style={{
            width: '40px', height: '40px', borderRadius: '10px',
            backgroundColor: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <Trash2 size={20} color="#dc2626" />
          </div>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#1e1035', margin: 0 }}>Delete College?</h3>
        </div>
        <p style={{ fontSize: '0.88rem', color: '#5b5273', marginBottom: '0.5rem' }}>
          You are about to permanently delete:
        </p>
        <p style={{ fontSize: '0.92rem', fontWeight: 700, color: '#1e1035', marginBottom: '1.25rem' }}>
          {college.name}
        </p>
        <p style={{ fontSize: '0.82rem', color: '#dc2626', marginBottom: '1.5rem' }}>
          This action cannot be undone. The college record will be removed from MongoDB.
        </p>
        {error && (
          <div style={{
            backgroundColor: '#fef2f2', border: '1px solid #fecaca',
            borderRadius: '8px', padding: '0.65rem 1rem',
            color: '#dc2626', fontSize: '0.82rem', marginBottom: '1rem'
          }}>
            {error}
          </div>
        )}
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
          <button className="btn-secondary" onClick={onClose} disabled={deleting} style={{ fontSize: '0.88rem' }}>
            Cancel
          </button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            style={{
              backgroundColor: '#dc2626', color: '#fff', border: 'none',
              borderRadius: '8px', padding: '0.6rem 1.2rem',
              fontSize: '0.88rem', fontWeight: 600, cursor: 'pointer'
            }}
          >
            {deleting ? 'Deleting…' : 'Yes, Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── College Card ─────────────────────────────────────────────────────────────

function CollegeCard({ college, onEdit, onDelete }) {
  return (
    <div className="glass-panel glass-panel-hover" style={{
      padding: '1.25rem 1.5rem',
      display: 'flex',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: '1rem'
    }}>
      {/* Left — icon + info */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', flex: 1, minWidth: 0 }}>
        <div style={{
          width: '46px', height: '46px', flexShrink: 0,
          borderRadius: '12px',
          backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe',
          display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#7c3aed'
        }}>
          <Building2 size={22} />
        </div>

        <div style={{ minWidth: 0 }}>
          <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#1e1035', marginBottom: '0.25rem', wordBreak: 'break-word' }}>
            {college.name}
          </h4>

          {/* Address + type row */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem 0.75rem', fontSize: '0.78rem', color: '#7c6f93', marginBottom: '0.5rem' }}>
            {college.location?.address && (
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <MapPin size={12} /> {college.location.address}
              </span>
            )}
            {college.type && (
              <>
                <span style={{ color: '#c4b5fd' }}>•</span>
                <span>{college.type}</span>
              </>
            )}
            {college.affiliation && (
              <>
                <span style={{ color: '#c4b5fd' }}>•</span>
                <span>{college.affiliation}</span>
              </>
            )}
          </div>

          {/* Contact row */}
          {(college.website || college.contactEmail || college.contactPhone) && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem 1rem', fontSize: '0.74rem', color: '#7c6f93', marginBottom: '0.5rem' }}>
              {college.website && (
                <a href={college.website} target="_blank" rel="noopener noreferrer"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#7c3aed', textDecoration: 'none' }}>
                  <Globe size={12} /> {college.website.replace(/^https?:\/\//, '')}
                </a>
              )}
              {college.contactEmail && (
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <Mail size={12} /> {college.contactEmail}
                </span>
              )}
              {college.contactPhone && (
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <Phone size={12} /> {college.contactPhone}
                </span>
              )}
            </div>
          )}

          {/* Badges row */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.1rem' }}>
            {college.naacGrade && (
              <span className="badge badge-violet">NAAC: {college.naacGrade}</span>
            )}
            {college.ranking && (
              <span className="badge badge-emerald">{college.ranking}</span>
            )}
            {college.establishedYear && (
              <span className="badge badge-amber">Est. {college.establishedYear}</span>
            )}
            <VerificationBadge status={college.verificationStatus || 'Unverified'} />
          </div>
        </div>
      </div>

      {/* Right — action buttons */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flexShrink: 0 }}>
        <button
          onClick={() => onEdit(college)}
          style={{
            display: 'flex', alignItems: 'center', gap: '0.4rem',
            padding: '0.45rem 0.85rem', borderRadius: '8px',
            border: '1.5px solid #ddd6fe', backgroundColor: '#f5f3ff',
            color: '#7c3aed', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer'
          }}
        >
          <Pencil size={13} /> Edit
        </button>
        <button
          onClick={() => onDelete(college)}
          style={{
            display: 'flex', alignItems: 'center', gap: '0.4rem',
            padding: '0.45rem 0.85rem', borderRadius: '8px',
            border: '1.5px solid #fecaca', backgroundColor: '#fef2f2',
            color: '#dc2626', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer'
          }}
        >
          <Trash2 size={13} /> Delete
        </button>
      </div>
    </div>
  );
}

// ─── Main CollegesTab Component ───────────────────────────────────────────────

export default function CollegesTab() {
  const [colleges, setColleges] = useState([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [modal, setModal] = useState(null); // null | { kind: 'add' } | { kind: 'edit', college } | { kind: 'delete', college }

  const debounceRef = useRef(null);
  const successTimer = useRef(null);

  // ── Fetch ──────────────────────────────────────────────────────────────────

  const fetchColleges = useCallback(async (opts = {}) => {
    setIsLoading(true);
    setFetchError('');
    try {
      const params = {
        search: opts.search !== undefined ? opts.search : search,
        type: opts.typeFilter !== undefined ? opts.typeFilter : typeFilter,
        sort: 'name_asc'
      };
      const result = await api.getColleges(params);
      setColleges(result.colleges || []);
      setTotal(result.total || 0);
      setPage(1);
    } catch (err) {
      setFetchError(err.message || 'Failed to load colleges. Check your connection.');
      setColleges([]);
      setTotal(0);
    } finally {
      setIsLoading(false);
    }
  }, [search, typeFilter]);

  useEffect(() => {
    fetchColleges();
  }, []);

  // ── Search debounce ────────────────────────────────────────────────────────

  const handleSearchChange = (value) => {
    setSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchColleges({ search: value, typeFilter });
    }, 350);
  };

  const handleTypeChange = (value) => {
    setTypeFilter(value);
    fetchColleges({ search, typeFilter: value });
  };

  // ── Success banner ─────────────────────────────────────────────────────────

  const showSuccess = (msg) => {
    setSuccessMsg(msg);
    if (successTimer.current) clearTimeout(successTimer.current);
    successTimer.current = setTimeout(() => setSuccessMsg(''), 5000);
  };

  // ── Modal callbacks ────────────────────────────────────────────────────────

  const handleAddSaved = async () => {
    setModal(null);
    await fetchColleges({ search, typeFilter });
    showSuccess('College added successfully!');
  };

  const handleEditSaved = async () => {
    setModal(null);
    await fetchColleges({ search, typeFilter });
    showSuccess('College updated successfully!');
  };

  const handleDeleted = async () => {
    setModal(null);
    await fetchColleges({ search, typeFilter });
    showSuccess('College deleted successfully!');
  };

  // ── Pagination ─────────────────────────────────────────────────────────────

  const totalPages = Math.max(1, Math.ceil(colleges.length / ITEMS_PER_PAGE));
  const paginatedColleges = colleges.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <>
      {/* Modals */}
      {modal?.kind === 'add' && (
        <CollegeFormModal
          mode="add"
          initialData={EMPTY_FORM}
          onClose={() => setModal(null)}
          onSaved={handleAddSaved}
        />
      )}
      {modal?.kind === 'edit' && (
        <CollegeFormModal
          mode="edit"
          initialData={{ ...formFromCollege(modal.college), _id: modal.college._id }}
          onClose={() => setModal(null)}
          onSaved={handleEditSaved}
        />
      )}
      {modal?.kind === 'delete' && (
        <DeleteConfirmModal
          college={modal.college}
          onClose={() => setModal(null)}
          onDeleted={handleDeleted}
        />
      )}

      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#1e1035', marginBottom: '0.2rem' }}>
            Higher Education Institutions
          </h2>
          <p style={{ fontSize: '0.82rem', color: '#7c6f93' }}>
            Manage verified colleges — connected to MongoDB
          </p>
        </div>
        <button
          className="btn-primary"
          style={{ fontSize: '0.85rem', padding: '0.6rem 1.1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
          onClick={() => setModal({ kind: 'add' })}
        >
          <Plus size={16} /> Add New College
        </button>
      </div>

      {/* Stats strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
        {[
          { label: 'Total Colleges', value: total, icon: <Building2 size={18} color="#7c3aed" />, cls: 'badge-violet' },
          { label: 'Verified', value: colleges.filter((c) => c.verificationStatus === 'Verified').length, icon: <ShieldCheck size={18} color="#059669" />, cls: 'badge-emerald' },
          { label: 'Pending Review', value: colleges.filter((c) => c.verificationStatus === 'Pending Verification').length, icon: <AlertCircle size={18} color="#d97706" />, cls: 'badge-amber' }
        ].map(({ label, value, icon, cls }) => (
          <div key={label} className="glass-panel" style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: '#f5f3ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {icon}
            </div>
            <div>
              <p style={{ fontSize: '1.4rem', fontWeight: 800, color: '#1e1035', margin: 0, lineHeight: 1 }}>{isLoading ? '…' : value}</p>
              <p style={{ fontSize: '0.74rem', color: '#7c6f93', margin: 0 }}>{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap', alignItems: 'center' }}>
        {/* Search */}
        <div style={{ position: 'relative', flex: 1, minWidth: '200px' }}>
          <Search size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#a89ec0' }} />
          <input
            style={{ ...inputStyle, paddingLeft: '2.2rem', maxWidth: '380px' }}
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search by name, location, affiliation…"
          />
        </div>

        {/* Type filter */}
        <select
          style={{ ...inputStyle, width: 'auto', minWidth: '170px' }}
          value={typeFilter}
          onChange={(e) => handleTypeChange(e.target.value)}
        >
          <option value="all">All Types</option>
          {COLLEGE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>

        {/* Refresh */}
        <button
          onClick={() => fetchColleges({ search, typeFilter })}
          disabled={isLoading}
          style={{
            display: 'flex', alignItems: 'center', gap: '0.4rem',
            padding: '0.6rem 0.9rem', borderRadius: '8px',
            border: '1.5px solid #ddd6fe', backgroundColor: '#f5f3ff',
            color: '#7c3aed', fontSize: '0.82rem', fontWeight: 600,
            cursor: isLoading ? 'not-allowed' : 'pointer', flexShrink: 0
          }}
        >
          <RefreshCw size={14} style={{ animation: isLoading ? 'spin 1s linear infinite' : 'none' }} />
          Refresh
        </button>
      </div>

      {/* Success banner */}
      {successMsg && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: '0.5rem',
          backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0',
          borderRadius: '8px', padding: '0.75rem 1rem',
          color: '#16a34a', fontSize: '0.88rem', marginBottom: '1rem'
        }}>
          <CheckCircle2 size={16} /> {successMsg}
        </div>
      )}

      {/* Error banner */}
      {fetchError && !isLoading && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: '0.5rem',
          backgroundColor: '#fef2f2', border: '1px solid #fecaca',
          borderRadius: '8px', padding: '0.75rem 1rem',
          color: '#dc2626', fontSize: '0.88rem', marginBottom: '1rem'
        }}>
          <AlertCircle size={16} /> {fetchError}
        </div>
      )}

      {/* Loading skeleton */}
      {isLoading && (
        <div style={{ display: 'grid', gap: '0.85rem' }}>
          {[1, 2, 3].map((n) => (
            <div key={n} className="glass-panel" style={{ padding: '1.25rem 1.5rem', height: '90px', animation: 'pulse 1.5s ease-in-out infinite' }}>
              <div style={{ width: '60%', height: '14px', backgroundColor: '#ede9fe', borderRadius: '6px', marginBottom: '0.6rem' }} />
              <div style={{ width: '40%', height: '11px', backgroundColor: '#f5f3ff', borderRadius: '6px' }} />
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!isLoading && !fetchError && colleges.length === 0 && (
        <div className="glass-panel" style={{ padding: '3rem 2rem', textAlign: 'center' }}>
          <Building2 size={40} color="#c4b5fd" style={{ margin: '0 auto 0.85rem' }} />
          <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#1e1035', marginBottom: '0.4rem' }}>
            {search || typeFilter !== 'all' ? 'No colleges match your filters.' : 'No colleges added yet.'}
          </h3>
          <p style={{ fontSize: '0.84rem', color: '#7c6f93', marginBottom: '1.25rem' }}>
            {search || typeFilter !== 'all'
              ? 'Try clearing the search or changing the type filter.'
              : 'Click "Add New College" to register the first institution.'}
          </p>
          {(!search && typeFilter === 'all') && (
            <button className="btn-primary" style={{ fontSize: '0.85rem' }} onClick={() => setModal({ kind: 'add' })}>
              + Add New College
            </button>
          )}
        </div>
      )}

      {/* College cards */}
      {!isLoading && colleges.length > 0 && (
        <>
          <div style={{ display: 'grid', gap: '0.85rem', marginBottom: '1.25rem' }}>
            {paginatedColleges.map((college) => (
              <CollegeCard
                key={college._id}
                college={college}
                onEdit={(c) => setModal({ kind: 'edit', college: c })}
                onDelete={(c) => setModal({ kind: 'delete', college: c })}
              />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.5rem' }}>
              <p style={{ fontSize: '0.78rem', color: '#7c6f93' }}>
                Showing {(page - 1) * ITEMS_PER_PAGE + 1}–{Math.min(page * ITEMS_PER_PAGE, colleges.length)} of {colleges.length} colleges
              </p>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <button
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                  style={{
                    padding: '0.4rem 0.75rem', borderRadius: '7px',
                    border: '1.5px solid #ddd6fe', backgroundColor: page === 1 ? '#f9f8ff' : '#f5f3ff',
                    color: page === 1 ? '#c4b5fd' : '#7c3aed', cursor: page === 1 ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.82rem', fontWeight: 600
                  }}
                >
                  <ChevronLeft size={15} /> Prev
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    style={{
                      padding: '0.4rem 0.7rem', borderRadius: '7px',
                      border: `1.5px solid ${p === page ? '#7c3aed' : '#ddd6fe'}`,
                      backgroundColor: p === page ? '#7c3aed' : '#f5f3ff',
                      color: p === page ? '#fff' : '#7c3aed',
                      cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600
                    }}
                  >
                    {p}
                  </button>
                ))}
                <button
                  disabled={page === totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  style={{
                    padding: '0.4rem 0.75rem', borderRadius: '7px',
                    border: '1.5px solid #ddd6fe', backgroundColor: page === totalPages ? '#f9f8ff' : '#f5f3ff',
                    color: page === totalPages ? '#c4b5fd' : '#7c3aed', cursor: page === totalPages ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.82rem', fontWeight: 600
                  }}
                >
                  Next <ChevronRight size={15} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}

