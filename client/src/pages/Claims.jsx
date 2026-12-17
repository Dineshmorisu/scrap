import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Modal from '../components/Modal';
import Input from '../components/Input';
import Select from '../components/Select';
import Textarea from '../components/Textarea';
import SearchBar from '../components/SearchBar';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { Wallet, Plus, CheckCircle2, AlertCircle } from 'lucide-react';
import { getCertificates } from '../services/certificateService';
import { checkClaimEligibility, getClaims, createClaim } from '../services/claimService';
import { useSocket } from '../context/SocketContext';
import { formatCurrency, formatDate, humanizeLabel, STATUS_BADGE_MAP } from '../utils/formatters';

const Claims = () => {
  const [searchParams] = useSearchParams();
  const socketCtx = useSocket();

  const [claims, setClaims] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Submit Claim Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCertId, setSelectedCertId] = useState('');
  const [eligibility, setEligibility] = useState(null);
  const [checkingElig, setCheckingElig] = useState(false);
  const [claimType, setClaimType] = useState('combined');
  const [bankDetails, setBankDetails] = useState({
    accountHolderName: '',
    accountNumber: '',
    ifscCode: '',
    bankName: ''
  });
  const [remarks, setRemarks] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadClaims = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await getClaims({
        page: targetPage,
        limit: 8,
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

  const openClaimModal = async (preselectedCertId = '') => {
    setFormError('');
    setEligibility(null);
    setSelectedCertId(preselectedCertId);
    setModalOpen(true);

    try {
      const res = await getCertificates({ limit: 50 });
      setCertificates(res.data.data.items || []);
    } catch (err) {
      setCertificates([]);
    }

    if (preselectedCertId) {
      handleSelectCertificate(preselectedCertId);
    }
  };

  useEffect(() => {
    const queryCert = searchParams.get('certificateId');
    if (queryCert) {
      openClaimModal(queryCert);
    }
  }, []);

  const handleSelectCertificate = async (certId) => {
    setSelectedCertId(certId);
    setEligibility(null);
    setFormError('');
    if (!certId) return;

    setCheckingElig(true);
    try {
      const res = await checkClaimEligibility(certId);
      const data = res.data.data;
      setEligibility(data);
      if (data.canClaimCombined) setClaimType('combined');
      else if (data.canClaimScrapPayout) setClaimType('scrap_payout');
      else if (data.canClaimRoadTaxRebate) setClaimType('road_tax_rebate');
    } catch (err) {
      setFormError(err.response?.data?.message || 'Could not evaluate eligibility');
    } finally {
      setCheckingElig(false);
    }
  };

  const handleCreateClaim = async (e) => {
    e.preventDefault();
    if (!selectedCertId || !eligibility?.eligible) return;

    setSubmitting(true);
    setFormError('');
    try {
      await createClaim({
        certificateId: selectedCertId,
        claimType,
        bankDetails,
        remarks
      });
      setModalOpen(false);
      loadClaims(1);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to submit claim');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-content tracking-tight">Claims & Payouts</h1>
            <p className="text-sm text-content-muted mt-1">
              Verify Certificate of Deposit eligibility and submit claims for scrap payouts & road-tax rebates.
            </p>
          </div>
          <Button onClick={() => openClaimModal('')} className="gap-1.5">
            <Plus size={16} />
            Check Eligibility & Claim
          </Button>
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
          <EmptyState
            title="No claims submitted yet"
            description="Once your vehicle receives a Certificate of Deposit, check eligibility and file your claim here."
            actionText="Check Eligibility & Claim"
            onAction={() => openClaimModal('')}
            icon={Wallet}
          />
        ) : (
          <Card>
            <Table
              headers={['Claim No.', 'Vehicle / CoD', 'Type', 'Breakdown', 'Total Claim', 'Status & Payout Ref']}
              data={claims}
              renderRow={(c) => (
                <tr key={c._id} className="hover:bg-surface-hover transition-colors">
                  <td className="px-6 py-4 text-sm font-mono font-bold text-accent-text">{c.claimNumber}</td>
                  <td className="px-6 py-4 text-xs">
                    <p className="font-semibold text-content">
                      {c.vehicle?.make} {c.vehicle?.model} ({c.vehicle?.registrationNumber})
                    </p>
                    <p className="text-content-muted font-mono">{c.certificate?.certificateNumber}</p>
                  </td>
                  <td className="px-6 py-4 text-xs text-content-secondary">{humanizeLabel(c.claimType)}</td>
                  <td className="px-6 py-4 text-xs text-content-muted">
                    <p>Scrap: {formatCurrency(c.scrapPayoutAmount)}</p>
                    <p>Rebate: {formatCurrency(c.roadTaxRebateAmount)}</p>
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
                    {c.adminNotes && <p className="text-content-muted">{c.adminNotes}</p>}
                  </td>
                </tr>
              )}
            />
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} className="mt-4" />
          </Card>
        )}
      </div>

      {/* Submit Claim Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Claim Eligibility & Submission"
        size="lg"
      >
        <form onSubmit={handleCreateClaim} className="space-y-4">
          {formError && (
            <div className="theme-alert-danger text-xs px-4 py-2.5 rounded-lg">
              {formError}
            </div>
          )}

          <Select
            label="Select Certificate of Deposit (CoD)"
            value={selectedCertId}
            onChange={(e) => handleSelectCertificate(e.target.value)}
            placeholder={certificates.length ? 'Choose a Certificate' : 'No Certificates issued yet'}
            options={certificates.map((cert) => ({
              value: cert._id,
              label: `${cert.certificateNumber} — ${cert.vehicleSnapshot?.registrationNumber} (${formatCurrency(
                cert.scrapValueAgreed
              )})`
            }))}
            required
          />

          {checkingElig && (
            <div className="py-4">
              <Loader size="sm" />
            </div>
          )}

          {eligibility && (
            <div
              className={`rounded-xl p-4 text-xs space-y-2 ${
                eligibility.eligible ? 'theme-alert-success' : 'theme-alert-warning'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-sm">
                {eligibility.eligible ? (
                  <>
                    <CheckCircle2 size={18} />
                    <span>Eligible for Claim Submission</span>
                  </>
                ) : (
                  <>
                    <AlertCircle size={18} />
                    <span>Not Eligible for Further Claims</span>
                  </>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1 text-content">
                <div>
                  <span className="text-content-muted block">Scrap Payout</span>
                  <strong>{formatCurrency(eligibility.scrapPayoutAmount)}</strong>
                </div>
                <div>
                  <span className="text-content-muted block">Road-Tax Rebate ({eligibility.roadTaxRebatePercent}%)</span>
                  <strong>{formatCurrency(eligibility.roadTaxRebateAmount)}</strong>
                </div>
                <div>
                  <span className="text-content-muted block">Combined Total</span>
                  <strong className="[color:var(--success-text)]">{formatCurrency(eligibility.combinedAmount)}</strong>
                </div>
              </div>
              {eligibility.reasons?.length > 0 && (
                <p className="pt-1">{eligibility.reasons.join(' • ')}</p>
              )}
            </div>
          )}

          {eligibility?.eligible && (
            <>
              <Select
                label="Claim Type"
                value={claimType}
                onChange={(e) => setClaimType(e.target.value)}
                options={[
                  ...(eligibility.canClaimCombined
                    ? [
                        {
                          value: 'combined',
                          label: `Combined Payout + Rebate (${formatCurrency(eligibility.combinedAmount)})`
                        }
                      ]
                    : []),
                  ...(eligibility.canClaimScrapPayout
                    ? [
                        {
                          value: 'scrap_payout',
                          label: `Scrap Value Payout Only (${formatCurrency(eligibility.scrapPayoutAmount)})`
                        }
                      ]
                    : []),
                  ...(eligibility.canClaimRoadTaxRebate
                    ? [
                        {
                          value: 'road_tax_rebate',
                          label: `Road-Tax Rebate Only (${formatCurrency(eligibility.roadTaxRebateAmount)})`
                        }
                      ]
                    : [])
                ]}
                required
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <Input
                  label="Account Holder Name"
                  value={bankDetails.accountHolderName}
                  onChange={(e) => setBankDetails({ ...bankDetails, accountHolderName: e.target.value })}
                  required
                />
                <Input
                  label="Bank Name"
                  value={bankDetails.bankName}
                  onChange={(e) => setBankDetails({ ...bankDetails, bankName: e.target.value })}
                  required
                />
                <Input
                  label="Bank Account Number"
                  value={bankDetails.accountNumber}
                  onChange={(e) => setBankDetails({ ...bankDetails, accountNumber: e.target.value })}
                  required
                />
                <Input
                  label="IFSC Code"
                  value={bankDetails.ifscCode}
                  onChange={(e) => setBankDetails({ ...bankDetails, ifscCode: e.target.value.toUpperCase() })}
                  placeholder="SBIN0001234"
                  required
                />
              </div>

              <Textarea
                label="Additional Remarks"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                rows={2}
              />
            </>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || !eligibility?.eligible}>
              {submitting ? 'Submitting...' : 'Submit Claim'}
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default Claims;
