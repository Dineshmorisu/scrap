import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Loader from '../components/Loader';
import { Users, Building2, ClipboardList, Award, Wallet, SlidersHorizontal, AlertCircle } from 'lucide-react';
import { getAdminStats } from '../services/adminService';
import { useSocket } from '../context/SocketContext';
import { formatCurrency } from '../utils/formatters';

const AdminDashboard = () => {
  const socketCtx = useSocket();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getAdminStats();
      setStats(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, [socketCtx?.lastEvent?.ts]);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="py-20">
          <Loader />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold text-content tracking-tight">Scrap X Admin Overview</h1>
          <p className="text-sm text-content-muted mt-1">
            Monitor marketplace health, approve scrapping companies, govern valuation rules, and disburse claims.
          </p>
        </div>

        {error && (
          <div className="theme-alert-danger text-sm px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {stats && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase text-content-muted">Clients & Companies</p>
                    <p className="text-3xl font-extrabold text-content mt-2">
                      {stats.users.totalClients + stats.users.totalCompanies}
                    </p>
                    <p className="text-xs text-content-muted mt-1">
                      {stats.users.totalClients} Clients • {stats.users.totalCompanies} Companies
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-surface-muted border border-edge text-accent-text">
                    <Users size={22} />
                  </div>
                </div>
              </Card>

              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase text-content-muted">Pending Approvals</p>
                    <p className="text-3xl font-extrabold [color:var(--warning-text)] mt-2">{stats.companies.pending}</p>
                    <p className="text-xs text-content-muted mt-1">{stats.companies.approved} Approved RVSFs</p>
                  </div>
                  <div className="p-3 rounded-xl bg-surface-muted border border-edge [color:var(--warning-text)]">
                    <Building2 size={22} />
                  </div>
                </div>
              </Card>

              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase text-content-muted">Marketplace Activity</p>
                    <p className="text-3xl font-extrabold [color:var(--info-text)] mt-2">
                      {stats.marketplace.openRequests + stats.marketplace.activeJobs}
                    </p>
                    <p className="text-xs text-content-muted mt-1">
                      {stats.marketplace.openRequests} Open • {stats.marketplace.activeJobs} In Progress
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-surface-muted border border-edge [color:var(--info-text)]">
                    <ClipboardList size={22} />
                  </div>
                </div>
              </Card>

              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase text-content-muted">Disbursed Claims</p>
                    <p className="text-2xl font-extrabold [color:var(--success-text)] mt-2">
                      {formatCurrency(stats.claims.totalPaidAmount)}
                    </p>
                    <p className="text-xs text-content-muted mt-1">
                      {stats.claims.paidCount} Paid • {stats.claims.pendingAction} Pending Action
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-surface-muted border border-edge [color:var(--success-text)]">
                    <Wallet size={22} />
                  </div>
                </div>
              </Card>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card
                title="Company Verification Queue"
                subtitle={`${stats.companies.pending} scrapping company applications waiting for approval.`}
                footer={
                  <Link to="/admin/companies">
                    <Button size="sm" className="w-full">Review Companies</Button>
                  </Link>
                }
              >
                <div className="flex items-center gap-3 text-xs text-content-secondary">
                  <AlertCircle size={18} className="[color:var(--warning-text)] shrink-0" />
                  <span>Inspect CIN registration numbers, RVSF licenses, and compliance documents.</span>
                </div>
              </Card>

              <Card
                title="Claims & Payout Processing"
                subtitle={`${stats.claims.pendingAction} claims awaiting review or mock payout processing.`}
                footer={
                  <Link to="/admin/claims">
                    <Button size="sm" variant="success" className="w-full">Manage Claims</Button>
                  </Link>
                }
              >
                <div className="flex items-center gap-3 text-xs text-content-secondary">
                  <Award size={18} className="[color:var(--success-text)] shrink-0" />
                  <span>Verify issued Certificates of Deposit and disburse scrap & road-tax rebates.</span>
                </div>
              </Card>

              <Card
                title="Shared Valuation Rules"
                subtitle="Configure base scrap rates per kg, condition multipliers, and rebate percentages."
                footer={
                  <Link to="/admin/valuation-rules">
                    <Button size="sm" variant="outline" className="w-full">Configure Formula</Button>
                  </Link>
                }
              >
                <div className="flex items-center gap-3 text-xs text-content-secondary">
                  <SlidersHorizontal size={18} className="text-accent-text shrink-0" />
                  <span>Changes automatically govern new scrap request baseline valuations.</span>
                </div>
              </Card>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
