import React, { useEffect, useState } from 'react';

function Notification({ message, type }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (!message) return;
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 4000);
    return () => clearTimeout(timer);
  }, [message]);

  if (!message || !visible) return null;

  const bgColor = type === 'success' ? '#38a169' : '#e53e3e';

  return (
    <div
      role="alert"
      aria-live="polite"
      style={{
        position: 'fixed',
        top: '1.5rem',
        right: '1.5rem',
        backgroundColor: bgColor,
        color: '#fff',
        padding: '0.875rem 1.25rem',
        borderRadius: '0.5rem',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        zIndex: 1000,
        minWidth: '280px',
        maxWidth: '420px',
        fontSize: '0.95rem',
        fontWeight: 500,
      }}
    >
      {message}
    </div>
  );
}

export default Notification;
