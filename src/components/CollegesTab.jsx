import React, { useState, useEffect } from 'react';
import {
  Building2, MapPin, Plus, Edit2, Trash2, CheckCircle2, AlertCircle, X,
  Search, Filter, ChevronLeft, ChevronRight
} from 'lucide-react';
import useColleges from '../hooks/useColleges.js';
import { COLLEGE_TYPES, KERALA_DISTRICTS, VERIFICATION_STATUSES } from '../utils/collegeOptions.js';

const EMPTY_FORM = {
  name: '',
  type: COLLEGE_TYPES[0],
  affiliation: '',
  establishedYear: '',
  naacGrade: '',
  ranking: '',
  verificationStatus: 'Verified',
  address: '',
  city: '',
  district: '',
  state: 'Kerala',
  latitude: '',
  longitude: '',
  description: '',
  coursesOffered: '',
  feeRange: '',
  eligibility: '',
  admissionProcess: '',
  facilities: '',
  website: '',
  contactEmail: '',
  contactPhone: ''
};

// API document -> form values (lists become one item per line)
const toForm = (college) => {
  const form = {};
  for (const key of Object.keys(EMPTY_FORM)) {
    form[key] = college[key] ?? '';
  }
  form.address = college.location?.address ?? '';
  form.latitude = college.location?.latitude ?? '';
  form.longitude = college.location?.longitude ?? '';
  form.coursesOffered = (college.coursesOffered || []).join('\n');
  form.facilities = (college.facilities || []).join('\n');
  form.verificationStatus = college.verificationStatus || 'Verified';
  return form;
};

const toLines = (text) => text.split('\n').map((line) => line.trim()).filter(Boolean);

// Form values -> API body
const toPayload = (form) => {
  const { address, latitude, longitude, coursesOffered, facilities, ...rest } = form;
  return {
    ...rest,
    location: { address, latitude, longitude },
    coursesOffered: toLines(coursesOffered),
    facilities: toLines(facilities)
  };
};

const overlayStyle = {
  position: 'fixed', inset: 0, backgroundColor: 'rgba(30, 16, 53, 0.4)', backdropFilter: 'blur(4px)',
  display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem'
};
const modalStyle = {
  width: '100%', backgroundColor: '#ffffff', padding: '2rem', borderRadius: '16px',
  boxShadow: '0 20px 40px rgba(0,0,0,0.1)', maxHeight: '90vh', overflowY: 'auto'
};
const gridStyle = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0 1rem' };
const sectionStyle = { fontSize: '0.85rem', fontWeight: 800, color: '#7c3aed', margin: '0.5rem 0 0.75rem' };

