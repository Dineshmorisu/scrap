import React, { useState, useEffect } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Textarea from '../components/Textarea';
import Select from '../components/Select';
import SearchBar from '../components/SearchBar';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { Building2, CheckCircle2, XCircle, FileText, ExternalLink } from 'lucide-react';
import { getAllCompanies, reviewCompanyApproval } from '../services/companyService';
import { getFileUrl, humanizeLabel, STATUS_BADGE_MAP } from '../utils/formatters';

const AdminCompanies = () => {
  const [companies, setCompanies] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [inspectCompany, setInspectCompany] = useState(null);
  const [approveTarget, setApproveTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadCompanies = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await getAllCompanies({
        page: targetPage,
        limit: 10,
        search: search || undefined,
        approvalStatus: statusFilter || undefined
      });
      setCompanies(res.data.data.items || []);
      setTotalPages(res.data.data.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load companies');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCompanies(page);
  }, [page, statusFilter]);

  const handleApprove = async () => {
    if (!approveTarget) return;
    try {
      await reviewCompanyApproval(approveTarget._id, { approvalStatus: 'approved' });
      setApproveTarget(null);
      loadCompanies(page);
    } catch (err) {
      setError(err.response?.data?.message || 'Approval failed');
      setApproveTarget(null);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setSubmitting(true);
    try {
      await reviewCompanyApproval(rejectTarget._id, {
        approvalStatus: 'rejected',
        rejectionReason
      });
      setRejectTarget(null);
      setRejectionReason('');
      loadCompanies(page);
    } catch (err) {
      setError(err.response?.data?.message || 'Rejection failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-content tracking-tight">Manage Scrapping Companies</h1>
          <p className="text-sm text-content-muted mt-1">
            Inspect registration numbers, RVSF licenses, and compliance documents to approve or reject partners.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <SearchBar
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onSearch={() => {
              setPage(1);
              loadCompanies(1);
            }}
            placeholder="Search company name, CIN, license, or city..."
            className="flex-1"
          />
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            placeholder="All Approval Statuses"
            options={[
              { value: 'pending', label: 'Pending' },
              { value: 'approved', label: 'Approved' },
              { value: 'rejected', label: 'Rejected' }
            ]}
            className="sm:w-52"
          />
          <Button
            variant="secondary"
            onClick={() => {
              setPage(1);
              loadCompanies(1);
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
        ) : companies.length === 0 ? (
          <EmptyState title="No scrapping companies found" icon={Building2} />
        ) : (
          <Card>
            <Table
              headers={['Company', 'License & CIN', 'Location', 'Docs', 'Status', 'Actions']}
              data={companies}
              renderRow={(c) => (
                <tr key={c._id} className="hover:bg-surface-hover transition-colors">
                  <td className="px-6 py-4 text-sm">
                    <p className="font-bold text-content">{c.companyName}</p>
                    <p className="text-xs text-content-muted">
                      Rep: {c.user?.name} ({c.user?.email})
                    </p>
                  </td>
                  <td className="px-6 py-4 text-xs font-mono text-content-secondary">
                    <p>RVSF: {c.licenseNumber}</p>
                    <p className="text-content-muted">CIN: {c.registrationNumber}</p>
                  </td>
                  <td className="px-6 py-4 text-xs text-content-secondary">
                    <p>{c.city}</p>
                    <p className="text-content-muted">{c.contactPhone}</p>
                  </td>
                  <td className="px-6 py-4">
                    <Button size="sm" variant="outline" onClick={() => setInspectCompany(c)} className="gap-1">
                      <FileText size={13} /> Inspect ({c.documents?.length || 0})
                    </Button>
                  </td>
                  <td className="px-6 py-4">
                    <Badge variant={STATUS_BADGE_MAP[c.approvalStatus] || 'warning'}>
                      {humanizeLabel(c.approvalStatus)}
                    </Badge>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {c.approvalStatus !== 'approved' && (
                        <Button size="sm" variant="success" onClick={() => setApproveTarget(c)} className="gap-1">
                          <CheckCircle2 size={14} /> Approve
                        </Button>
                      )}
                      {c.approvalStatus !== 'rejected' && (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => {
                            setRejectTarget(c);
                            setRejectionReason('');
                          }}
                          className="gap-1"
                        >
                          <XCircle size={14} /> Reject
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

      {/* Inspect Documents Modal */}
      <Modal
        isOpen={Boolean(inspectCompany)}
        onClose={() => setInspectCompany(null)}
        title={inspectCompany ? `Inspect — ${inspectCompany.companyName}` : 'Company Details'}
      >
        {inspectCompany && (
          <div className="space-y-4 text-xs">
            <div className="bg-surface-muted border border-edge rounded-lg p-3 space-y-1 text-content">
              <p><span className="text-content-muted">Address:</span> {inspectCompany.address}, {inspectCompany.city}</p>
              <p><span className="text-content-muted">Service Areas:</span> {(inspectCompany.serviceAreas || []).join(', ') || '—'}</p>
              {inspectCompany.rejectionReason && (
                <p className="[color:var(--danger-text)]">Rejection Reason: {inspectCompany.rejectionReason}</p>
              )}
            </div>
            <h4 className="font-bold text-sm text-content">Submitted Compliance Documents</h4>
            {inspectCompany.documents?.length ? (
              <div className="space-y-2">
                {inspectCompany.documents.map((doc) => (
                  <a
                    key={doc._id}
                    href={getFileUrl(doc.fileUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between p-3 rounded-lg bg-surface-muted border border-edge-input hover:border-[var(--accent-primary)]"
                  >
                    <div>
                      <p className="font-semibold text-content">{doc.fileName}</p>
                      <p className="text-content-muted">{humanizeLabel(doc.docType)}</p>
                    </div>
                    <ExternalLink size={15} className="text-accent-text" />
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-content-muted">No compliance files uploaded by this company yet.</p>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(approveTarget)}
        variant="success"
        title="Approve Scrapping Company"
        message={`Approve ${approveTarget?.companyName} (${approveTarget?.licenseNumber}) to access the Scrap X marketplace and bid on vehicles?`}
        confirmText="Approve Company"
        onConfirm={handleApprove}
        onCancel={() => setApproveTarget(null)}
      />

      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Reject ${rejectTarget?.companyName || 'Company'}`}
      >
        <form onSubmit={handleReject} className="space-y-4">
          <Textarea
            label="Rejection Reason"
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="Specify missing documents or invalid license details..."
            required
          />
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" disabled={submitting}>
              {submitting ? 'Rejecting...' : 'Confirm Rejection'}
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default AdminCompanies;
