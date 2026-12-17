import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Input from '../components/Input';
import Select from '../components/Select';
import Textarea from '../components/Textarea';
import SearchBar from '../components/SearchBar';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { ClipboardList, Plus, Scale, CheckCircle2, XCircle } from 'lucide-react';
import { getScrapRequests, createScrapRequest, cancelScrapRequest } from '../services/scrapRequestService';
import { getVehicles } from '../services/vehicleService';
import { calculateValuation } from '../services/valuationService';
import { getOffersForRequest, acceptOffer } from '../services/offerService';
import { useSocket } from '../context/SocketContext';
import { formatCurrency, formatDate, humanizeLabel, STATUS_BADGE_MAP } from '../utils/formatters';

const ScrapRequests = () => {
  const navigate = useNavigate();
  const socketCtx = useSocket();

  const [requests, setRequests] = useState([]);
  const [activeVehicles, setActiveVehicles] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [formData, setFormData] = useState({
    vehicleId: '',
    pickupAddress: '',
    city: '',
    pincode: '',
    preferredPickupDate: '',
    notes: ''
  });
  const [valuationPreview, setValuationPreview] = useState(null);
  const [createError, setCreateError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Compare Offers Modal
  const [offersModalReq, setOffersModalReq] = useState(null);
  const [offers, setOffers] = useState([]);
  const [offersLoading, setOffersLoading] = useState(false);
  const [acceptTarget, setAcceptTarget] = useState(null);

  // Cancel Request Confirm
  const [cancelTarget, setCancelTarget] = useState(null);

  const loadRequests = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await getScrapRequests({
        page: targetPage,
        limit: 8,
        search: search || undefined,
        status: statusFilter || undefined
      });
      setRequests(res.data.data.items || []);
      setTotalPages(res.data.data.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load scrap requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests(page);
  }, [page, statusFilter, socketCtx?.lastEvent?.ts]);

  const openCreateModal = async () => {
    setCreateError('');
    setValuationPreview(null);
    setFormData({
      vehicleId: '',
      pickupAddress: '',
      city: '',
      pincode: '',
      preferredPickupDate: new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0],
      notes: ''
    });
    try {
      const res = await getVehicles({ status: 'active', limit: 50 });
      setActiveVehicles(res.data.data.items || []);
    } catch (err) {
      setActiveVehicles([]);
    }
    setCreateOpen(true);
  };

  const handleVehicleSelect = async (vehicleId) => {
    setFormData({ ...formData, vehicleId });
    setValuationPreview(null);
    if (!vehicleId) return;
    try {
      const res = await calculateValuation({ vehicleId });
      setValuationPreview(res.data.data);
    } catch (err) {
      setValuationPreview(null);
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setCreateError('');
    try {
      await createScrapRequest(formData);
      setCreateOpen(false);
      loadRequests(1);
    } catch (err) {
      setCreateError(err.response?.data?.message || 'Could not create scrap request');
    } finally {
      setSubmitting(false);
    }
  };

  const openOffersModal = async (reqItem) => {
    setOffersModalReq(reqItem);
    setOffersLoading(true);
    try {
      const res = await getOffersForRequest(reqItem._id);
      setOffers(res.data.data || []);
    } catch (err) {
      setOffers([]);
    } finally {
      setOffersLoading(false);
    }
  };

  const handleConfirmAcceptOffer = async () => {
    if (!acceptTarget) return;
    try {
      await acceptOffer(acceptTarget._id);
      setAcceptTarget(null);
      setOffersModalReq(null);
      loadRequests(page);
      navigate('/tracking');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not accept offer');
      setAcceptTarget(null);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    try {
      await cancelScrapRequest(cancelTarget._id);
      setCancelTarget(null);
      loadRequests(page);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not cancel request');
      setCancelTarget(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-content tracking-tight">Scrap Requests</h1>
            <p className="text-sm text-content-muted mt-1">
              Publish vehicles to the marketplace, inspect shared formula estimates, and compare company offers.
            </p>
          </div>
          <Button onClick={openCreateModal} className="gap-1.5">
            <Plus size={16} />
            New Scrap Request
          </Button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <SearchBar
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onSearch={() => {
              setPage(1);
              loadRequests(1);
            }}
            placeholder="Search city, pickup address, or vehicle reg..."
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
              { value: 'open', label: 'Open' },
              { value: 'offer_accepted', label: 'Offer Accepted' },
              { value: 'in_progress', label: 'In Progress' },
              { value: 'completed', label: 'Completed' },
              { value: 'cancelled', label: 'Cancelled' }
            ]}
            className="sm:w-48"
          />
          <Button
            variant="secondary"
            onClick={() => {
              setPage(1);
              loadRequests(1);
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
        ) : requests.length === 0 ? (
          <EmptyState
            title="No scrap requests yet"
            description="Select one of your active vehicles and submit a pickup request to receive offers from approved scrapping companies."
            actionText="New Scrap Request"
            onAction={openCreateModal}
            icon={ClipboardList}
          />
        ) : (
          <div className="space-y-4">
            {requests.map((reqItem) => (
              <Card key={reqItem._id}>
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-mono text-sm font-bold text-accent-text">
                        {reqItem.vehicle?.registrationNumber}
                      </span>
                      <h3 className="text-lg font-bold text-content">
                        {reqItem.vehicle?.make} {reqItem.vehicle?.model} ({reqItem.vehicle?.year})
                      </h3>
                      <Badge variant={STATUS_BADGE_MAP[reqItem.status] || 'info'}>
                        {humanizeLabel(reqItem.status)}
                      </Badge>
                    </div>
                    <p className="text-xs text-content-muted">
                      Pickup: {reqItem.pickupAddress}, {reqItem.city} ({reqItem.pincode}) • Preferred Date:{' '}
                      {formatDate(reqItem.preferredPickupDate)}
                    </p>
                    <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
                      <span className="text-content-secondary">
                        Formula Valuation:{' '}
                        <strong className="[color:var(--success-text)]">{formatCurrency(reqItem.estimatedValue)}</strong>
                      </span>
                      <span className="text-content-secondary">
                        Offers Received: <strong className="text-accent-text">{reqItem.offerCount || 0}</strong>
                      </span>
                      {reqItem.acceptedOffer && (
                        <span className="[color:var(--success-text)]">
                          Accepted: <strong>{formatCurrency(reqItem.acceptedOffer.offeredAmount)}</strong> (
                          {reqItem.assignedCompanyProfile?.companyName})
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 shrink-0">
                    <Button size="sm" variant="primary" onClick={() => openOffersModal(reqItem)} className="gap-1.5">
                      <Scale size={14} />
                      Compare Offers ({reqItem.offerCount || 0})
                    </Button>
                    {reqItem.status === 'open' && (
                      <Button size="sm" variant="danger" onClick={() => setCancelTarget(reqItem)} className="gap-1.5">
                        <XCircle size={14} />
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}

            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        )}
      </div>

      {/* Create Scrap Request Modal */}
      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Create Scrap Request" size="lg">
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          {createError && (
            <div className="theme-alert-danger text-xs px-4 py-2.5 rounded-lg">
              {createError}
            </div>
          )}

          <Select
            label="Select Active Vehicle"
            value={formData.vehicleId}
            onChange={(e) => handleVehicleSelect(e.target.value)}
            placeholder={activeVehicles.length ? 'Choose a vehicle' : 'No active vehicles available'}
            options={activeVehicles.map((v) => ({
              value: v._id,
              label: `${v.registrationNumber} — ${v.make} ${v.model} (${v.weightKg}kg, ${humanizeLabel(v.condition)})`
            }))}
            required
          />

          {valuationPreview && (
            <div className="theme-alert-success rounded-xl p-4 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold uppercase tracking-wider">
                  Shared Formula Estimate
                </span>
                <span className="text-lg font-extrabold">
                  {formatCurrency(valuationPreview.formulaValuation)}
                </span>
              </div>
              <p className="text-content-secondary">
                Base ({formatCurrency(valuationPreview.baseValue)}) × Condition ({valuationPreview.conditionMultiplier}x) ×
                Fuel ({valuationPreview.fuelMultiplier}x) × Age ({valuationPreview.ageFactor}x)
              </p>
              <p className="text-content-muted">
                Est. Road-Tax Rebate ({valuationPreview.roadTaxRebatePercent}%):{' '}
                <strong className="text-content">{formatCurrency(valuationPreview.estimatedRoadTaxRebate)}</strong>
              </p>
            </div>
          )}

          <Input
            label="Pickup Street Address"
            value={formData.pickupAddress}
            onChange={(e) => setFormData({ ...formData, pickupAddress: e.target.value })}
            placeholder="42 Indiranagar 100ft Rd"
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="City"
              value={formData.city}
              onChange={(e) => setFormData({ ...formData, city: e.target.value })}
              placeholder="Bengaluru"
              required
            />
            <Input
              label="Pincode"
              value={formData.pincode}
              onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
              placeholder="560038"
              required
            />
            <Input
              label="Preferred Pickup Date"
              type="date"
              value={formData.preferredPickupDate}
              onChange={(e) => setFormData({ ...formData, preferredPickupDate: e.target.value })}
              required
            />
          </div>

          <Textarea
            label="Notes for Scrapping Companies"
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            placeholder="Access details, battery/towing condition, RC availability..."
            rows={3}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || activeVehicles.length === 0}>
              {submitting ? 'Publishing...' : 'Publish Scrap Request'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Compare Offers Modal */}
      <Modal
        isOpen={Boolean(offersModalReq)}
        onClose={() => setOffersModalReq(null)}
        title={
          offersModalReq
            ? `Offers for ${offersModalReq.vehicle?.registrationNumber} (Formula Est: ${formatCurrency(
                offersModalReq.estimatedValue
              )})`
            : 'Compare Offers'
        }
        size="xl"
      >
        {offersLoading ? (
          <div className="py-10">
            <Loader />
          </div>
        ) : offers.length === 0 ? (
          <p className="text-sm text-content-muted text-center py-8">
            No company offers received yet. Approved scrapping companies will bid soon.
          </p>
        ) : (
          <div className="space-y-3">
            {offers.map((offer) => {
              const diff = offer.offeredAmount - offer.formulaBaseAmount;
              return (
                <div
                  key={offer._id}
                  className="p-4 rounded-xl bg-surface-muted border border-edge flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-base font-bold text-content">
                        {offer.companyProfile?.companyName}
                      </h4>
                      <Badge variant={STATUS_BADGE_MAP[offer.status] || 'info'}>
                        {humanizeLabel(offer.status)}
                      </Badge>
                    </div>
                    <p className="text-xs text-content-muted">
                      {offer.companyProfile?.city} • License: {offer.companyProfile?.licenseNumber} • Phone:{' '}
                      {offer.companyProfile?.contactPhone}
                    </p>
                    <p className="text-xs text-content-secondary">
                      Pickup Window: <strong>{offer.pickupWindow}</strong> • Valid Until:{' '}
                      {formatDate(offer.validUntil)}
                    </p>
                    {offer.remarks && <p className="text-xs text-content-muted italic">&ldquo;{offer.remarks}&rdquo;</p>}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 shrink-0">
                    <div className="text-left md:text-right">
                      <p className="text-2xl font-extrabold [color:var(--success-text)]">
                        {formatCurrency(offer.offeredAmount)}
                      </p>
                      <p className={`text-xs font-semibold ${diff >= 0 ? '[color:var(--success-text)]' : '[color:var(--warning-text)]'}`}>
                        {diff >= 0 ? `+${formatCurrency(diff)}` : formatCurrency(diff)} vs formula
                      </p>
                    </div>
                    {offersModalReq?.status === 'open' && offer.status === 'pending' && (
                      <Button variant="success" size="sm" onClick={() => setAcceptTarget(offer)} className="gap-1.5">
                        <CheckCircle2 size={15} />
                        Accept Offer
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(acceptTarget)}
        variant="success"
        title="Accept Scrapping Offer"
        message={`Accept ${acceptTarget?.companyProfile?.companyName}'s offer of ${formatCurrency(
          acceptTarget?.offeredAmount
        )}? All competing offers will be rejected and your scrapping job will begin immediately.`}
        confirmText="Accept Offer"
        onConfirm={handleConfirmAcceptOffer}
        onCancel={() => setAcceptTarget(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        title="Cancel Scrap Request"
        message={`Cancel the scrap request for ${cancelTarget?.vehicle?.registrationNumber}? Pending offers will be closed.`}
        confirmText="Cancel Request"
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </DashboardLayout>
  );
};

export default ScrapRequests;
