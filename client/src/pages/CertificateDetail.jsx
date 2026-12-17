import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Loader from '../components/Loader';
import { Printer, ArrowLeft, ShieldCheck } from 'lucide-react';
import { getCertificateById } from '../services/certificateService';
import { formatCurrency, formatDate, humanizeLabel, STATUS_BADGE_MAP } from '../utils/formatters';

const CertificateDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [cert, setCert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    getCertificateById(id)
      .then((res) => setCert(res.data.data))
      .catch((err) => setError(err.response?.data?.message || 'Certificate not found'))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4 print:hidden">
          <Button variant="outline" size="sm" onClick={() => navigate(-1)} className="gap-1.5">
            <ArrowLeft size={15} /> Back
          </Button>
          {cert && (
            <Button size="sm" onClick={() => window.print()} className="gap-1.5">
              <Printer size={15} /> Print / Save PDF
            </Button>
          )}
        </div>

        {loading ? (
          <div className="py-20">
            <Loader />
          </div>
        ) : error ? (
          <div className="theme-alert-danger text-sm px-4 py-4 rounded-xl">
            {error}
          </div>
        ) : (
          <Card className="border-2 border-[var(--success-border)]">
            <div className="space-y-6">
              {/* Official Header */}
              <div className="border-b border-edge pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl theme-alert-success">
                    <ShieldCheck size={28} />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest [color:var(--success-text)]">
                      Scrap X Registered Vehicle Scrapping Facility
                    </p>
                    <h1 className="text-2xl font-extrabold text-content">Certificate of Deposit (CoD)</h1>
                  </div>
                </div>
                <div className="sm:text-right space-y-1">
                  <p className="font-mono text-lg font-extrabold [color:var(--success-text)]">{cert.certificateNumber}</p>
                  <Badge variant={STATUS_BADGE_MAP[cert.status] || 'success'}>
                    {humanizeLabel(cert.status)}
                  </Badge>
                </div>
              </div>

              {/* Meta Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-surface-muted border border-edge rounded-xl p-4 text-xs">
                <div>
                  <span className="text-content-muted block">Issued Date</span>
                  <span className="text-sm font-semibold text-content">{formatDate(cert.issuedAt)}</span>
                </div>
                <div>
                  <span className="text-content-muted block">Agreed Scrap Valuation</span>
                  <span className="text-sm font-extrabold [color:var(--success-text)]">
                    {formatCurrency(cert.scrapValueAgreed)}
                  </span>
                </div>
                <div>
                  <span className="text-content-muted block">Verification Hash</span>
                  <span className="font-mono text-xs font-semibold text-accent-text">{cert.verificationHash}</span>
                </div>
              </div>

              {/* Owner & Vehicle & Company Snapshots */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3 bg-surface-muted border border-edge rounded-xl p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-accent-text">
                    Scrapped Vehicle Details
                  </h3>
                  <div className="space-y-1.5 text-sm text-content">
                    <p><span className="text-content-muted">Registration No:</span> <strong className="font-mono">{cert.vehicleSnapshot?.registrationNumber}</strong></p>
                    <p><span className="text-content-muted">Make & Model:</span> {cert.vehicleSnapshot?.make} {cert.vehicleSnapshot?.model} ({cert.vehicleSnapshot?.year})</p>
                    <p><span className="text-content-muted">Type / Fuel:</span> {humanizeLabel(cert.vehicleSnapshot?.vehicleType)} / {humanizeLabel(cert.vehicleSnapshot?.fuelType)}</p>
                    <p><span className="text-content-muted">Chassis / VIN:</span> <span className="font-mono">{cert.vehicleSnapshot?.chassisNumber}</span></p>
                    <p><span className="text-content-muted">Engine No:</span> <span className="font-mono">{cert.vehicleSnapshot?.engineNumber || 'N/A'}</span></p>
                    <p><span className="text-content-muted">Kerb Weight:</span> {cert.vehicleSnapshot?.weightKg} kg</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2 bg-surface-muted border border-edge rounded-xl p-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-accent-text">Registered Owner</h3>
                    <p className="text-sm font-semibold text-content">{cert.owner?.name}</p>
                    <p className="text-xs text-content-muted">{cert.owner?.email} • {cert.owner?.phone}</p>
                    {cert.owner?.address && <p className="text-xs text-content-muted">{cert.owner.address}</p>}
                  </div>

                  <div className="space-y-2 bg-surface-muted border border-edge rounded-xl p-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider [color:var(--success-text)]">Issuing RVSF Facility</h3>
                    <p className="text-sm font-semibold text-content">{cert.companySnapshot?.companyName}</p>
                    <p className="text-xs text-content-secondary">License: {cert.companySnapshot?.licenseNumber}</p>
                    <p className="text-xs text-content-muted">
                      CIN: {cert.companySnapshot?.registrationNumber} • {cert.companySnapshot?.city}
                    </p>
                  </div>
                </div>
              </div>

              <p className="text-xs text-content-muted border-t border-edge pt-4 leading-relaxed">
                This Certificate of Deposit certifies that the vehicle identified above has undergone authorized
                depollution and dismantling at a Scrap X approved scrapping facility and is eligible for scrap-value
                payout and applicable road-tax rebate claims.
              </p>
            </div>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default CertificateDetail;
