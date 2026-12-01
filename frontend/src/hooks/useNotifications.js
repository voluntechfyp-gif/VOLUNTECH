import { createContext, useContext } from 'react';

export const NotificationsContext = createContext(null);

/**
 * Hook to consume NotificationsContext cleanly across Topbar and Notification Center views.
 */
export const useNotifications = () => {
  const ctx = useContext(NotificationsContext);
  if (!ctx) {
    throw new Error('useNotifications must be used within a NotificationsProvider');
  }
  return ctx;
};
