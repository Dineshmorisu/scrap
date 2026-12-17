import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';
import SearchBar from '../components/SearchBar';
import Select from '../components/Select';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { Award, ExternalLink, Wallet } from 'lucide-react';
import { getCertificates } from '../services/certificateService';
import { formatCurrency, formatDate, humanizeLabel, STATUS_BADGE_MAP } from '../utils/formatters';

const Certificates = () => {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCertificates = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await getCertificates({
        page: targetPage,
        limit: 10,
        search: search || undefined,
        status: statusFilter || undefined
      });
      setItems(res.data.data.items || []);
      setTotalPages(res.data.data.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load certificates');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCertificates(page);
  }, [page, statusFilter]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-content tracking-tight">Certificates of Deposit (CoD)</h1>
          <p className="text-sm text-content-muted mt-1">
            Official verifiable scrapping certificates generated after vehicle dismantling.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <SearchBar
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onSearch={() => {
              setPage(1);
              loadCertificates(1);
            }}
            placeholder="Search CoD number, vehicle reg, or company..."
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
              { value: 'issued', label: 'Issued' },
              { value: 'claimed', label: 'Claimed' },
              { value: 'revoked', label: 'Revoked' }
            ]}
            className="sm:w-48"
          />
          <Button
            variant="secondary"
            onClick={() => {
              setPage(1);
              loadCertificates(1);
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
          <EmptyState
            title="No Certificates of Deposit yet"
            description="Certificates are issued automatically when a scrapping job completes the dismantling stage."
            icon={Award}
          />
        ) : (
          <Card>
            <Table
              headers={['Certificate No.', 'Vehicle', 'Scrapping Company', 'Agreed Value', 'Issued On', 'Status', 'Actions']}
              data={items}
              renderRow={(cert) => (
                <tr key={cert._id} className="hover:bg-surface-hover transition-colors">
                  <td className="px-6 py-4 text-sm font-mono font-bold [color:var(--success-text)]">
                    {cert.certificateNumber}
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <p className="font-semibold text-content">
                      {cert.vehicleSnapshot?.make} {cert.vehicleSnapshot?.model}
                    </p>
                    <p className="text-xs text-content-muted font-mono">{cert.vehicleSnapshot?.registrationNumber}</p>
                  </td>
                  <td className="px-6 py-4 text-xs text-content-secondary">
                    <p className="font-semibold">{cert.companySnapshot?.companyName}</p>
                    <p className="text-content-muted">{cert.companySnapshot?.licenseNumber}</p>
                  </td>
                  <td className="px-6 py-4 text-sm font-bold text-content">
                    {formatCurrency(cert.scrapValueAgreed)}
                  </td>
                  <td className="px-6 py-4 text-xs text-content-muted">{formatDate(cert.issuedAt)}</td>
                  <td className="px-6 py-4">
                    <Badge variant={STATUS_BADGE_MAP[cert.status] || 'success'}>
                      {humanizeLabel(cert.status)}
                    </Badge>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Link to={`/certificates/${cert._id}`}>
                        <Button size="sm" variant="outline" className="gap-1">
                          <ExternalLink size={13} />
                          View CoD
                        </Button>
                      </Link>
                      {user?.role === 'user' && cert.status === 'issued' && (
                        <Link to={`/claims?certificateId=${cert._id}`}>
                          <Button size="sm" variant="primary" className="gap-1">
                            <Wallet size={13} />
                            Claim
                          </Button>
                        </Link>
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
    </DashboardLayout>
  );
};

export default Certificates;
