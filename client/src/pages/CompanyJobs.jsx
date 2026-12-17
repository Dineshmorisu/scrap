import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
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
import StageTimeline from '../components/StageTimeline';
import { Wrench, ArrowRightCircle, Award } from 'lucide-react';
import { getScrapJobs, advanceJobStage } from '../services/scrapJobService';
import { SCRAP_STAGES, formatCurrency, formatDate, humanizeLabel } from '../utils/formatters';

const CompanyJobs = () => {
  const [jobs, setJobs] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Stage Advance Modal
  const [activeJob, setActiveJob] = useState(null);
  const [nextStage, setNextStage] = useState(null);
  const [stageNotes, setStageNotes] = useState('');
  const [scheduledPickupDate, setScheduledPickupDate] = useState('');
  const [inspectionDetails, setInspectionDetails] = useState({
    odometerReading: '',
    chassisVerified: true,
    batteryRemoved: false,
    fluidsDrained: false,
    salvageWeightKg: '',
    remarks: ''
  });
  const [advanceError, setAdvanceError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadJobs = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await getScrapJobs({
        page: targetPage,
        limit: 5,
        search: search || undefined,
        stage: stageFilter || undefined
      });
      setJobs(res.data.data.items || []);
      setTotalPages(res.data.data.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load assigned scrapping jobs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs(page);
  }, [page, stageFilter]);

  const openAdvanceModal = (job) => {
    const idx = SCRAP_STAGES.findIndex((s) => s.key === job.currentStage);
    const next = SCRAP_STAGES[idx + 1];
    if (!next) return;
    setActiveJob(job);
    setNextStage(next);
    setStageNotes('');
    setScheduledPickupDate(
      job.scheduledPickupDate ? new Date(job.scheduledPickupDate).toISOString().split('T')[0] : ''
    );
    setInspectionDetails({
      odometerReading: job.vehicle?.mileageKm || '',
      chassisVerified: true,
      batteryRemoved: next.key === 'depollution' || next.key === 'dismantling',
      fluidsDrained: next.key === 'depollution' || next.key === 'dismantling',
      salvageWeightKg: next.key === 'dismantling' ? job.vehicle?.weightKg || '' : '',
      remarks: ''
    });
    setAdvanceError('');
  };

  const handleAdvanceSubmit = async (e) => {
    e.preventDefault();
    if (!activeJob || !nextStage) return;
    setSubmitting(true);
    setAdvanceError('');
    try {
      await advanceJobStage(activeJob._id, {
        nextStage: nextStage.key,
        notes: stageNotes,
        scheduledPickupDate: nextStage.key === 'pickup_scheduled' ? scheduledPickupDate : undefined,
        inspectionDetails: {
          ...inspectionDetails,
          odometerReading: inspectionDetails.odometerReading ? Number(inspectionDetails.odometerReading) : null,
          salvageWeightKg: inspectionDetails.salvageWeightKg ? Number(inspectionDetails.salvageWeightKg) : null
        }
      });
      setActiveJob(null);
      loadJobs(page);
    } catch (err) {
      setAdvanceError(err.response?.data?.message || 'Could not advance stage');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-content tracking-tight">Assigned Scrapping Jobs</h1>
          <p className="text-sm text-content-muted mt-1">
            Advance vehicles sequentially through all 6 stages and automatically issue Certificates of Deposit.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <SearchBar
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onSearch={() => {
              setPage(1);
              loadJobs(1);
            }}
            placeholder="Search registration, make, or model..."
            className="flex-1"
          />
          <Select
            value={stageFilter}
            onChange={(e) => {
              setStageFilter(e.target.value);
              setPage(1);
            }}
            placeholder="All Stages"
            options={SCRAP_STAGES.map((s) => ({ value: s.key, label: s.label }))}
            className="sm:w-56"
          />
          <Button
            variant="secondary"
            onClick={() => {
              setPage(1);
              loadJobs(1);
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
        ) : jobs.length === 0 ? (
          <EmptyState
            title="No assigned jobs"
            description="When a vehicle owner accepts one of your marketplace offers, the scrapping job appears here."
            icon={Wrench}
          />
        ) : (
          <div className="space-y-6">
            {jobs.map((job) => {
              const currentIdx = SCRAP_STAGES.findIndex((s) => s.key === job.currentStage);
              const nextStageInfo = SCRAP_STAGES[currentIdx + 1];

              return (
                <Card
                  key={job._id}
                  title={`${job.vehicle?.make} ${job.vehicle?.model} (${job.vehicle?.registrationNumber})`}
                  subtitle={`Owner: ${job.owner?.name} (${job.owner?.phone}) • Pickup: ${job.scrapRequest?.pickupAddress}, ${job.scrapRequest?.city} • Payout: ${formatCurrency(
                    job.offer?.offeredAmount
                  )}`}
                  footer={
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs text-content-muted">
                        Scheduled Date: {formatDate(job.scheduledPickupDate)}
                      </span>
                      <div className="flex items-center gap-2">
                        {job.certificate && (
                          <Link to={`/certificates/${job.certificate._id}`}>
                            <Button size="sm" variant="success" className="gap-1.5">
                              <Award size={14} /> View CoD ({job.certificate.certificateNumber})
                            </Button>
                          </Link>
                        )}
                        {nextStageInfo && (
                          <Button size="sm" onClick={() => openAdvanceModal(job)} className="gap-1.5">
                            <ArrowRightCircle size={15} />
                            Advance to: {nextStageInfo.label}
                          </Button>
                        )}
                      </div>
                    </div>
                  }
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-content-muted">
                        Stage Progress
                      </span>
                      <Badge variant={job.currentStage === 'certificate_generated' ? 'success' : 'warning'}>
                        {humanizeLabel(job.currentStage)}
                      </Badge>
                    </div>
                    <StageTimeline currentStage={job.currentStage} stageHistory={job.stageHistory} />
                  </div>
                </Card>
              );
            })}
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        )}
      </div>

      {/* Advance Job Stage Modal */}
      <Modal
        isOpen={Boolean(activeJob && nextStage)}
        onClose={() => setActiveJob(null)}
        title={nextStage ? `Advance Job to "${nextStage.label}"` : 'Advance Stage'}
        size="lg"
      >
        <form onSubmit={handleAdvanceSubmit} className="space-y-4">
          {advanceError && (
            <div className="theme-alert-danger text-xs px-4 py-2.5 rounded-lg">
              {advanceError}
            </div>
          )}

          {nextStage?.key === 'pickup_scheduled' && (
            <Input
              label="Confirmed Pickup Date"
              type="date"
              value={scheduledPickupDate}
              onChange={(e) => setScheduledPickupDate(e.target.value)}
              required
            />
          )}

          {['vehicle_inspection', 'depollution', 'dismantling'].includes(nextStage?.key) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-surface-muted border border-edge p-4 rounded-xl">
              <Input
                label="Odometer Reading (km)"
                type="number"
                value={inspectionDetails.odometerReading}
                onChange={(e) => setInspectionDetails({ ...inspectionDetails, odometerReading: e.target.value })}
              />
              {nextStage?.key === 'dismantling' && (
                <Input
                  label="Salvage / Scrap Weight (kg)"
                  type="number"
                  value={inspectionDetails.salvageWeightKg}
                  onChange={(e) => setInspectionDetails({ ...inspectionDetails, salvageWeightKg: e.target.value })}
                />
              )}
              <label className="flex items-center gap-2 text-xs text-content-secondary">
                <input
                  type="checkbox"
                  checked={inspectionDetails.chassisVerified}
                  onChange={(e) =>
                    setInspectionDetails({ ...inspectionDetails, chassisVerified: e.target.checked })
                  }
                />
                Chassis / Engine Number Verified
              </label>
              <label className="flex items-center gap-2 text-xs text-content-secondary">
                <input
                  type="checkbox"
                  checked={inspectionDetails.batteryRemoved}
                  onChange={(e) =>
                    setInspectionDetails({ ...inspectionDetails, batteryRemoved: e.target.checked })
                  }
                />
                Battery Safely Removed
              </label>
              <label className="flex items-center gap-2 text-xs text-content-secondary">
                <input
                  type="checkbox"
                  checked={inspectionDetails.fluidsDrained}
                  onChange={(e) =>
                    setInspectionDetails({ ...inspectionDetails, fluidsDrained: e.target.checked })
                  }
                />
                Fluids / Oil / Fuel Drained
              </label>
            </div>
          )}

          {nextStage?.key === 'certificate_generated' && (
            <div className="theme-alert-success rounded-xl p-3.5 text-xs">
              Completing this final stage will automatically issue a verifiable Certificate of Deposit (CoD) to the
              vehicle owner and mark the vehicle as scrapped.
            </div>
          )}

          <Textarea
            label="Stage Completion Notes"
            value={stageNotes}
            onChange={(e) => setStageNotes(e.target.value)}
            placeholder={`Record verification or processing notes for ${nextStage?.label}...`}
            rows={3}
            required
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setActiveJob(null)}>
              Cancel
            </Button>
            <Button type="submit" variant={nextStage?.key === 'certificate_generated' ? 'success' : 'primary'} disabled={submitting}>
              {submitting ? 'Updating...' : `Confirm ${nextStage?.label}`}
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default CompanyJobs;
