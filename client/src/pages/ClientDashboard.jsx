import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Input from '../components/Input';
import Select from '../components/Select';
import Loader from '../components/Loader';
import { Car, ClipboardList, Activity, Award, Calculator, ArrowRight } from 'lucide-react';
import { getVehicles } from '../services/vehicleService';
import { getScrapRequests } from '../services/scrapRequestService';
import { getScrapJobs } from '../services/scrapJobService';
import { getCertificates } from '../services/certificateService';
import { calculateValuation } from '../services/valuationService';
import { formatCurrency, humanizeLabel, STATUS_BADGE_MAP } from '../utils/formatters';

const ClientDashboard = () => {
  const { user } = useAuth();
  const socketCtx = useSocket();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ vehicles: 0, openRequests: 0, activeJobs: 0, certificates: 0 });
  const [recentRequests, setRecentRequests] = useState([]);
  const [activeJobs, setActiveJobs] = useState([]);

  // Shared Valuation Estimator state
  const [calcInput, setCalcInput] = useState({
    vehicleType: 'hatchback',
    fuelType: 'petrol',
    condition: 'running',
    weightKg: 950,
    year: 2010
  });
  const [calcResult, setCalcResult] = useState(null);
  const [calculating, setCalculating] = useState(false);

  const loadOverview = async () => {
    setLoading(true);
    try {
      const [vehRes, reqRes, jobRes, certRes] = await Promise.all([
        getVehicles({ limit: 5 }),
        getScrapRequests({ limit: 5 }),
        getScrapJobs({ limit: 5 }),
        getCertificates({ limit: 5 })
      ]);

      const requests = reqRes.data.data.items || [];
      const jobs = jobRes.data.data.items || [];

      setStats({
        vehicles: vehRes.data.data.total || 0,
        openRequests: requests.filter((r) => r.status === 'open').length,
        activeJobs: jobs.filter((j) => j.currentStage !== 'certificate_generated').length,
        certificates: certRes.data.data.total || 0
      });
      setRecentRequests(requests);
      setActiveJobs(jobs);
    } catch (error) {
      // Handled gracefully
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, [socketCtx?.lastEvent?.ts]);

  const handleCalculate = async (e) => {
    e.preventDefault();
    setCalculating(true);
    try {
      const res = await calculateValuation(calcInput);
      setCalcResult(res.data.data);
    } catch (error) {
      // Handled gracefully
    } finally {
      setCalculating(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="py-20">
          <Loader />
        </div>
      </DashboardLayout>
    );
  }

  const statCards = [
    { label: 'Registered Vehicles', value: stats.vehicles, icon: Car, link: '/vehicles', color: 'text-accent-text' },
    { label: 'Open Scrap Requests', value: stats.openRequests, icon: ClipboardList, link: '/scrap-requests', color: '[color:var(--info-text)]' },
    { label: 'Active Scrapping Jobs', value: stats.activeJobs, icon: Activity, link: '/tracking', color: '[color:var(--warning-text)]' },
    { label: 'Certificates (CoD)', value: stats.certificates, icon: Award, link: '/certificates', color: '[color:var(--success-text)]' }
  ];

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-content tracking-tight">
              Welcome, {user?.name}
            </h1>
            <p className="text-sm text-content-muted mt-1">
              Manage your vehicles, compare verified scrapping offers, track progress, and claim payouts.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/vehicles">
              <Button variant="outline" size="sm">Add Vehicle</Button>
            </Link>
            <Link to="/scrap-requests">
              <Button size="sm">Create Scrap Request</Button>
            </Link>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {statCards.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.label} to={item.link}>
                <Card className="hover:border-[var(--accent-primary)] transition-colors h-full">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-content-muted">
                        {item.label}
                      </p>
                      <p className="text-3xl font-extrabold text-content mt-2">{item.value}</p>
                    </div>
                    <div className={`p-3 rounded-xl bg-surface-muted border border-edge ${item.color}`}>
                      <Icon size={22} />
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Scrap Requests & Jobs */}
          <div className="lg:col-span-2 space-y-6">
            <Card
              title="Recent Scrap Requests"
              subtitle="Track open listings and compare incoming company offers."
              footer={
                <Link to="/scrap-requests" className="text-xs font-semibold text-accent-text hover:underline inline-flex items-center gap-1">
                  Manage all requests <ArrowRight size={13} />
                </Link>
              }
            >
              {recentRequests.length === 0 ? (
                <p className="text-sm text-content-muted">No scrap requests yet. Register a vehicle and submit a request.</p>
              ) : (
                <div className="divide-y divide-[var(--border-color)]">
                  {recentRequests.map((req) => (
                    <div key={req._id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-content">
                          {req.vehicle?.make} {req.vehicle?.model} ({req.vehicle?.registrationNumber})
                        </p>
                        <p className="text-xs text-content-muted">
                          Formula Est: {formatCurrency(req.estimatedValue)} • Offers received: {req.offerCount || 0}
                        </p>
                      </div>
                      <Badge variant={STATUS_BADGE_MAP[req.status] || 'info'}>
                        {humanizeLabel(req.status)}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card
              title="Active & Recent Scrapping Jobs"
              subtitle="Real-time stage status updated by your selected RVSF partner."
              footer={
                <Link to="/tracking" className="text-xs font-semibold text-accent-text hover:underline inline-flex items-center gap-1">
                  Open live job tracker <ArrowRight size={13} />
                </Link>
              }
            >
              {activeJobs.length === 0 ? (
                <p className="text-sm text-content-muted">No scrapping jobs started yet.</p>
              ) : (
                <div className="divide-y divide-[var(--border-color)]">
                  {activeJobs.map((job) => (
                    <div key={job._id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-content">
                          {job.vehicle?.registrationNumber} — {job.companyProfile?.companyName}
                        </p>
                        <p className="text-xs text-content-muted">
                          Agreed Payout: {formatCurrency(job.offer?.offeredAmount)}
                        </p>
                      </div>
                      <Badge variant={job.currentStage === 'certificate_generated' ? 'success' : 'warning'}>
                        {humanizeLabel(job.currentStage)}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Interactive Shared Valuation Calculator */}
          <Card
            title="Shared Valuation Estimator"
            subtitle="Preview scrap value & road-tax rebate using active Admin rules."
          >
            <form onSubmit={handleCalculate} className="space-y-3">
              <Select
                label="Vehicle Type"
                value={calcInput.vehicleType}
                onChange={(e) => setCalcInput({ ...calcInput, vehicleType: e.target.value })}
                options={[
                  { value: 'two_wheeler', label: 'Two Wheeler' },
                  { value: 'hatchback', label: 'Hatchback' },
                  { value: 'sedan', label: 'Sedan' },
                  { value: 'suv', label: 'SUV' },
                  { value: 'commercial', label: 'Commercial' },
                  { value: 'other', label: 'Other' }
                ]}
              />
              <div className="grid grid-cols-2 gap-3">
                <Select
                  label="Fuel"
                  value={calcInput.fuelType}
                  onChange={(e) => setCalcInput({ ...calcInput, fuelType: e.target.value })}
                  options={[
                    { value: 'petrol', label: 'Petrol' },
                    { value: 'diesel', label: 'Diesel' },
                    { value: 'cng', label: 'CNG' },
                    { value: 'electric', label: 'Electric' },
                    { value: 'hybrid', label: 'Hybrid' }
                  ]}
                />
                <Select
                  label="Condition"
                  value={calcInput.condition}
                  onChange={(e) => setCalcInput({ ...calcInput, condition: e.target.value })}
                  options={[
                    { value: 'running', label: 'Running' },
                    { value: 'non_running', label: 'Non-Running' },
                    { value: 'accident_damaged', label: 'Accident Damaged' },
                    { value: 'rusted_scrap', label: 'Rusted Scrap' }
                  ]}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Weight (kg)"
                  type="number"
                  min={50}
                  value={calcInput.weightKg}
                  onChange={(e) => setCalcInput({ ...calcInput, weightKg: Number(e.target.value) })}
                />
                <Input
                  label="Model Year"
                  type="number"
                  min={1970}
                  max={2027}
                  value={calcInput.year}
                  onChange={(e) => setCalcInput({ ...calcInput, year: Number(e.target.value) })}
                />
              </div>
              <Button type="submit" className="w-full gap-1.5" disabled={calculating}>
                <Calculator size={15} />
                {calculating ? 'Calculating...' : 'Estimate Scrap Value'}
              </Button>
            </form>

            {calcResult && (
              <div className="mt-4 pt-4 border-t border-edge space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-content-muted">Formula Scrap Estimate</span>
                  <span className="text-base font-extrabold [color:var(--success-text)]">
                    {formatCurrency(calcResult.formulaValuation)}
                  </span>
                </div>
                <div className="flex justify-between text-content-muted">
                  <span>Est. Road-Tax Rebate ({calcResult.roadTaxRebatePercent}%)</span>
                  <span className="text-content font-semibold">
                    {formatCurrency(calcResult.estimatedRoadTaxRebate)}
                  </span>
                </div>
                <div className="flex justify-between text-content-muted">
                  <span>Allowed Company Bid Range</span>
                  <span className="text-content">
                    {formatCurrency(calcResult.minAllowedOffer)} – {formatCurrency(calcResult.maxAllowedOffer)}
                  </span>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ClientDashboard;
