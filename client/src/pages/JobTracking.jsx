import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Button from '../components/Button';
import SearchBar from '../components/SearchBar';
import Select from '../components/Select';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import StageTimeline from '../components/StageTimeline';
import { Activity, Award } from 'lucide-react';
import { getScrapJobs } from '../services/scrapJobService';
import { useSocket } from '../context/SocketContext';
import { formatCurrency, formatDate, humanizeLabel } from '../utils/formatters';

const JobTracking = () => {
  const socketCtx = useSocket();
  const [jobs, setJobs] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
      setError(err.response?.data?.message || 'Failed to load scrapping jobs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs(page);
  }, [page, stageFilter, socketCtx?.lastEvent?.ts]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-content tracking-tight">Live Scrapping Job Tracking</h1>
          <p className="text-sm text-content-muted mt-1">
            Monitor each vehicle across the 6 scrapping stages with live Socket.IO progress updates.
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
            placeholder="Search vehicle registration, make, or model..."
            className="flex-1"
          />
          <Select
            value={stageFilter}
            onChange={(e) => {
              setStageFilter(e.target.value);
              setPage(1);
            }}
            placeholder="All Stages"
            options={[
              { value: 'document_verification', label: 'Document Verification' },
              { value: 'pickup_scheduled', label: 'Pickup Scheduled' },
              { value: 'vehicle_inspection', label: 'Vehicle Inspection' },
              { value: 'depollution', label: 'Depollution' },
              { value: 'dismantling', label: 'Dismantling' },
              { value: 'certificate_generated', label: 'Certificate Generated' }
            ]}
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
            title="No scrapping jobs found"
            description="Accept an offer on one of your scrap requests to initialize live job tracking."
            icon={Activity}
          />
        ) : (
          <div className="space-y-6">
            {jobs.map((job) => (
              <Card
                key={job._id}
                title={`${job.vehicle?.make} ${job.vehicle?.model} (${job.vehicle?.registrationNumber})`}
                subtitle={`Partner: ${job.companyProfile?.companyName} (${job.companyProfile?.city}) • Agreed Payout: ${formatCurrency(
                  job.offer?.offeredAmount
                )}`}
                footer={
                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                    <span className="text-content-muted">
                      Scheduled Pickup: {formatDate(job.scheduledPickupDate)}
                      {job.completedAt && ` • Completed: ${formatDate(job.completedAt)}`}
                    </span>
                    {job.certificate && (
                      <Link to={`/certificates/${job.certificate._id}`}>
                        <Button size="sm" variant="success" className="gap-1.5">
                          <Award size={14} />
                          View CoD ({job.certificate.certificateNumber})
                        </Button>
                      </Link>
                    )}
                  </div>
                }
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-content-muted">
                      Current Stage
                    </span>
                    <Badge variant={job.currentStage === 'certificate_generated' ? 'success' : 'warning'}>
                      {humanizeLabel(job.currentStage)}
                    </Badge>
                  </div>
                  <StageTimeline currentStage={job.currentStage} stageHistory={job.stageHistory} />
                </div>
              </Card>
            ))}

            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default JobTracking;
