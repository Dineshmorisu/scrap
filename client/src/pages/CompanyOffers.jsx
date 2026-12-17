import React, { useState, useEffect } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Select from '../components/Select';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { Tag } from 'lucide-react';
import { getMyCompanyOffers, withdrawOffer } from '../services/offerService';
import { useSocket } from '../context/SocketContext';
import { formatCurrency, formatDate, humanizeLabel, STATUS_BADGE_MAP } from '../utils/formatters';

const CompanyOffers = () => {
  const socketCtx = useSocket();
  const [offers, setOffers] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [withdrawTarget, setWithdrawTarget] = useState(null);

  const loadOffers = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await getMyCompanyOffers({
        page: targetPage,
        limit: 10,
        status: statusFilter || undefined
      });
      setOffers(res.data.data.items || []);
      setTotalPages(res.data.data.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load offers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOffers(page);
  }, [page, statusFilter, socketCtx?.lastEvent?.ts]);

  const handleWithdraw = async () => {
    if (!withdrawTarget) return;
    try {
      await withdrawOffer(withdrawTarget._id);
      setWithdrawTarget(null);
      loadOffers(page);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not withdraw offer');
      setWithdrawTarget(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-content tracking-tight">My Offers</h1>
            <p className="text-sm text-content-muted mt-1">Track bids submitted across the marketplace.</p>
          </div>
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            placeholder="All Statuses"
            options={[
              { value: 'pending', label: 'Pending' },
              { value: 'accepted', label: 'Accepted' },
              { value: 'rejected', label: 'Rejected' },
              { value: 'withdrawn', label: 'Withdrawn' }
            ]}
            className="sm:w-48"
          />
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
        ) : offers.length === 0 ? (
          <EmptyState
            title="No offers found"
            description="Visit the Marketplace to submit offers on open vehicle scrap requests."
            icon={Tag}
          />
        ) : (
          <Card>
            <Table
              headers={['Vehicle', 'Formula Est.', 'Your Offer', 'Pickup Window', 'Valid Until', 'Status', 'Action']}
              data={offers}
              renderRow={(o) => (
                <tr key={o._id} className="hover:bg-surface-hover transition-colors">
                  <td className="px-6 py-4 text-sm">
                    <p className="font-semibold text-content">
                      {o.scrapRequest?.vehicle?.make} {o.scrapRequest?.vehicle?.model}
                    </p>
                    <p className="text-xs font-mono text-accent-text">
                      {o.scrapRequest?.vehicle?.registrationNumber}
                    </p>
                  </td>
                  <td className="px-6 py-4 text-xs text-content-muted">{formatCurrency(o.formulaBaseAmount)}</td>
                  <td className="px-6 py-4 text-sm font-extrabold [color:var(--success-text)]">
                    {formatCurrency(o.offeredAmount)}
                  </td>
                  <td className="px-6 py-4 text-xs text-content-secondary">{o.pickupWindow}</td>
                  <td className="px-6 py-4 text-xs text-content-muted">{formatDate(o.validUntil)}</td>
                  <td className="px-6 py-4">
                    <Badge variant={STATUS_BADGE_MAP[o.status] || 'info'}>{humanizeLabel(o.status)}</Badge>
                  </td>
                  <td className="px-6 py-4">
                    {o.status === 'pending' && (
                      <Button size="sm" variant="outline" onClick={() => setWithdrawTarget(o)}>
                        Withdraw
                      </Button>
                    )}
                  </td>
                </tr>
              )}
            />
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} className="mt-4" />
          </Card>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(withdrawTarget)}
        title="Withdraw Offer"
        message="Withdraw this pending offer from the vehicle owner's comparison list?"
        confirmText="Withdraw"
        onConfirm={handleWithdraw}
        onCancel={() => setWithdrawTarget(null)}
      />
    </DashboardLayout>
  );
};

export default CompanyOffers;
