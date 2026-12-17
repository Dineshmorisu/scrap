// Shared formatting helpers and uniform status/stage lookup tables

export const getDashboardPath = (role) => {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'company') return '/company/dashboard';
  return '/dashboard';
};

export const formatCurrency = (amount) => {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(num);
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const humanizeLabel = (value) => {
  if (!value) return '—';
  return String(value)
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
};

export const STATUS_BADGE_MAP = {
  active: 'primary',
  listed: 'info',
  in_scrapping: 'warning',
  scrapped: 'success',
  open: 'info',
  offer_accepted: 'primary',
  in_progress: 'warning',
  completed: 'success',
  cancelled: 'secondary',
  pending: 'warning',
  approved: 'success',
  accepted: 'success',
  rejected: 'danger',
  withdrawn: 'secondary',
  issued: 'success',
  claimed: 'primary',
  revoked: 'danger',
  submitted: 'info',
  under_review: 'warning',
  paid: 'success'
};

export const SCRAP_STAGES = [
  { key: 'document_verification', label: 'Document Verification', description: 'RC book & KYC validation' },
  { key: 'pickup_scheduled', label: 'Pickup Scheduled', description: 'Tow / recovery carrier dispatch' },
  { key: 'vehicle_inspection', label: 'Vehicle Inspection', description: 'Physical chassis & odometer check' },
  { key: 'depollution', label: 'Depollution', description: 'Safe battery, fuel & fluid removal' },
  { key: 'dismantling', label: 'Dismantling', description: 'Parts recovery & shell shredding' },
  { key: 'certificate_generated', label: 'Certificate Generated', description: 'CoD digitally signed & issued' }
];

export const getFileUrl = (relativeUrl) => {
  if (!relativeUrl) return '#';
  if (relativeUrl.startsWith('http')) return relativeUrl;
  const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  const serverOrigin = apiBase.replace(/\/api\/?$/, '');
  return `${serverOrigin}${relativeUrl}`;
};
