import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Bell, X, ExternalLink } from 'lucide-react';
import studentApi from '../../services/studentApi.js';

const REFRESH_MS = 60000;

const formatDate = (value) =>
  new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  }).format(new Date(value));

const messageStyle = { padding: '2.5rem 1rem', textAlign: 'center', color: '#64748b', fontSize: '0.85rem' };

const NotificationBell = () => {
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const containerRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const res = await studentApi.getNotifications();
      setItems(res.data.notifications);
      setUnreadCount(res.data.unreadCount);
      setError(null);
      return res.data.notifications;
    } catch (err) {
      setError(err.message || 'Could not load notifications.');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Refresh on a timer, when the tab regains focus, and when a push arrives
  useEffect(() => {
    load();
    const timer = setInterval(load, REFRESH_MS);
    window.addEventListener('focus', load);
    window.addEventListener('disha:notification', load);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', load);
      window.removeEventListener('disha:notification', load);
    };
  }, [load]);

  // Close on outside click or Escape
  useEffect(() => {
    if (!isOpen) return undefined;
    const onPointer = (e) => {
      if (!containerRef.current?.contains(e.target)) setIsOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen]);

  const toggle = async () => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    setIsOpen(true);
    const latest = await load();
    if (latest?.length) {
      // The list keeps highlighting what was new; only the badge clears now
      setUnreadCount(0);
      studentApi.markNotificationsSeen(latest[0].createdAt).catch((err) =>
        console.warn('Could not mark notifications as read:', err.message)
      );
    }
  };

  return (
    <div ref={containerRef}>
      <button
        type="button"
        onClick={toggle}
        title="Notifications"
        aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        aria-expanded={isOpen}
        style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.5rem', cursor: 'pointer', color: isOpen || unreadCount ? '#1d4ed8' : '#64748b', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      >
        <Bell size={16} />
        {unreadCount > 0 && (
          <span style={{ position: 'absolute', top: '-7px', right: '-7px', minWidth: '17px', height: '17px', padding: '0 4px', borderRadius: '9px', backgroundColor: '#e11d48', color: '#ffffff', fontSize: '0.65rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1.5px solid #ffffff' }}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Notifications"
          style={{ position: 'fixed', top: '72px', right: '16px', width: 'min(380px, calc(100vw - 32px))', maxHeight: 'min(520px, calc(100vh - 90px))', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', boxShadow: '0 12px 32px -6px rgba(15, 23, 42, 0.18)', zIndex: 150 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.85rem 1rem', borderBottom: '1px solid #f1f5f9' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a' }}>Notifications</h3>
            <button type="button" onClick={() => setIsOpen(false)} aria-label="Close notifications" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', display: 'flex' }}>
              <X size={16} />
            </button>
          </div>

          <div style={{ overflowY: 'auto' }}>
            {error && (
              <div role="alert" style={{ ...messageStyle, padding: '1rem', color: '#be123c' }}>{error}</div>
            )}
            {isLoading ? (
              <div style={messageStyle}>Loading...</div>
            ) : items.length === 0 ? (
              !error && <div style={messageStyle}>You have no notifications yet.</div>
            ) : (
              <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {items.map((item) => (
                  <li key={item._id} style={{ padding: '0.8rem 1rem', borderBottom: '1px solid #f1f5f9', backgroundColor: item.isUnread ? '#eff6ff' : '#ffffff' }}>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
                      <span style={{ width: '7px', height: '7px', marginTop: '6px', borderRadius: '50%', flexShrink: 0, backgroundColor: item.isUnread ? '#1d4ed8' : 'transparent' }} />
                      <div style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                        <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#0f172a' }}>{item.title}</div>
                        <p style={{ fontSize: '0.82rem', color: '#475569', margin: '0.2rem 0 0.35rem', whiteSpace: 'pre-line' }}>{item.message}</p>
                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem', fontSize: '0.72rem', color: '#64748b' }}>
                          <span>{formatDate(item.createdAt)}</span>
                          <span>• {item.category}</span>
                          {item.isPersonal && (
                            <span className="disha-badge disha-badge-teal" style={{ fontSize: '0.66rem', padding: '0.05rem 0.4rem' }}>Just for you</span>
                          )}
                          {/^https:\/\//i.test(item.actionUrl) && (
                            <a href={item.actionUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', color: '#1d4ed8', fontWeight: 600 }}>
                              Open link <ExternalLink size={11} />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
