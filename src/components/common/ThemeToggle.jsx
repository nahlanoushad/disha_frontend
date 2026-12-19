import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export const ThemeToggle = ({
  className = '',
  style = {},
  iconSize = 18,
  compact = false,
  showLabel = false
}) => {
  const { theme, isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`disha-theme-toggle ${className}`}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.45rem',
        padding: compact ? '0.4rem' : '0.5rem 0.65rem',
        borderRadius: '10px',
        border: '1px solid var(--border-medium)',
        backgroundColor: 'var(--bg-card)',
        color: isDark ? '#facc15' : '#475569',
        cursor: 'pointer',
        fontSize: '0.82rem',
        fontWeight: 600,
        transition: 'all 0.2s ease',
        ...style
      }}
    >
      {isDark ? (
        <Sun size={iconSize} color="#facc15" strokeWidth={2.2} />
      ) : (
        <Moon size={iconSize} color="#475569" strokeWidth={2.2} />
      )}
      {showLabel && (
        <span style={{ color: 'var(--text-main)', fontSize: '0.82rem' }}>
          {isDark ? 'Light Mode' : 'Dark Mode'}
        </span>
      )}
    </button>
  );
};

export default ThemeToggle;
