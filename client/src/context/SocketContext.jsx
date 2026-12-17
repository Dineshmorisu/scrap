import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { getNotifications, markAllNotificationsRead, markNotificationRead } from '../services/notificationService';
import { Bell, X } from 'lucide-react';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user, refreshUser } = useAuth();
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [lastEvent, setLastEvent] = useState(null);
  const [toast, setToast] = useState(null);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await getNotifications({ page: 1, limit: 15 });
      setNotifications(res.data.data.items || []);
      setUnreadCount(res.data.data.unreadCount || 0);
    } catch (error) {
      // Fail gracefully if notifications API momentarily unreachable
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      return;
    }

    fetchNotifications();

    const token = localStorage.getItem('token');
    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const newSocket = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling']
    });

    newSocket.on('notification:new', (notif) => {
      setNotifications((prev) => [notif, ...prev].slice(0, 20));
      setUnreadCount((prev) => prev + 1);
      setToast(notif);
      setLastEvent({ type: 'notification:new', payload: notif, ts: Date.now() });
    });

    const handleRealtimeDomainEvent = (type) => (payload) => {
      setLastEvent({ type, payload, ts: Date.now() });
      if (type === 'company:approvalUpdated') {
        refreshUser();
      }
    };

    newSocket.on('job:stageUpdated', handleRealtimeDomainEvent('job:stageUpdated'));
    newSocket.on('offer:received', handleRealtimeDomainEvent('offer:received'));
    newSocket.on('offer:accepted', handleRealtimeDomainEvent('offer:accepted'));
    newSocket.on('certificate:issued', handleRealtimeDomainEvent('certificate:issued'));
    newSocket.on('claim:paid', handleRealtimeDomainEvent('claim:paid'));
    newSocket.on('company:approvalUpdated', handleRealtimeDomainEvent('company:approvalUpdated'));

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [user?._id]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const markRead = async (id) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {}
  };

  const markAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (error) {}
  };

  return (
    <SocketContext.Provider
      value={{
        socket,
        notifications,
        unreadCount,
        lastEvent,
        fetchNotifications,
        markRead,
        markAllRead
      }}
    >
      {children}

      {/* Live Socket.IO Toast Banner */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm w-full glass border border-[var(--accent-soft-border)] rounded-xl p-4 shadow-2xl flex items-start gap-3">
          <div className="p-2 rounded-lg theme-accent-box shrink-0">
            <Bell size={18} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-content truncate">{toast.title}</p>
            <p className="text-xs text-content-secondary mt-0.5 line-clamp-2">{toast.message}</p>
          </div>
          <button
            onClick={() => setToast(null)}
            className="text-content-muted hover:text-content p-1 rounded"
            aria-label="Dismiss notification"
          >
            <X size={15} />
          </button>
        </div>
      )}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  return useContext(SocketContext);
};
