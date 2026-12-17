import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Input from '../components/Input';
import Select from '../components/Select';
import Button from '../components/Button';
import Badge from '../components/Badge';
import ThemeSwitcher from '../components/ThemeSwitcher';
import { Upload, FileText, ExternalLink, Palette } from 'lucide-react';
import {
  getMyCompanyProfile,
  upsertMyCompanyProfile,
  uploadCompanyDocument
} from '../services/companyService';
import { formatDate, getFileUrl, humanizeLabel, STATUS_BADGE_MAP } from '../utils/formatters';

const Profile = () => {
  const { user, updateProfile, refreshUser } = useAuth();

  const [personalForm, setPersonalForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || ''
  });
  const [personalMsg, setPersonalMsg] = useState('');
  const [personalErr, setPersonalErr] = useState('');
  const [savingPersonal, setSavingPersonal] = useState(false);

  // Company profile states (only for role === 'company')
  const [companyProfile, setCompanyProfile] = useState(null);
  const [companyForm, setCompanyForm] = useState({
    companyName: '',
    registrationNumber: '',
    licenseNumber: '',
    address: '',
    city: '',
    contactPhone: '',
    serviceAreas: ''
  });
  const [companyMsg, setCompanyMsg] = useState('');
  const [companyErr, setCompanyErr] = useState('');
  const [savingCompany, setSavingCompany] = useState(false);

  const [docType, setDocType] = useState('rvsf_license');
  const [docFile, setDocFile] = useState(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  useEffect(() => {
    setPersonalForm({
      name: user?.name || '',
      phone: user?.phone || '',
      address: user?.address || ''
    });

    if (user?.role === 'company') {
      getMyCompanyProfile()
        .then((res) => {
          const p = res.data.data;
          setCompanyProfile(p);
          setCompanyForm({
            companyName: p.companyName || '',
            registrationNumber: p.registrationNumber || '',
            licenseNumber: p.licenseNumber || '',
            address: p.address || '',
            city: p.city || '',
            contactPhone: p.contactPhone || '',
            serviceAreas: (p.serviceAreas || []).join(', ')
          });
        })
        .catch(() => {});
    }
  }, [user?._id]);

  const handlePersonalSubmit = async (e) => {
    e.preventDefault();
    setSavingPersonal(true);
    setPersonalMsg('');
    setPersonalErr('');
    const result = await updateProfile(personalForm);
    setSavingPersonal(false);
    if (result.success) {
      setPersonalMsg('Profile updated successfully.');
    } else {
      setPersonalErr(result.message);
    }
  };

  const handleCompanySubmit = async (e) => {
    e.preventDefault();
    setSavingCompany(true);
    setCompanyMsg('');
    setCompanyErr('');
    try {
      const res = await upsertMyCompanyProfile(companyForm);
      setCompanyProfile(res.data.data);
      await refreshUser();
      setCompanyMsg('Company profile saved.');
    } catch (error) {
      setCompanyErr(error.response?.data?.message || 'Failed to save company profile');
    } finally {
      setSavingCompany(false);
    }
  };

  const handleDocUpload = async (e) => {
    e.preventDefault();
    if (!docFile) return;
    setUploadingDoc(true);
    setCompanyErr('');
    setCompanyMsg('');
    try {
      const fd = new FormData();
      fd.append('docType', docType);
      fd.append('document', docFile);
      const res = await uploadCompanyDocument(fd);
      setCompanyProfile(res.data.data);
      setDocFile(null);
      setCompanyMsg('Compliance document uploaded.');
    } catch (error) {
      setCompanyErr(error.response?.data?.message || 'Document upload failed');
    } finally {
      setUploadingDoc(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl mx-auto">
        <div>
          <h1 className="text-3xl font-extrabold text-content tracking-tight">My Account & Settings</h1>
          <p className="text-sm text-content-muted mt-1">
            Manage your personal profile, appearance theme, and role-specific credentials.
          </p>
        </div>

        {/* Dedicated Theme Settings Card */}
        <Card
          title={
            <span className="inline-flex items-center gap-2">
              <Palette size={18} className="text-accent-text" />
              Theme Settings
            </span>
          }
          subtitle="Choose your preferred visual theme. Changes apply instantaneously across every page and persist across sessions."
        >
          <ThemeSwitcher variant="grid" />
        </Card>

        <Card title="Account Profile" subtitle={`Registered on ${formatDate(user?.createdAt)}`}>
          <form onSubmit={handlePersonalSubmit} className="space-y-4">
            <div className="flex items-center justify-between bg-surface-muted border border-edge rounded-lg p-4">
              <div className="flex items-center space-x-4">
                <div className="h-14 w-14 rounded-full theme-accent-box flex items-center justify-center text-xl font-bold">
                  {user?.name ? user.name[0].toUpperCase() : 'U'}
                </div>
                <div>
                  <h3 className="text-base font-bold text-content">{user?.name}</h3>
                  <p className="text-xs text-content-muted">{user?.email}</p>
                </div>
              </div>
              <Badge variant={user?.role === 'admin' ? 'danger' : user?.role === 'company' ? 'warning' : 'primary'}>
                {user?.role === 'user' ? 'Client' : humanizeLabel(user?.role)}
              </Badge>
            </div>

            {personalMsg && (
              <div className="theme-alert-success text-xs px-4 py-2.5 rounded-lg">
                {personalMsg}
              </div>
            )}
            {personalErr && (
              <div className="theme-alert-danger text-xs px-4 py-2.5 rounded-lg">
                {personalErr}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                value={personalForm.name}
                onChange={(e) => setPersonalForm({ ...personalForm, name: e.target.value })}
                required
              />
              <Input
                label="Phone Number"
                value={personalForm.phone}
                onChange={(e) => setPersonalForm({ ...personalForm, phone: e.target.value })}
              />
            </div>

            <Input
              label="Address"
              value={personalForm.address}
              onChange={(e) => setPersonalForm({ ...personalForm, address: e.target.value })}
            />

            <div className="flex justify-end">
              <Button type="submit" disabled={savingPersonal}>
                {savingPersonal ? 'Saving...' : 'Save Account Details'}
              </Button>
            </div>
          </form>
        </Card>

        {user?.role === 'company' && (
          <Card
            title="Scrapping Company Credentials & Compliance"
            subtitle="Administrators review these details and documents to approve marketplace access."
          >
            <div className="space-y-6">
              {companyProfile && (
                <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-muted border border-edge rounded-lg p-4">
                  <div>
                    <p className="text-xs text-content-muted uppercase tracking-wider">Verification Status</p>
                    <p className="text-sm font-semibold text-content mt-0.5">
                      {companyProfile.companyName} ({companyProfile.licenseNumber})
                    </p>
                    {companyProfile.rejectionReason && (
                      <p className="text-xs [color:var(--danger-text)] mt-1">
                        Reason: {companyProfile.rejectionReason}
                      </p>
                    )}
                  </div>
                  <Badge variant={STATUS_BADGE_MAP[companyProfile.approvalStatus] || 'warning'}>
                    {humanizeLabel(companyProfile.approvalStatus)}
                  </Badge>
                </div>
              )}

              {companyMsg && (
                <div className="theme-alert-success text-xs px-4 py-2.5 rounded-lg">
                  {companyMsg}
                </div>
              )}
              {companyErr && (
                <div className="theme-alert-danger text-xs px-4 py-2.5 rounded-lg">
                  {companyErr}
                </div>
              )}

              <form onSubmit={handleCompanySubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Company Name"
                    value={companyForm.companyName}
                    onChange={(e) => setCompanyForm({ ...companyForm, companyName: e.target.value })}
                    required
                  />
                  <Input
                    label="Registration Number"
                    value={companyForm.registrationNumber}
                    onChange={(e) => setCompanyForm({ ...companyForm, registrationNumber: e.target.value })}
                    required
                  />
                  <Input
                    label="RVSF License Number"
                    value={companyForm.licenseNumber}
                    onChange={(e) => setCompanyForm({ ...companyForm, licenseNumber: e.target.value })}
                    required
                  />
                  <Input
                    label="City"
                    value={companyForm.city}
                    onChange={(e) => setCompanyForm({ ...companyForm, city: e.target.value })}
                    required
                  />
                  <Input
                    label="Contact Phone"
                    value={companyForm.contactPhone}
                    onChange={(e) => setCompanyForm({ ...companyForm, contactPhone: e.target.value })}
                    required
                  />
                  <Input
                    label="Service Areas (comma-separated)"
                    value={companyForm.serviceAreas}
                    onChange={(e) => setCompanyForm({ ...companyForm, serviceAreas: e.target.value })}
                    placeholder="Bengaluru, Mysuru"
                  />
                </div>
                <Input
                  label="Yard / Facility Address"
                  value={companyForm.address}
                  onChange={(e) => setCompanyForm({ ...companyForm, address: e.target.value })}
                  required
                />
                <div className="flex justify-end">
                  <Button type="submit" disabled={savingCompany}>
                    {savingCompany ? 'Saving...' : 'Update Company Details'}
                  </Button>
                </div>
              </form>

              <div className="border-t border-edge pt-5 space-y-4">
                <h4 className="text-sm font-bold text-content">Compliance Documents</h4>
                <form onSubmit={handleDocUpload} className="flex flex-col sm:flex-row gap-3 items-end">
                  <Select
                    label="Document Type"
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    options={[
                      { value: 'rvsf_license', label: 'RVSF Scrapping License' },
                      { value: 'business_registration', label: 'Business Registration' },
                      { value: 'pollution_clearance', label: 'Pollution Control Clearance' },
                      { value: 'other', label: 'Other Compliance Doc' }
                    ]}
                    className="sm:w-56"
                  />
                  <div className="flex-1 w-full">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-content-muted mb-1.5">
                      File (PDF / Image)
                    </label>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp"
                      onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                      className="w-full text-xs text-content-secondary file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-[var(--btn-secondary-bg)] file:text-[var(--btn-secondary-text)] hover:file:bg-[var(--btn-secondary-hover)]"
                    />
                  </div>
                  <Button type="submit" size="md" disabled={!docFile || uploadingDoc} className="shrink-0 gap-1.5">
                    <Upload size={15} />
                    {uploadingDoc ? 'Uploading...' : 'Upload'}
                  </Button>
                </form>

                {companyProfile?.documents?.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {companyProfile.documents.map((doc) => (
                      <a
                        key={doc._id}
                        href={getFileUrl(doc.fileUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between p-3 rounded-lg bg-surface-muted border border-edge-input hover:border-[var(--accent-primary)] text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText size={16} className="text-accent-text shrink-0" />
                          <div className="truncate">
                            <p className="font-semibold text-content truncate">{doc.fileName}</p>
                            <p className="text-[11px] text-content-muted">{humanizeLabel(doc.docType)}</p>
                          </div>
                        </div>
                        <ExternalLink size={14} className="text-content-muted shrink-0" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Profile;
