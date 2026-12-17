import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Loader from '../components/Loader';
import { Store, Tag, Wrench, Award, AlertTriangle, CheckCircle2, ArrowRight } from 'lucide-react';
import { getMyCompanyProfile } from '../services/companyService';
import { getScrapRequests } from '../services/scrapRequestService';
import { getMyCompanyOffers } from '../services/offerService';
import { getScrapJobs } from '../services/scrapJobService';
import { getCertificates } from '../services/certificateService';
import { formatCurrency, humanizeLabel, STATUS_BADGE_MAP } from '../utils/formatters';

const CompanyDashboard = () => {
  const { user, refreshUser } = useAuth();
  const socketCtx = useSocket();
  const [profile, setProfile] = useState(user?.companyProfile || null);
  const [stats, setStats] = useState({ marketplace: 0, offers: 0, jobs: 0, certificates: 0 });
  const [recentJobs, setRecentJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const profileRes = await getMyCompanyProfile();
      const comp = profileRes.data.data;
      setProfile(comp);

      const [offerRes, jobRes, certRes] = await Promise.all([
        getMyCompanyOffers({ limit: 5 }),
        getScrapJobs({ limit: 5 }),
        getCertificates({ limit: 5 })
      ]);

      let openMarketplaceCount = 0;
      if (comp.approvalStatus === 'approved') {
        const mktRes = await getScrapRequests({ limit: 1 });
        openMarketplaceCount = mktRes.data.data.total || 0;
      }

      setStats({
        marketplace: openMarketplaceCount,
        offers: offerRes.data.data.total || 0,
        jobs: jobRes.data.data.total || 0,
        certificates: certRes.data.data.total || 0
      });
      setRecentJobs(jobRes.data.data.items || []);
    } catch (error) {
      // Handled gracefully
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
    if (socketCtx?.lastEvent?.type === 'company:approvalUpdated') {
      refreshUser();
    }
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

  const approvalStatus = profile?.approvalStatus || 'pending';

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-content tracking-tight">
              {profile?.companyName || 'Company Workspace'}
            </h1>
            <p className="text-sm text-content-muted mt-1">
              RVSF License: {profile?.licenseNumber || '—'} • {profile?.city || '—'}
            </p>
          </div>
          {approvalStatus === 'approved' && (
            <Link to="/company/marketplace">
              <Button size="sm">Browse Marketplace</Button>
            </Link>
          )}
        </div>

        {/* Approval Banner */}
        {approvalStatus !== 'approved' ? (
          <div
            className={`rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              approvalStatus === 'rejected' ? 'theme-alert-danger' : 'theme-alert-warning'
            }`}
          >
            <div className="flex items-start gap-3">
              <AlertTriangle size={20} className="shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-bold">
                  {approvalStatus === 'rejected'
                    ? 'Company Application Rejected'
                    : 'Verification Pending Administrator Approval'}
                </h3>
                <p className="text-xs opacity-90 mt-1">
                  {approvalStatus === 'rejected'
                    ? `Reason: ${profile?.rejectionReason || 'Please review your license details and re-submit in Company Profile.'}`
                    : 'Your account must be approved by an administrator before you can view open scrap listings or submit offers.'}
                </p>
              </div>
            </div>
            <Link to="/profile" className="shrink-0">
              <Button size="sm" variant="outline">
                Update Profile & Docs
              </Button>
            </Link>
          </div>
        ) : (
          <div className="rounded-xl theme-alert-success p-3.5 flex items-center gap-2.5 text-xs">
            <CheckCircle2 size={18} className="shrink-0" />
            <span>Verified Scrap X Partner — Marketplace bidding and Certificate of Deposit issuance enabled.</span>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <Link to="/company/marketplace">
            <Card className="hover:border-[var(--accent-primary)] h-full">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase text-content-muted">Open Marketplace</p>
                  <p className="text-3xl font-extrabold text-content mt-2">{stats.marketplace}</p>
                </div>
                <div className="p-3 rounded-xl bg-surface-muted border border-edge text-accent-text">
                  <Store size={22} />
                </div>
              </div>
            </Card>
          </Link>

          <Link to="/company/offers">
            <Card className="hover:border-[var(--accent-primary)] h-full">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase text-content-muted">My Submitted Offers</p>
                  <p className="text-3xl font-extrabold text-content mt-2">{stats.offers}</p>
                </div>
                <div className="p-3 rounded-xl bg-surface-muted border border-edge [color:var(--info-text)]">
                  <Tag size={22} />
                </div>
              </div>
            </Card>
          </Link>

          <Link to="/company/jobs">
            <Card className="hover:border-[var(--accent-primary)] h-full">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase text-content-muted">Assigned Scrap Jobs</p>
                  <p className="text-3xl font-extrabold text-content mt-2">{stats.jobs}</p>
                </div>
                <div className="p-3 rounded-xl bg-surface-muted border border-edge [color:var(--warning-text)]">
                  <Wrench size={22} />
                </div>
              </div>
            </Card>
          </Link>

          <Link to="/company/certificates">
            <Card className="hover:border-[var(--accent-primary)] h-full">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase text-content-muted">Issued Certificates</p>
                  <p className="text-3xl font-extrabold text-content mt-2">{stats.certificates}</p>
                </div>
                <div className="p-3 rounded-xl bg-surface-muted border border-edge [color:var(--success-text)]">
                  <Award size={22} />
                </div>
              </div>
            </Card>
          </Link>
        </div>

        <Card
          title="Recent Assigned Scrapping Jobs"
          subtitle="Manage document verification, pickup, inspection, depollution, dismantling, and CoD."
          footer={
            <Link to="/company/jobs" className="text-xs font-semibold text-accent-text hover:underline inline-flex items-center gap-1">
              Manage all jobs <ArrowRight size={13} />
            </Link>
          }
        >
          {recentJobs.length === 0 ? (
            <p className="text-sm text-content-muted">No assigned jobs yet. Submit competitive offers in the marketplace.</p>
          ) : (
            <div className="divide-y divide-[var(--border-color)]">
              {recentJobs.map((job) => (
                <div key={job._id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-content">
                      {job.vehicle?.make} {job.vehicle?.model} ({job.vehicle?.registrationNumber})
                    </p>
                    <p className="text-xs text-content-muted">
                      Owner: {job.owner?.name} • Payout: {formatCurrency(job.offer?.offeredAmount)}
                    </p>
                  </div>
                  <Badge variant={STATUS_BADGE_MAP[job.currentStage === 'certificate_generated' ? 'completed' : 'in_progress']}>
                    {humanizeLabel(job.currentStage)}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default CompanyDashboard;
