import React, { useState, useEffect } from 'react';
import { api } from '../services/api.js';

/**
 * Search active students by email (name and phone also match) and pick one.
 * value is the chosen student ({ _id, name, email }) or null.
 */
const StudentPicker = ({ value, onChange }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) return undefined;

    let isCurrent = true;
    const timer = setTimeout(async () => {
      try {
        // The API treats search text as a pattern, so escape special characters
        const search = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const res = await api.getStudents({ search, status: 'active', limit: 8 });
        if (isCurrent) {
          setResults(res.data.students);
          setError(null);
        }
      } catch (err) {
        if (isCurrent) setError(err.message || 'Search failed.');
      }
    }, 350);

    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [query]);

  if (value) {
    return (
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', padding: '0.6rem 0.9rem', border: '1px solid #ddd6fe', backgroundColor: '#f5f3ff', borderRadius: '8px', fontSize: '0.85rem' }}>
        <span style={{ overflowWrap: 'anywhere' }}>
          <strong>{value.name}</strong> · {value.email}
        </span>
        <button type="button" onClick={() => onChange(null)} className="btn-secondary" style={{ padding: '0.3rem 0.7rem', fontSize: '0.78rem' }}>
          Change
        </button>
      </div>
    );
  }

  const showResults = query.trim().length >= 2 && results;

  return (
    <div>
      <input
        type="text"
        className="form-input"
        aria-label="Search user by email"
        placeholder="Type the user's email..."
        autoFocus
        autoComplete="off"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        // Enter must not submit the whole notification form
        onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
        style={{ padding: '0.7rem 0.9rem', fontSize: '0.85rem' }}
      />
      {error && <p style={{ fontSize: '0.75rem', color: '#e11d48', marginTop: '0.35rem' }}>{error}</p>}
      {showResults && (
        <div style={{ border: '1px solid #ede9fe', borderRadius: '8px', marginTop: '0.35rem', maxHeight: '180px', overflowY: 'auto' }}>
          {results.length === 0 ? (
            <p style={{ padding: '0.6rem 0.9rem', fontSize: '0.8rem', color: '#7c6f93' }}>No active user found with that email.</p>
          ) : (
            results.map((student) => (
              <button
                key={student._id}
                type="button"
                onClick={() => {
                  onChange(student);
                  setQuery('');
                  setResults(null);
                }}
                style={{ display: 'block', width: '100%', textAlign: 'left', padding: '0.55rem 0.9rem', background: 'none', border: 'none', borderBottom: '1px solid #f5f3ff', cursor: 'pointer', fontSize: '0.82rem', color: '#1e1035' }}
              >
                <strong>{student.email}</strong> · {student.name}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default StudentPicker;
