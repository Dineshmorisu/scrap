import React, { useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import { Bell, CheckCheck } from 'lucide-react';
import { getNotifications, markAllNotificationsRead, markNotificationRead } from '../services/notificationService';
import { useSocket } from '../context/SocketContext';
import { formatDateTime, humanizeLabel } from '../utils/formatters';

const Notifications = () => {
  const socketCtx = useSocket();
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await getNotifications({ page: targetPage, limit: 12 });
      setItems(res.data.data.items || []);
      setTotalPages(res.data.data.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(page);
  }, [page, socketCtx?.lastEvent?.ts]);

  const handleMarkOne = async (id) => {
    await markNotificationRead(id);
    socketCtx?.markRead(id);
    setItems((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
  };

  const handleMarkAll = async () => {
    await markAllNotificationsRead();
    socketCtx?.markAllRead();
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-content tracking-tight">Notifications</h1>
            <p className="text-sm text-content-muted mt-1">Live Socket.IO alerts and activity history.</p>
          </div>
          {items.some((n) => !n.isRead) && (
            <Button size="sm" variant="outline" onClick={handleMarkAll} className="gap-1.5">
              <CheckCheck size={15} />
              Mark All Read
            </Button>
          )}
        </div>

        {error && (
          <div className="theme-alert-danger text-sm px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-16">
            <Loader />
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title="No notifications"
            description="Updates on offers, scrapping stages, certificates, and claims will appear here."
            icon={Bell}
          />
        ) : (
          <Card>
            <div className="divide-y divide-[var(--border-color)]">
              {items.map((n) => (
                <div
                  key={n._id}
                  className={`py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    !n.isRead ? 'bg-[var(--accent-soft-bg)] -mx-6 px-6' : ''
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-bold text-content">{n.title}</h3>
                      <Badge variant={n.isRead ? 'secondary' : 'primary'}>{humanizeLabel(n.type)}</Badge>
                    </div>
                    <p className="text-sm text-content-secondary">{n.message}</p>
                    <p className="text-xs text-content-muted">{formatDateTime(n.createdAt)}</p>
                  </div>
                  {!n.isRead && (
                    <Button size="sm" variant="outline" onClick={() => handleMarkOne(n._id)} className="shrink-0">
                      Mark Read
                    </Button>
                  )}
                </div>
              ))}
            </div>
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} className="mt-4" />
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Notifications;