const Banner = ({ type, children }) => {
  const isError = type === 'error';
  return (
    <div
      role={isError ? 'alert' : 'status'}
      style={{
        display: 'flex', alignItems: 'center', gap: '0.6rem', padding: '0.8rem 1.2rem', borderRadius: '12px',
        marginBottom: '1.25rem', fontSize: '0.85rem', fontWeight: 500,
        backgroundColor: isError ? '#fff1f2' : '#ecfdf5',
        border: `1px solid ${isError ? '#fecdd3' : '#a7f3d0'}`,
        color: isError ? '#e11d48' : '#059669'
      }}
    >
      {isError ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
      <span>{children}</span>
    </div>
  );
};

const Field = ({ label, children }) => (
  <label style={{ display: 'block', marginBottom: '1rem' }}>
    <span style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#5b5273', marginBottom: '0.4rem' }}>
      {label}
    </span>
    {children}
  </label>
);

const CollegesTab = () => {
  const {
    colleges, isLoading, isSubmitting, error, successMessage,
    search, setSearch, type, setType, page, setPage, pagination,
    addCollege, editCollege, removeCollege, clearMessages
  } = useColleges();

  const [searchInput, setSearchInput] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCollege, setEditingCollege] = useState(null);
  const [deletingCollege, setDeletingCollege] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  // Debounce typing before searching
  useEffect(() => {
    const timer = setTimeout(() => {
      const next = searchInput.trim();
      if (next !== search) {
        setSearch(next);
        setPage(1);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput, search, setSearch, setPage]);

  // Success banners fade on their own; errors stay until the next action
  useEffect(() => {
    if (!successMessage) return undefined;
    const timer = setTimeout(clearMessages, 5000);
    return () => clearTimeout(timer);
  }, [successMessage, clearMessages]);

  const openForm = (college = null) => {
    clearMessages();
    setEditingCollege(college);
    setForm(college ? toForm(college) : EMPTY_FORM);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    clearMessages();
    setIsFormOpen(false);
    setEditingCollege(null);
  };

  const openDelete = (college) => {
    clearMessages();
    setDeletingCollege(college);
  };

  const closeDelete = () => {
    clearMessages();
    setDeletingCollege(null);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = toPayload(form);
    const saved = editingCollege
      ? await editCollege(editingCollege._id, payload)
      : await addCollege(payload);
    if (saved) {
      setIsFormOpen(false);
      setEditingCollege(null);
    }
  };

  const handleDelete = async () => {
    if (await removeCollege(deletingCollege._id)) setDeletingCollege(null);
  };

  const input = (name, extra = {}) => (
    <input name={name} value={form[name]} onChange={handleChange} className="form-input" {...extra} />
  );
  const textarea = (name, extra = {}) => (
    <textarea
      name={name} value={form[name]} onChange={handleChange} className="form-input" rows={3}
      style={{ resize: 'vertical', fontFamily: 'inherit' }} {...extra}
    />
  );

  // Keep an older, non-standard type selectable while editing
  const typeOptions = form.type && !COLLEGE_TYPES.includes(form.type) ? [form.type, ...COLLEGE_TYPES] : COLLEGE_TYPES;
  const isFiltered = Boolean(search) || type !== 'all';

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#1e1035' }}>Higher Education Institutions</h2>
          <p style={{ fontSize: '0.82rem', color: '#7c6f93' }}>Manage the colleges students can search and compare</p>
        </div>
        <button onClick={() => openForm()} className="btn-primary" style={{ fontSize: '0.85rem', padding: '0.6rem 1rem' }}>
          <Plus size={16} /> Add New College
        </button>
      </div>

      {/* Search and filter */}
      <div className="glass-panel" style={{ padding: '1rem', marginBottom: '1.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ flex: '1 1 280px', position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#7c6f93' }} />
          <input
            type="text" className="form-input" aria-label="Search colleges"
            placeholder="Search by name, district, course or affiliation..."
            value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
            style={{ paddingLeft: '2.5rem' }}
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Filter size={16} style={{ color: '#7c6f93' }} />
          <select
            className="form-input" aria-label="Filter by college type" value={type}
            onChange={(e) => { setType(e.target.value); setPage(1); }}
          >
            <option value="all">All College Types</option>
            {COLLEGE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>

      {successMessage && <Banner type="success">{successMessage}</Banner>}
      {error && !isFormOpen && !deletingCollege && <Banner type="error">{error}</Banner>}

      {/* List */}
      {isLoading && colleges.length === 0 ? (
        <div style={{ padding: '3rem', display: 'flex', justifyContent: 'center' }}>
          <div className="spinner" style={{ width: '32px', height: '32px', border: '3px solid #ede9fe', borderTopColor: '#7c3aed', borderRadius: '50%' }} />
        </div>
      ) : colleges.length === 0 ? (
        <div className="glass-panel" style={{ padding: '3rem 2rem', textAlign: 'center', color: '#7c6f93' }}>
          <Building2 size={40} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
          <p>{isFiltered ? 'No colleges match your search or filter.' : 'No colleges yet. Click "Add New College" to create one.'}</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem', opacity: isLoading ? 0.6 : 1 }}>
          {colleges.map((college) => (
            <div key={college._id} className="glass-panel glass-panel-hover" style={{ padding: '1.25rem 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flex: '1 1 320px' }}>
                <div style={{ width: '46px', height: '46px', borderRadius: '12px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#7c3aed', flexShrink: 0 }}>
                  <Building2 size={24} />
                </div>
                <div>
                  <h4 style={{ fontSize: '1rem', fontWeight: 700, color: '#1e1035', marginBottom: '0.2rem' }}>{college.name}</h4>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.78rem', color: '#7c6f93', flexWrap: 'wrap' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <MapPin size={13} /> {[college.district, college.state].filter(Boolean).join(', ') || college.location?.address}
                    </span>
                    <span>•</span>
                    <span>{college.type}</span>
                    <span>•</span>
                    <span>{college.coursesOffered?.length || 0} courses</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                {college.naacGrade && <span className="badge badge-violet">NAAC: {college.naacGrade}</span>}
                {college.ranking && <span className="badge badge-emerald">{college.ranking}</span>}
                {college.verificationStatus && college.verificationStatus !== 'Verified' && (
                  <span className="badge badge-amber">{college.verificationStatus}</span>
                )}
                <button onClick={() => openForm(college)} title="Edit" aria-label={`Edit ${college.name}`} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#7c3aed', padding: '0.3rem' }}>
                  <Edit2 size={16} />
                </button>
                <button onClick={() => openDelete(college)} title="Delete" aria-label={`Delete ${college.name}`} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#e11d48', padding: '0.3rem' }}>
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <span style={{ fontSize: '0.8rem', color: '#7c6f93' }}>
            Page {page} of {pagination.totalPages} ({pagination.totalItems} colleges)
          </span>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn-secondary" disabled={page <= 1 || isLoading} onClick={() => setPage(page - 1)} style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}>
              <ChevronLeft size={14} /> Prev
            </button>
            <button className="btn-secondary" disabled={page >= pagination.totalPages || isLoading} onClick={() => setPage(page + 1)} style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}>
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Add / edit form */}
      {isFormOpen && (
        <div style={overlayStyle}>
          <div className="glass-panel" style={{ ...modalStyle, maxWidth: '760px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1e1035' }}>
                {editingCollege ? 'Edit College' : 'Add New College'}
              </h3>
              <button onClick={closeForm} aria-label="Close" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#7c6f93' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <h4 style={sectionStyle}>Basics</h4>
              <Field label="College name *">{input('name', { required: true })}</Field>
              <div style={gridStyle}>
                <Field label="Type *">
                  <select name="type" value={form.type} onChange={handleChange} className="form-input" required>
                    {typeOptions.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </Field>
                <Field label="Affiliation">{input('affiliation')}</Field>
                <Field label="Established year">{input('establishedYear', { type: 'number', min: 1500, max: new Date().getFullYear() })}</Field>
                <Field label="NAAC grade">{input('naacGrade', { placeholder: 'e.g. A++' })}</Field>
                <Field label="Ranking">{input('ranking', { placeholder: 'e.g. #23 NIRF Engineering' })}</Field>
                <Field label="Verification status">
                  <select name="verificationStatus" value={form.verificationStatus} onChange={handleChange} className="form-input">
                    {VERIFICATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </Field>
              </div>

              <h4 style={sectionStyle}>Location</h4>
              <Field label="Address *">{input('address', { required: true })}</Field>
              <div style={gridStyle}>
                <Field label="City">{input('city')}</Field>
                <Field label="District">{input('district', { list: 'college-districts' })}</Field>
                <Field label="State">{input('state')}</Field>
                <Field label="Latitude (needed for distance search)">{input('latitude', { type: 'number', step: 'any', min: -90, max: 90 })}</Field>
                <Field label="Longitude">{input('longitude', { type: 'number', step: 'any', min: -180, max: 180 })}</Field>
              </div>
              <datalist id="college-districts">
                {KERALA_DISTRICTS.map((d) => <option key={d} value={d} />)}
              </datalist>

              <h4 style={sectionStyle}>Academics</h4>
              <Field label="Description">{textarea('description')}</Field>
              <div style={gridStyle}>
                <Field label="Courses offered (one per line)">{textarea('coursesOffered', { rows: 5 })}</Field>
                <Field label="Facilities (one per line)">{textarea('facilities', { rows: 5 })}</Field>
              </div>
              <Field label="Fee range">{input('feeRange', { placeholder: 'e.g. ₹8,500 - ₹35,000 / year' })}</Field>
              <Field label="Eligibility">{textarea('eligibility', { rows: 2 })}</Field>
              <Field label="Admission process">{textarea('admissionProcess', { rows: 2 })}</Field>

              <h4 style={sectionStyle}>Contact</h4>
              <div style={gridStyle}>
                <Field label="Website">{input('website', { type: 'url', placeholder: 'https://' })}</Field>
                <Field label="Contact email">{input('contactEmail', { type: 'email' })}</Field>
                <Field label="Contact phone">{input('contactPhone', { type: 'tel' })}</Field>
              </div>

              {/* Next to the Save button so it is visible in the scrolled form */}
              {error && <Banner type="error">{error}</Banner>}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button type="button" onClick={closeForm} className="btn-secondary" disabled={isSubmitting}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={isSubmitting}>
                  {isSubmitting ? 'Saving...' : 'Save College'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {deletingCollege && (
        <div style={overlayStyle}>
          <div className="glass-panel" style={{ ...modalStyle, maxWidth: '420px' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1e1035', marginBottom: '1rem' }}>Delete College</h3>
            <p style={{ fontSize: '0.9rem', color: '#5b5273', marginBottom: '1.5rem', lineHeight: 1.5 }}>
              Are you sure you want to delete <strong>"{deletingCollege.name}"</strong>? This action cannot be undone.
            </p>
            {error && <Banner type="error">{error}</Banner>}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button onClick={closeDelete} className="btn-secondary" disabled={isSubmitting}>Cancel</button>
              <button
                onClick={handleDelete} disabled={isSubmitting}
                style={{ padding: '0.6rem 1.25rem', fontSize: '0.85rem', backgroundColor: '#e11d48', color: '#ffffff', border: 'none', borderRadius: '8px', fontWeight: 600, cursor: 'pointer' }}
              >
                {isSubmitting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CollegesTab;
