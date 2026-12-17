import React, { useState, useEffect } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Input from '../components/Input';
import Select from '../components/Select';
import SearchBar from '../components/SearchBar';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { Car, Plus, FileText, Trash2, Edit2, Upload, ExternalLink } from 'lucide-react';
import {
  getVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle,
  uploadVehicleDocument,
  deleteVehicleDocument
} from '../services/vehicleService';
import { getFileUrl, humanizeLabel, STATUS_BADGE_MAP } from '../utils/formatters';

const INITIAL_VEHICLE_FORM = {
  registrationNumber: '',
  make: '',
  model: '',
  year: 2012,
  vehicleType: 'hatchback',
  fuelType: 'petrol',
  chassisNumber: '',
  engineNumber: '',
  weightKg: 950,
  mileageKm: 85000,
  condition: 'running'
};

const Vehicles = () => {
  const [vehicles, setVehicles] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create/Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [formData, setFormData] = useState(INITIAL_VEHICLE_FORM);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Documents Modal
  const [docsVehicle, setDocsVehicle] = useState(null);
  const [docType, setDocType] = useState('rc_book');
  const [docFile, setDocFile] = useState(null);
  const [docError, setDocError] = useState('');
  const [uploadingDoc, setUploadingDoc] = useState(false);

  // Delete Confirm
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadVehicles = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await getVehicles({
        page: targetPage,
        limit: 8,
        search: search || undefined,
        status: statusFilter || undefined
      });
      setVehicles(res.data.data.items || []);
      setTotalPages(res.data.data.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load vehicles');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVehicles(page);
  }, [page, statusFilter]);

  const openCreateModal = () => {
    setEditingVehicle(null);
    setFormData(INITIAL_VEHICLE_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (veh) => {
    setEditingVehicle(veh);
    setFormData({
      registrationNumber: veh.registrationNumber,
      make: veh.make,
      model: veh.model,
      year: veh.year,
      vehicleType: veh.vehicleType,
      fuelType: veh.fuelType,
      chassisNumber: veh.chassisNumber,
      engineNumber: veh.engineNumber || '',
      weightKg: veh.weightKg,
      mileageKm: veh.mileageKm || 0,
      condition: veh.condition
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSaveVehicle = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');
    try {
      if (editingVehicle) {
        await updateVehicle(editingVehicle._id, formData);
      } else {
        await createVehicle(formData);
      }
      setModalOpen(false);
      loadVehicles(page);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Could not save vehicle');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteVehicle(deleteTarget._id);
      setDeleteTarget(null);
      loadVehicles(page);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete vehicle');
      setDeleteTarget(null);
    }
  };

  const handleDocUpload = async (e) => {
    e.preventDefault();
    if (!docFile || !docsVehicle) return;
    setUploadingDoc(true);
    setDocError('');
    try {
      const fd = new FormData();
      fd.append('docType', docType);
      fd.append('document', docFile);
      const res = await uploadVehicleDocument(docsVehicle._id, fd);
      setDocsVehicle(res.data.data);
      setDocFile(null);
      loadVehicles(page);
    } catch (err) {
      setDocError(err.response?.data?.message || 'Document upload failed');
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDocDelete = async (docId) => {
    if (!docsVehicle) return;
    try {
      const res = await deleteVehicleDocument(docsVehicle._id, docId);
      setDocsVehicle(res.data.data);
      loadVehicles(page);
    } catch (err) {
      setDocError(err.response?.data?.message || 'Could not remove document');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-content tracking-tight">My Vehicles</h1>
            <p className="text-sm text-content-muted mt-1">Register your vehicles and upload RC, insurance, and ID documents.</p>
          </div>
          <Button onClick={openCreateModal} className="gap-1.5">
            <Plus size={16} />
            Register Vehicle
          </Button>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <SearchBar
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onSearch={() => {
              setPage(1);
              loadVehicles(1);
            }}
            placeholder="Search registration, make, model, or chassis..."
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
              { value: 'active', label: 'Active' },
              { value: 'listed', label: 'Listed' },
              { value: 'in_scrapping', label: 'In Scrapping' },
              { value: 'scrapped', label: 'Scrapped' }
            ]}
            className="sm:w-48"
          />
          <Button
            variant="secondary"
            onClick={() => {
              setPage(1);
              loadVehicles(1);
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
        ) : vehicles.length === 0 ? (
          <EmptyState
            title="No vehicles registered"
            description="Add a vehicle with its registration number, kerb weight, and condition to request scrap offers."
            actionText="Register Vehicle"
            onAction={openCreateModal}
            icon={Car}
          />
        ) : (
          <Card>
            <Table
              headers={['Registration', 'Vehicle', 'Specs', 'Weight & Condition', 'Docs', 'Status', 'Actions']}
              data={vehicles}
              renderRow={(veh) => (
                <tr key={veh._id} className="hover:bg-surface-hover transition-colors">
                  <td className="px-6 py-4 text-sm font-mono font-bold text-accent-text">
                    {veh.registrationNumber}
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <p className="font-semibold text-content">
                      {veh.make} {veh.model}
                    </p>
                    <p className="text-xs text-content-muted">Year: {veh.year} • VIN: {veh.chassisNumber}</p>
                  </td>
                  <td className="px-6 py-4 text-xs text-content-secondary">
                    <p>{humanizeLabel(veh.vehicleType)}</p>
                    <p className="text-content-muted">{humanizeLabel(veh.fuelType)}</p>
                  </td>
                  <td className="px-6 py-4 text-xs text-content-secondary">
                    <p className="font-semibold">{veh.weightKg} kg</p>
                    <p className="text-content-muted">{humanizeLabel(veh.condition)}</p>
                  </td>
                  <td className="px-6 py-4 text-xs">
                    <Button size="sm" variant="outline" onClick={() => setDocsVehicle(veh)} className="gap-1">
                      <FileText size={13} />
                      {veh.documents?.length || 0} Docs
                    </Button>
                  </td>
                  <td className="px-6 py-4">
                    <Badge variant={STATUS_BADGE_MAP[veh.status] || 'primary'}>
                      {humanizeLabel(veh.status)}
                    </Badge>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {!['in_scrapping', 'scrapped'].includes(veh.status) && (
                        <button
                          onClick={() => openEditModal(veh)}
                          className="p-1.5 text-content-muted hover:text-accent-text rounded hover:bg-surface-hover"
                          title="Edit Vehicle"
                        >
                          <Edit2 size={15} />
                        </button>
                      )}
                      {veh.status === 'active' && (
                        <button
                          onClick={() => setDeleteTarget(veh)}
                          className="p-1.5 text-content-muted hover:[color:var(--danger-text)] rounded hover:bg-surface-hover"
                          title="Delete Vehicle"
                        >
                          <Trash2 size={15} />
                        </button>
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

      {/* Create / Edit Vehicle Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingVehicle ? 'Edit Vehicle Details' : 'Register New Vehicle'}
        size="lg"
      >
        <form onSubmit={handleSaveVehicle} className="space-y-4">
          {formError && (
            <div className="theme-alert-danger text-xs px-4 py-2.5 rounded-lg">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Registration Number"
              value={formData.registrationNumber}
              onChange={(e) => setFormData({ ...formData, registrationNumber: e.target.value })}
              placeholder="KA03MN4521"
              required
            />
            <Input
              label="Chassis / VIN Number"
              value={formData.chassisNumber}
              onChange={(e) => setFormData({ ...formData, chassisNumber: e.target.value })}
              placeholder="MA3EJKD1S00192837"
              required
            />
            <Input
              label="Make"
              value={formData.make}
              onChange={(e) => setFormData({ ...formData, make: e.target.value })}
              placeholder="Maruti Suzuki"
              required
            />
            <Input
              label="Model"
              value={formData.model}
              onChange={(e) => setFormData({ ...formData, model: e.target.value })}
              placeholder="Swift VXi"
              required
            />
            <Input
              label="Manufacturing Year"
              type="number"
              min={1970}
              max={new Date().getFullYear() + 1}
              value={formData.year}
              onChange={(e) => setFormData({ ...formData, year: Number(e.target.value) })}
              required
            />
            <Input
              label="Engine Number"
              value={formData.engineNumber}
              onChange={(e) => setFormData({ ...formData, engineNumber: e.target.value })}
              placeholder="K12MN1049281"
            />
            <Select
              label="Vehicle Type"
              value={formData.vehicleType}
              onChange={(e) => setFormData({ ...formData, vehicleType: e.target.value })}
              options={[
                { value: 'two_wheeler', label: 'Two Wheeler' },
                { value: 'hatchback', label: 'Hatchback' },
                { value: 'sedan', label: 'Sedan' },
                { value: 'suv', label: 'SUV' },
                { value: 'commercial', label: 'Commercial' },
                { value: 'other', label: 'Other' }
              ]}
              required
            />
            <Select
              label="Fuel Type"
              value={formData.fuelType}
              onChange={(e) => setFormData({ ...formData, fuelType: e.target.value })}
              options={[
                { value: 'petrol', label: 'Petrol' },
                { value: 'diesel', label: 'Diesel' },
                { value: 'cng', label: 'CNG' },
                { value: 'electric', label: 'Electric' },
                { value: 'hybrid', label: 'Hybrid' }
              ]}
              required
            />
            <Input
              label="Kerb Weight (kg)"
              type="number"
              min={50}
              value={formData.weightKg}
              onChange={(e) => setFormData({ ...formData, weightKg: Number(e.target.value) })}
              required
            />
            <Select
              label="Condition"
              value={formData.condition}
              onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
              options={[
                { value: 'running', label: 'Running' },
                { value: 'non_running', label: 'Non-Running' },
                { value: 'accident_damaged', label: 'Accident Damaged' },
                { value: 'rusted_scrap', label: 'Rusted Scrap' }
              ]}
              required
            />
          </div>

          <Input
            label="Odometer Mileage (km)"
            type="number"
            min={0}
            value={formData.mileageKm}
            onChange={(e) => setFormData({ ...formData, mileageKm: Number(e.target.value) })}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : editingVehicle ? 'Update Vehicle' : 'Register Vehicle'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Documents Modal */}
      <Modal
        isOpen={Boolean(docsVehicle)}
        onClose={() => {
          setDocsVehicle(null);
          setDocError('');
        }}
        title={docsVehicle ? `Documents — ${docsVehicle.registrationNumber}` : 'Vehicle Documents'}
        size="lg"
      >
        <div className="space-y-5">
          {docError && (
            <div className="theme-alert-danger text-xs px-4 py-2.5 rounded-lg">
              {docError}
            </div>
          )}

          <form onSubmit={handleDocUpload} className="flex flex-col sm:flex-row gap-3 items-end bg-surface-muted p-4 rounded-xl border border-edge">
            <Select
              label="Document Type"
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              options={[
                { value: 'rc_book', label: 'RC Book' },
                { value: 'insurance', label: 'Insurance Copy' },
                { value: 'id_proof', label: 'Owner ID Proof' },
                { value: 'puc', label: 'PUC Certificate' },
                { value: 'other', label: 'Other' }
              ]}
              className="sm:w-44"
            />
            <div className="flex-1 w-full">
              <label className="block text-xs font-semibold uppercase tracking-wider text-content-muted mb-1.5">
                File (PDF / JPG / PNG, max 5MB)
              </label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-content-secondary file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-[var(--btn-secondary-bg)] file:text-[var(--btn-secondary-text)] hover:file:bg-[var(--btn-secondary-hover)]"
              />
            </div>
            <Button type="submit" size="md" disabled={!docFile || uploadingDoc} className="gap-1.5 shrink-0">
              <Upload size={15} />
              {uploadingDoc ? 'Uploading...' : 'Upload'}
            </Button>
          </form>

          {docsVehicle?.documents?.length ? (
            <div className="space-y-2">
              {docsVehicle.documents.map((doc) => (
                <div
                  key={doc._id}
                  className="flex items-center justify-between p-3 rounded-lg bg-surface-muted border border-edge-input"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText size={18} className="text-accent-text shrink-0" />
                    <div className="truncate">
                      <p className="text-sm font-semibold text-content truncate">{doc.fileName}</p>
                      <p className="text-xs text-content-muted">{humanizeLabel(doc.docType)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={getFileUrl(doc.fileUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 text-accent-text hover:opacity-80"
                      title="Open Document"
                    >
                      <ExternalLink size={16} />
                    </a>
                    <button
                      onClick={() => handleDocDelete(doc._id)}
                      className="p-1.5 text-content-muted hover:[color:var(--danger-text)]"
                      title="Delete Document"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-content-muted text-center py-4">No documents uploaded for this vehicle yet.</p>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Vehicle"
        message={`Are you sure you want to remove ${deleteTarget?.make} ${deleteTarget?.model} (${deleteTarget?.registrationNumber})?`}
        confirmText="Delete"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
};

export default Vehicles;
