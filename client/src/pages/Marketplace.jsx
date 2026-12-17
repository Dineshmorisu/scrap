import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import Input from '../components/Input';
import Select from '../components/Select';
import Textarea from '../components/Textarea';
import SearchBar from '../components/SearchBar';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { Store, FileText, Tag, AlertTriangle } from 'lucide-react';
import { getScrapRequests } from '../services/scrapRequestService';
import { submitOffer } from '../services/offerService';
import { formatCurrency, formatDate, getFileUrl, humanizeLabel } from '../utils/formatters';

const Marketplace = () => {
  const { user } = useAuth();
  const isApproved = user?.companyProfile?.approvalStatus === 'approved';

  const [listings, setListings] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Offer Modal
  const [offerReq, setOfferReq] = useState(null);
  const [offerForm, setOfferForm] = useState({
    offeredAmount: '',
    pickupWindow: 'Within 48 hours',
    validUntil: '',
    remarks: ''
  });
  const [offerError, setOfferError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadListings = async (targetPage = page) => {
    if (!isApproved) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await getScrapRequests({
        page: targetPage,
        limit: 8,
        search: search || undefined,
        vehicleType: vehicleType || undefined
      });
      setListings(res.data.data.items || []);
      setTotalPages(res.data.data.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load marketplace listings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadListings(page);
  }, [page, vehicleType, isApproved]);

  const openOfferModal = (reqItem) => {
    setOfferReq(reqItem);
    setOfferError('');
    const existing = reqItem.myOffer;
    setOfferForm({
      offeredAmount: existing ? existing.offeredAmount : reqItem.estimatedValue,
      pickupWindow: existing ? existing.pickupWindow : 'Within 48 hours (Free towing)',
      validUntil: existing
        ? new Date(existing.validUntil).toISOString().split('T')[0]
        : new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
      remarks: existing ? existing.remarks : ''
    });
  };

  const handleSubmitOffer = async (e) => {
    e.preventDefault();
    if (!offerReq) return;
    setSubmitting(true);
    setOfferError('');
    try {
      await submitOffer({
        scrapRequestId: offerReq._id,
        offeredAmount: Number(offerForm.offeredAmount),
        pickupWindow: offerForm.pickupWindow,
        validUntil: offerForm.validUntil,
        remarks: offerForm.remarks
      });
      setOfferReq(null);
      loadListings(page);
    } catch (err) {
      setOfferError(err.response?.data?.message || 'Failed to submit offer');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isApproved) {
    return (
      <DashboardLayout>
        <div className="max-w-2xl mx-auto py-12">
          <Card>
            <div className="flex flex-col items-center text-center space-y-4 py-6">
              <div className="p-4 rounded-full theme-alert-warning">
                <AlertTriangle size={34} />
              </div>
              <h2 className="text-2xl font-extrabold text-content">Company Approval Required</h2>
              <p className="text-sm text-content-muted max-w-md">
                Your company status is currently{' '}
                <strong className="[color:var(--warning-text)]">
                  {humanizeLabel(user?.companyProfile?.approvalStatus || 'pending')}
                </strong>.
                An administrator must approve your RVSF license before you can view open marketplace listings and bid.
              </p>
              <Link to="/profile">
                <Button>Upload Compliance Documents</Button>
              </Link>
            </div>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-content tracking-tight">Scrap Marketplace</h1>
          <p className="text-sm text-content-muted mt-1">
            Browse verified open vehicle listings and submit offers anchored to the shared valuation formula.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <SearchBar
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onSearch={() => {
              setPage(1);
              loadListings(1);
            }}
            placeholder="Search city, vehicle reg, make, or model..."
            className="flex-1"
          />
          <Select
            value={vehicleType}
            onChange={(e) => {
              setVehicleType(e.target.value);
              setPage(1);
            }}
            placeholder="All Vehicle Types"
            options={[
              { value: 'two_wheeler', label: 'Two Wheeler' },
              { value: 'hatchback', label: 'Hatchback' },
              { value: 'sedan', label: 'Sedan' },
              { value: 'suv', label: 'SUV' },
              { value: 'commercial', label: 'Commercial' }
            ]}
            className="sm:w-48"
          />
          <Button
            variant="secondary"
            onClick={() => {
              setPage(1);
              loadListings(1);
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
        ) : listings.length === 0 ? (
          <EmptyState
            title="No open scrap requests right now"
            description="Check back soon or adjust your search filters to see available vehicles."
            icon={Store}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {listings.map((item) => (
              <Card key={item._id}>
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded theme-accent-box">
                          {item.vehicle?.registrationNumber}
                        </span>
                        <Badge variant="info">{humanizeLabel(item.vehicle?.vehicleType)}</Badge>
                        <Badge variant="secondary">{humanizeLabel(item.vehicle?.condition)}</Badge>
                      </div>
                      <h3 className="text-lg font-bold text-content mt-1.5">
                        {item.vehicle?.make} {item.vehicle?.model} ({item.vehicle?.year})
                      </h3>
                      <p className="text-xs text-content-muted">
                        {item.vehicle?.weightKg} kg • {humanizeLabel(item.vehicle?.fuelType)} • Location: {item.city} ({item.pincode})
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-[10px] text-content-muted uppercase block">Formula Base</span>
                      <span className="text-lg font-extrabold [color:var(--success-text)]">
                        {formatCurrency(item.estimatedValue)}
                      </span>
                    </div>
                  </div>

                  <div className="text-xs text-content-secondary bg-surface-muted border border-edge rounded-lg p-3 space-y-1">
                    <p>
                      <span className="text-content-muted">Pickup:</span> {item.pickupAddress} (Prefers {formatDate(item.preferredPickupDate)})
                    </p>
                    {item.valuationBreakdown?.minAllowedOffer && (
                      <p>
                        <span className="text-content-muted">Allowed Offer Bounds:</span>{' '}
                        {formatCurrency(item.valuationBreakdown.minAllowedOffer)} –{' '}
                        {formatCurrency(item.valuationBreakdown.maxAllowedOffer)}
                      </p>
                    )}
                    {item.notes && <p className="text-content-muted italic">Notes: {item.notes}</p>}
                  </div>

                  {item.vehicle?.documents?.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {item.vehicle.documents.map((doc) => (
                        <a
                          key={doc._id}
                          href={getFileUrl(doc.fileUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded bg-surface-muted hover:bg-surface-hover text-accent-text border border-edge-input"
                        >
                          <FileText size={12} /> {humanizeLabel(doc.docType)}
                        </a>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-edge">
                    <span className="text-xs text-content-muted">
                      Total Bids: {item.offerCount || 0}
                      {item.myOffer && (
                        <span className="ml-2 text-accent-text font-semibold">
                          (Your Bid: {formatCurrency(item.myOffer.offeredAmount)} • {humanizeLabel(item.myOffer.status)})
                        </span>
                      )}
                    </span>
                    <Button size="sm" onClick={() => openOfferModal(item)} className="gap-1.5">
                      <Tag size={14} />
                      {item.myOffer && item.myOffer.status === 'pending' ? 'Update Offer' : 'Submit Offer'}
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      </div>

      {/* Submit Offer Modal */}
      <Modal
        isOpen={Boolean(offerReq)}
        onClose={() => setOfferReq(null)}
        title={
          offerReq
            ? `Submit Offer — ${offerReq.vehicle?.make} ${offerReq.vehicle?.model} (${offerReq.vehicle?.registrationNumber})`
            : 'Submit Offer'
        }
      >
        <form onSubmit={handleSubmitOffer} className="space-y-4">
          {offerError && (
            <div className="theme-alert-danger text-xs px-4 py-2.5 rounded-lg">
              {offerError}
            </div>
          )}

          {offerReq && (
            <div className="bg-surface-muted border border-edge rounded-lg p-3 text-xs space-y-1">
              <p className="text-content-secondary">
                Shared Valuation Formula Baseline:{' '}
                <strong className="[color:var(--success-text)]">{formatCurrency(offerReq.estimatedValue)}</strong>
              </p>
              {offerReq.valuationBreakdown?.minAllowedOffer && (
                <p className="text-content-muted">
                  Permitted Range: {formatCurrency(offerReq.valuationBreakdown.minAllowedOffer)} to{' '}
                  {formatCurrency(offerReq.valuationBreakdown.maxAllowedOffer)}
                </p>
              )}
            </div>
          )}

          <Input
            label="Your Offer Amount (₹)"
            type="number"
            min={1}
            value={offerForm.offeredAmount}
            onChange={(e) => setOfferForm({ ...offerForm, offeredAmount: e.target.value })}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Pickup Window"
              value={offerForm.pickupWindow}
              onChange={(e) => setOfferForm({ ...offerForm, pickupWindow: e.target.value })}
              placeholder="Within 48 hours"
              required
            />
            <Input
              label="Offer Valid Until"
              type="date"
              value={offerForm.validUntil}
              onChange={(e) => setOfferForm({ ...offerForm, validUntil: e.target.value })}
              required
            />
          </div>

          <Textarea
            label="Offer Remarks / Condition Bonus Notes"
            value={offerForm.remarks}
            onChange={(e) => setOfferForm({ ...offerForm, remarks: e.target.value })}
            rows={3}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setOfferReq(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Send Offer'}
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default Marketplace;
