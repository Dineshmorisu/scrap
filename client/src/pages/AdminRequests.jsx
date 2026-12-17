import React, { useState, useEffect } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Modal from '../components/Modal';
import Select from '../components/Select';
import SearchBar from '../components/SearchBar';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import StageTimeline from '../components/StageTimeline';
import { ClipboardList, Eye } from 'lucide-react';
import { getScrapRequests } from '../services/scrapRequestService';
import { getScrapJobs } from '../services/scrapJobService';
import { formatCurrency, formatDate, humanizeLabel, STATUS_BADGE_MAP } from '../utils/formatters';

const AdminRequests = () => {
  const [tab, setTab] = useState('requests'); // 'requests' | 'jobs'
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedJob, setSelectedJob] = useState(null);

  const loadData = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      if (tab === 'requests') {
        const res = await getScrapRequests({
          page: targetPage,
          limit: 10,
          search: search || undefined,
          status: statusFilter || undefined
        });
        setItems(res.data.data.items || []);
        setTotalPages(res.data.data.pages || 1);
      } else {
        const res = await getScrapJobs({
          page: targetPage,
          limit: 10,
          search: search || undefined,
          stage: statusFilter || undefined
        });
        setItems(res.data.data.items || []);
        setTotalPages(res.data.data.pages || 1);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load marketplace records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(page);
  }, [tab, page, statusFilter]);

  const switchTab = (nextTab) => {
    setTab(nextTab);
    setPage(1);
    setStatusFilter('');
    setSearch('');
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-content tracking-tight">Requests & Scrapping Jobs</h1>
            <p className="text-sm text-content-muted mt-1">
              Monitor all client scrap requests, accepted offers, and live scrapping job stages.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant={tab === 'requests' ? 'primary' : 'outline'} size="sm" onClick={() => switchTab('requests')}>
              Scrap Requests
            </Button>
            <Button variant={tab === 'jobs' ? 'primary' : 'outline'} size="sm" onClick={() => switchTab('jobs')}>
              Scrapping Jobs
            </Button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <SearchBar
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onSearch={() => {
              setPage(1);
              loadData(1);
            }}
            placeholder="Search registration, make, model, or city..."
            className="flex-1"
          />
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            placeholder={tab === 'requests' ? 'All Request Statuses' : 'All Job Stages'}
            options={
              tab === 'requests'
                ? [
                    { value: 'open', label: 'Open' },
                    { value: 'offer_accepted', label: 'Offer Accepted' },
                    { value: 'in_progress', label: 'In Progress' },
                    { value: 'completed', label: 'Completed' },
                    { value: 'cancelled', label: 'Cancelled' }
                  ]
                : [
                    { value: 'document_verification', label: 'Document Verification' },
                    { value: 'pickup_scheduled', label: 'Pickup Scheduled' },
                    { value: 'vehicle_inspection', label: 'Vehicle Inspection' },
                    { value: 'depollution', label: 'Depollution' },
                    { value: 'dismantling', label: 'Dismantling' },
                    { value: 'certificate_generated', label: 'Certificate Generated' }
                  ]
            }
            className="sm:w-56"
          />
          <Button
            variant="secondary"
            onClick={() => {
              setPage(1);
              loadData(1);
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
        ) : items.length === 0 ? (
          <EmptyState title="No records found" icon={ClipboardList} />
        ) : tab === 'requests' ? (
          <Card>
            <Table
              headers={['Vehicle', 'Owner', 'City & Pickup', 'Formula Est.', 'Offers', 'Assigned Partner', 'Status']}
              data={items}
              renderRow={(r) => (
                <tr key={r._id} className="hover:bg-surface-hover transition-colors">
                  <td className="px-6 py-4 text-sm">
                    <p className="font-mono font-bold text-accent-text">{r.vehicle?.registrationNumber}</p>
                    <p className="text-xs text-content-secondary">
                      {r.vehicle?.make} {r.vehicle?.model}
                    </p>
                  </td>
                  <td className="px-6 py-4 text-xs text-content-secondary">
                    <p className="font-semibold">{r.owner?.name}</p>
                    <p className="text-content-muted">{r.owner?.email}</p>
                  </td>
                  <td className="px-6 py-4 text-xs text-content-secondary">
                    <p>{r.city}</p>
                    <p className="text-content-muted">{formatDate(r.preferredPickupDate)}</p>
                  </td>
                  <td className="px-6 py-4 text-sm font-bold [color:var(--success-text)]">
                    {formatCurrency(r.estimatedValue)}
                  </td>
                  <td className="px-6 py-4 text-xs text-content">{r.offerCount || 0}</td>
                  <td className="px-6 py-4 text-xs text-content-secondary">
                    {r.assignedCompanyProfile?.companyName || '—'}
                  </td>
                  <td className="px-6 py-4">
                    <Badge variant={STATUS_BADGE_MAP[r.status] || 'info'}>{humanizeLabel(r.status)}</Badge>
                  </td>
                </tr>
              )}
            />
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} className="mt-4" />
          </Card>
        ) : (
          <Card>
            <Table
              headers={['Vehicle', 'Client', 'Assigned Company', 'Agreed Offer', 'Current Stage', 'Timeline']}
              data={items}
              renderRow={(j) => (
                <tr key={j._id} className="hover:bg-surface-hover transition-colors">
                  <td className="px-6 py-4 text-sm">
                    <p className="font-mono font-bold text-accent-text">{j.vehicle?.registrationNumber}</p>
                    <p className="text-xs text-content-secondary">
                      {j.vehicle?.make} {j.vehicle?.model}
                    </p>
                  </td>
                  <td className="px-6 py-4 text-xs text-content-secondary">{j.owner?.name}</td>
                  <td className="px-6 py-4 text-xs text-content-secondary">{j.companyProfile?.companyName}</td>
                  <td className="px-6 py-4 text-sm font-bold [color:var(--success-text)]">
                    {formatCurrency(j.offer?.offeredAmount)}
                  </td>
                  <td className="px-6 py-4">
                    <Badge variant={j.currentStage === 'certificate_generated' ? 'success' : 'warning'}>
                      {humanizeLabel(j.currentStage)}
                    </Badge>
                  </td>
                  <td className="px-6 py-4">
                    <Button size="sm" variant="outline" onClick={() => setSelectedJob(j)} className="gap-1">
                      <Eye size={13} /> View Stages
                    </Button>
                  </td>
                </tr>
              )}
            />
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} className="mt-4" />
          </Card>
        )}
      </div>

      <Modal
        isOpen={Boolean(selectedJob)}
        onClose={() => setSelectedJob(null)}
        title={selectedJob ? `Stage Timeline — ${selectedJob.vehicle?.registrationNumber}` : 'Job Timeline'}
        size="xl"
      >
        {selectedJob && (
          <StageTimeline currentStage={selectedJob.currentStage} stageHistory={selectedJob.stageHistory} />
        )}
      </Modal>
    </DashboardLayout>
  );
};

export default AdminRequests;
