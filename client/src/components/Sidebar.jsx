import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  User,
  Car,
  ClipboardList,
  Activity,
  Award,
  Wallet,
  Building2,
  Users,
  SlidersHorizontal,
  Store,
  Tag,
  Wrench,
  Bell,
  ShieldCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Badge from './Badge';

const ROLE_LINKS = {
  user: [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'My Vehicles', path: '/vehicles', icon: Car },
    { name: 'Scrap Requests', path: '/scrap-requests', icon: ClipboardList },
    { name: 'Job Tracking', path: '/tracking', icon: Activity },
    { name: 'Certificates (CoD)', path: '/certificates', icon: Award },
    { name: 'Claims & Payouts', path: '/claims', icon: Wallet },
    { name: 'Notifications', path: '/notifications', icon: Bell },
    { name: 'Profile & Theme', path: '/profile', icon: User }
  ],
  company: [
    { name: 'Dashboard', path: '/company/dashboard', icon: LayoutDashboard },
    { name: 'Marketplace', path: '/company/marketplace', icon: Store },
    { name: 'My Offers', path: '/company/offers', icon: Tag },
    { name: 'Scrapping Jobs', path: '/company/jobs', icon: Wrench },
    { name: 'Certificates (CoD)', path: '/company/certificates', icon: Award },
    { name: 'Notifications', path: '/notifications', icon: Bell },
    { name: 'Company & Theme', path: '/profile', icon: Building2 }
  ],
  admin: [
    { name: 'Admin Overview', path: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Companies', path: '/admin/companies', icon: Building2 },
    { name: 'Users', path: '/admin/users', icon: Users },
    { name: 'Requests & Jobs', path: '/admin/requests', icon: ClipboardList },
    { name: 'Claims & Payouts', path: '/admin/claims', icon: Wallet },
    { name: 'Valuation Rules', path: '/admin/valuation-rules', icon: SlidersHorizontal },
    { name: 'Notifications', path: '/notifications', icon: Bell },
    { name: 'Profile & Theme', path: '/profile', icon: User }
  ]
};

const Sidebar = ({ isOpen }) => {
  const { user } = useAuth();
  const links = ROLE_LINKS[user?.role] || [];

  return (
    <aside
      className={`fixed md:sticky top-[65px] left-0 h-[calc(100vh-65px)] w-64 theme-navbar border-r transition-transform duration-300 z-30 md:translate-x-0 ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="p-5 flex flex-col h-full justify-between overflow-y-auto">
        <div className="space-y-6">
          <div>
            <span className="text-xs font-bold text-content-muted uppercase tracking-widest px-3 block mb-3">
              Navigation
            </span>
            <nav className="space-y-1">
              {links.map((link) => {
                const Icon = link.icon;
                return (
                  <NavLink
                    key={link.path}
                    to={link.path}
                    className={({ isActive }) =>
                      `flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                        isActive
                          ? 'theme-accent-box'
                          : 'text-content-muted hover:bg-surface-hover hover:text-content'
                      }`
                    }
                  >
                    <Icon size={18} />
                    <span>{link.name}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>

        {user && (
          <div className="border-t border-edge pt-4 space-y-2 px-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-content-muted flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-emerald-500" />
                Signed In
              </span>
              {user.role === 'company' && user.companyProfile && (
                <Badge
                  variant={
                    user.companyProfile.approvalStatus === 'approved'
                      ? 'success'
                      : user.companyProfile.approvalStatus === 'rejected'
                      ? 'danger'
                      : 'warning'
                  }
                >
                  {user.companyProfile.approvalStatus}
                </Badge>
              )}
            </div>
            <p className="text-xs text-content-muted truncate">{user.email}</p>
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
