import React, { createContext, useState, useCallback } from 'react';

export const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([]);

  const showToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setNotifications((prev) => [...prev.slice(-2), { message, type, id }]);

    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, 4000);
  }, []);

  const clearToast = useCallback((id) => {
    if (id) {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } else {
      setNotifications([]);
    }
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        notification: notifications[notifications.length - 1] || null,
        notifications,
        showToast,
        clearToast
      }}
    >
      {children}
      {notifications.length > 0 && (
        <div className="toast-container" aria-live="polite">
          {notifications.map((item) => (
            <div key={item.id} className={`toast-notification toast-${item.type}`} role="alert">
              <span className="toast-icon">
                {item.type === 'success' && '✓'}
                {item.type === 'error' && '✕'}
                {item.type === 'warning' && '⚠'}
                {item.type === 'info' && 'ℹ'}
              </span>
              <span className="toast-message">{item.message}</span>
              <button
                className="toast-close"
                onClick={() => clearToast(item.id)}
                aria-label="Close notification"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </NotificationContext.Provider>
  );
}
