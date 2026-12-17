import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { LogOut, User as UserIcon, Menu, Bell, Recycle, CheckCheck } from 'lucide-react';
import Button from './Button';
import Badge from './Badge';
import ThemeSwitcher from './ThemeSwitcher';
import { formatDateTime, getDashboardPath } from '../utils/formatters';

const ROLE_LABELS = {
  user: 'Client',
  company: 'Company',
  admin: 'Admin'
};

const Navbar = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const socketCtx = useSocket();
  const navigate = useNavigate();
  const [notifOpen, setNotifOpen] = useState(false);

  const notifications = socketCtx?.notifications || [];
  const unreadCount = socketCtx?.unreadCount || 0;

  const handleLogout = () => {
    const wasAdmin = user?.role === 'admin';
    logout();
    navigate(wasAdmin ? '/admin/login' : '/login');
  };

  return (
    <nav className="theme-navbar border-b sticky top-0 z-40 px-4 sm:px-6 py-3.5 flex items-center justify-between transition-colors duration-200">
      <div className="flex items-center space-x-3">
        {user && (
          <button
            onClick={onToggleSidebar}
            className="md:hidden text-content-muted hover:text-content p-1.5 rounded-lg hover:bg-surface-hover transition-colors"
            aria-label="Toggle navigation menu"
          >
            <Menu size={20} />
          </button>
        )}
        <Link to={user ? getDashboardPath(user.role) : '/login'} className="flex items-center space-x-2.5">
          <div className="h-9 w-9 rounded-lg theme-brand-badge flex items-center justify-center text-white shadow-lg">
            <Recycle size={20} />
          </div>
          <div>
            <span className="text-xl font-extrabold theme-brand-text tracking-tight block leading-none">
              Scrap X
            </span>
            <span className="hidden sm:block text-[10px] text-content-muted uppercase tracking-widest mt-0.5">
              Vehicle Scrapping Marketplace
            </span>
          </div>
        </Link>
      </div>

      <div className="flex items-center space-x-2.5 sm:space-x-3.5">
        {/* Global Theme Settings Dropdown */}
        <ThemeSwitcher variant="dropdown" />

        {user ? (
          <>
            {/* Notification Bell Dropdown */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative p-2 rounded-lg text-content-secondary hover:text-accent-text hover:bg-surface-hover transition-colors"
                aria-label="Notifications"
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 h-4 min-w-[16px] px-1 rounded-full bg-[var(--btn-primary-bg)] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 theme-dropdown rounded-xl overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-edge flex items-center justify-between bg-[var(--bg-card-header)]">
                    <span className="text-sm font-bold text-content">Notifications</span>
                    <div className="flex items-center gap-3">
                      {unreadCount > 0 && (
                        <button
                          onClick={() => socketCtx?.markAllRead()}
                          className="text-xs text-accent-text hover:underline flex items-center gap-1"
                        >
                          <CheckCheck size={14} /> Mark all read
                        </button>
                      )}
                      <Link
                        to="/notifications"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs text-content-muted hover:text-content"
                      >
                        View all
                      </Link>
                    </div>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-color)]">
                    {notifications.length === 0 ? (
                      <p className="p-6 text-center text-xs text-content-muted">No notifications yet.</p>
                    ) : (
                      notifications.slice(0, 6).map((n) => (
                        <button
                          key={n._id}
                          onClick={() => {
                            if (!n.isRead) socketCtx?.markRead(n._id);
                            setNotifOpen(false);
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-surface-hover transition-colors ${
                            !n.isRead ? 'bg-[var(--accent-soft-bg)]' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-content truncate">{n.title}</p>
                            {!n.isRead && (
                              <span className="h-2 w-2 rounded-full bg-[var(--accent-primary)] shrink-0" />
                            )}
                          </div>
                          <p className="text-xs text-content-muted mt-0.5 line-clamp-2">{n.message}</p>
                          <p className="text-[10px] text-content-muted mt-1">{formatDateTime(n.createdAt)}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <Link
              to="/profile"
              className="flex items-center space-x-2 text-sm text-content-secondary hover:text-accent-text transition-colors"
            >
              <div className="h-8 w-8 rounded-full theme-accent-box flex items-center justify-center">
                <UserIcon size={16} />
              </div>
              <div className="hidden sm:flex items-center gap-2">
                <span className="font-semibold">{user.name}</span>
                <Badge variant={user.role === 'admin' ? 'danger' : user.role === 'company' ? 'warning' : 'primary'}>
                  {ROLE_LABELS[user.role] || user.role}
                </Badge>
              </div>
            </Link>

            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="flex items-center space-x-1.5"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </>
        ) : (
          <div className="space-x-3">
            <Link to="/login" className="text-sm font-medium text-content-secondary hover:text-accent-text transition-colors">
              Login
            </Link>
            <Link to="/register">
              <Button size="sm">Register</Button>
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
