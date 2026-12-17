import React, { useState, useEffect } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Select from '../components/Select';
import Textarea from '../components/Textarea';
import SearchBar from '../components/SearchBar';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { Wallet, CreditCard, CheckSquare } from 'lucide-react';
import { getClaims, reviewClaim, processMockClaimPayout } from '../services/claimService';
import { useSocket } from '../context/SocketContext';
import { formatCurrency, formatDate, humanizeLabel, STATUS_BADGE_MAP } from '../utils/formatters';

const AdminClaims = () => {
  const socketCtx = useSocket();
  const [claims, setClaims] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Review Modal
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewStatus, setReviewStatus] = useState('approved');
  const [adminNotes, setAdminNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Mock Pay Confirm
  const [payTarget, setPayTarget] = useState(null);

  const loadClaims = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await getClaims({
        page: targetPage,
        limit: 10,
        search: search || undefined,
        status: statusFilter || undefined
      });
      setClaims(res.data.data.items || []);
      setTotalPages(res.data.data.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load claims');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClaims(page);
  }, [page, statusFilter, socketCtx?.lastEvent?.ts]);

  const openReviewModal = (claim) => {
    setReviewTarget(claim);
    setReviewStatus(claim.status === 'submitted' ? 'approved' : claim.status);
    setAdminNotes(claim.adminNotes || '');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setSubmitting(true);
    setError('');
    try {
      await reviewClaim(reviewTarget._id, { status: reviewStatus, adminNotes });
      setReviewTarget(null);
      loadClaims(page);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update claim review');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMockPay = async () => {
    if (!payTarget) return;
    try {
      await processMockClaimPayout(payTarget._id);
      setPayTarget(null);
      loadClaims(page);
    } catch (err) {
      setError(err.response?.data?.message || 'Mock payout failed');
      setPayTarget(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-content tracking-tight">Claims & Mock Payouts</h1>
          <p className="text-sm text-content-muted mt-1">
            Verify client Certificates of Deposit, approve claims, and process simulated payouts with transaction IDs.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <SearchBar
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onSearch={() => {
              setPage(1);
              loadClaims(1);
            }}
            placeholder="Search claim number or transaction ID..."
            className="flex-1"
          />
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            placeholder="All Statuses"
            options={[
              { value: 'submitted', label: 'Submitted' },
              { value: 'under_review', label: 'Under Review' },
              { value: 'approved', label: 'Approved' },
              { value: 'rejected', label: 'Rejected' },
              { value: 'paid', label: 'Paid' }
            ]}
            className="sm:w-48"
          />
          <Button
            variant="secondary"
            onClick={() => {
              setPage(1);
              loadClaims(1);
            }}
          >
            Search
          </Button>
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
        ) : claims.length === 0 ? (
          <EmptyState title="No claims found" icon={Wallet} />
        ) : (
          <Card>
            <Table
              headers={['Claim No.', 'Owner', 'Certificate / Vehicle', 'Bank Details', 'Amount', 'Status', 'Actions']}
              data={claims}
              renderRow={(c) => (
                <tr key={c._id} className="hover:bg-surface-hover transition-colors">
                  <td className="px-6 py-4 text-xs">
                    <p className="font-mono font-bold text-accent-text">{c.claimNumber}</p>
                    <p className="text-content-muted">{humanizeLabel(c.claimType)}</p>
                  </td>
                  <td className="px-6 py-4 text-xs text-content-secondary">
                    <p className="font-semibold">{c.owner?.name}</p>
                    <p className="text-content-muted">{c.owner?.email}</p>
                  </td>
                  <td className="px-6 py-4 text-xs text-content-secondary">
                    <p className="font-mono">{c.certificate?.certificateNumber}</p>
                    <p className="text-content-muted">{c.vehicle?.registrationNumber}</p>
                  </td>
                  <td className="px-6 py-4 text-xs text-content-secondary">
                    <p>{c.bankDetails?.bankName}</p>
                    <p className="font-mono text-content-muted">
                      {c.bankDetails?.accountNumber} ({c.bankDetails?.ifscCode})
                    </p>
                  </td>
                  <td className="px-6 py-4 text-sm font-extrabold [color:var(--success-text)]">
                    {formatCurrency(c.totalClaimAmount)}
                  </td>
                  <td className="px-6 py-4 text-xs space-y-1">
                    <Badge variant={STATUS_BADGE_MAP[c.status] || 'info'}>{humanizeLabel(c.status)}</Badge>
                    {c.transactionId && (
                      <p className="font-mono [color:var(--success-text)]">
                        {c.transactionId} ({formatDate(c.paidAt)})
                      </p>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {c.status !== 'paid' && (
                        <Button size="sm" variant="outline" onClick={() => openReviewModal(c)} className="gap-1">
                          <CheckSquare size={13} /> Review
                        </Button>
                      )}
                      {c.status === 'approved' && (
                        <Button size="sm" variant="success" onClick={() => setPayTarget(c)} className="gap-1">
                          <CreditCard size={13} /> Pay
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            />
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} className="mt-4" />
          </Card>
        )}
      </div>

      {/* Review Claim Modal */}
      <Modal
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={reviewTarget ? `Review Claim ${reviewTarget.claimNumber}` : 'Review Claim'}
      >
        <form onSubmit={handleReviewSubmit} className="space-y-4">
          <Select
            label="Review Decision"
            value={reviewStatus}
            onChange={(e) => setReviewStatus(e.target.value)}
            options={[
              { value: 'under_review', label: 'Under Review' },
              { value: 'approved', label: 'Approve for Payout' },
              { value: 'rejected', label: 'Reject Claim' }
            ]}
            required
          />
          <Textarea
            label="Admin Notes"
            value={adminNotes}
            onChange={(e) => setAdminNotes(e.target.value)}
            placeholder="Verification remarks (required if rejecting)..."
            required={reviewStatus === 'rejected'}
          />
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setReviewTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save Decision'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(payTarget)}
        variant="success"
        title="Process Mock Claim Payout"
        message={`Simulate payout of ${formatCurrency(payTarget?.totalClaimAmount)} to ${payTarget?.owner?.name} (${payTarget?.bankDetails?.bankName} • ${payTarget?.bankDetails?.accountNumber})? A unique transaction ID will be generated and stored.`}
        confirmText="Pay & Generate Txn ID"
        onConfirm={handleMockPay}
        onCancel={() => setPayTarget(null)}
      />
    </DashboardLayout>
  );
};

export default AdminClaims;
