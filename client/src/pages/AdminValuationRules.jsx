import React, { useState, useEffect } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import Input from '../components/Input';
import Loader from '../components/Loader';
import { SlidersHorizontal, Edit2 } from 'lucide-react';
import { getValuationRules, upsertValuationRule } from '../services/valuationService';
import { formatCurrency, humanizeLabel } from '../utils/formatters';

const AdminValuationRules = () => {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editingRule, setEditingRule] = useState(null);
  const [formData, setFormData] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadRules = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getValuationRules();
      setRules(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load valuation rules');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRules();
  }, []);

  const openEditModal = (rule) => {
    setEditingRule(rule);
    setFormData({
      baseScrapRatePerKg: rule.baseScrapRatePerKg,
      ageDepreciationPerYear: rule.ageDepreciationPerYear,
      maxAgeDepreciation: rule.maxAgeDepreciation,
      roadTaxRebatePercent: rule.roadTaxRebatePercent,
      minOfferVariancePercent: rule.minOfferVariancePercent,
      maxOfferVariancePercent: rule.maxOfferVariancePercent,
      conditionMultipliers: { ...rule.conditionMultipliers },
      fuelMultipliers: { ...rule.fuelMultipliers },
      isActive: rule.isActive
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editingRule || !formData) return;
    setSaving(true);
    setError('');
    try {
      await upsertValuationRule(editingRule.vehicleType, formData);
      setEditingRule(null);
      loadRules();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update valuation rule');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-content tracking-tight">Shared Vehicle Valuation Rules</h1>
          <p className="text-sm text-content-muted mt-1">
            Configure the shared pricing formula governing scrap estimates, bid bounds, and road-tax rebates.
          </p>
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
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {rules.map((rule) => (
              <Card
                key={rule._id}
                title={humanizeLabel(rule.vehicleType)}
                subtitle={`Base Rate: ${formatCurrency(rule.baseScrapRatePerKg)} / kg`}
                footer={
                  <div className="flex items-center justify-between">
                    <Badge variant={rule.isActive ? 'success' : 'secondary'}>
                      {rule.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                    <Button size="sm" variant="outline" onClick={() => openEditModal(rule)} className="gap-1.5">
                      <Edit2 size={14} /> Edit Rule
                    </Button>
                  </div>
                }
              >
                <div className="space-y-3 text-xs text-content-secondary">
                  <div className="flex justify-between">
                    <span className="text-content-muted">Road-Tax Rebate %</span>
                    <span className="font-bold [color:var(--success-text)]">{rule.roadTaxRebatePercent}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-content-muted">Age Depreciation</span>
                    <span>
                      {(rule.ageDepreciationPerYear * 100).toFixed(1)}%/yr (Max {(rule.maxAgeDepreciation * 100).toFixed(0)}%)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-content-muted">Offer Variance Bounds</span>
                    <span>
                      {rule.minOfferVariancePercent}% to +{rule.maxOfferVariancePercent}%
                    </span>
                  </div>
                  <div className="pt-2 border-t border-edge space-y-1">
                    <p className="text-[11px] font-semibold text-content-muted uppercase">Condition Multipliers</p>
                    <div className="grid grid-cols-2 gap-1 text-[11px]">
                      <span>Running: {rule.conditionMultipliers?.running}x</span>
                      <span>Non-Run: {rule.conditionMultipliers?.non_running}x</span>
                      <span>Accident: {rule.conditionMultipliers?.accident_damaged}x</span>
                      <span>Rusted: {rule.conditionMultipliers?.rusted_scrap}x</span>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Edit Valuation Rule Modal */}
      <Modal
        isOpen={Boolean(editingRule && formData)}
        onClose={() => setEditingRule(null)}
        title={editingRule ? `Configure ${humanizeLabel(editingRule.vehicleType)} Valuation Rule` : 'Edit Rule'}
        size="lg"
      >
        {formData && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Base Scrap Rate (₹ / kg)"
                type="number"
                step="0.5"
                min={1}
                value={formData.baseScrapRatePerKg}
                onChange={(e) => setFormData({ ...formData, baseScrapRatePerKg: Number(e.target.value) })}
                required
              />
              <Input
                label="Road-Tax Rebate (%)"
                type="number"
                min={0}
                max={100}
                value={formData.roadTaxRebatePercent}
                onChange={(e) => setFormData({ ...formData, roadTaxRebatePercent: Number(e.target.value) })}
                required
              />
              <Input
                label="Age Depreciation / Year (0 - 0.2)"
                type="number"
                step="0.005"
                min={0}
                max={0.2}
                value={formData.ageDepreciationPerYear}
                onChange={(e) => setFormData({ ...formData, ageDepreciationPerYear: Number(e.target.value) })}
                required
              />
              <Input
                label="Max Age Depreciation (0 - 0.8)"
                type="number"
                step="0.05"
                min={0}
                max={0.8}
                value={formData.maxAgeDepreciation}
                onChange={(e) => setFormData({ ...formData, maxAgeDepreciation: Number(e.target.value) })}
                required
              />
              <Input
                label="Min Offer Variance (%)"
                type="number"
                value={formData.minOfferVariancePercent}
                onChange={(e) => setFormData({ ...formData, minOfferVariancePercent: Number(e.target.value) })}
                required
              />
              <Input
                label="Max Offer Variance (%)"
                type="number"
                value={formData.maxOfferVariancePercent}
                onChange={(e) => setFormData({ ...formData, maxOfferVariancePercent: Number(e.target.value) })}
                required
              />
            </div>

            <div className="border-t border-edge pt-3">
              <p className="text-xs font-bold uppercase text-accent-text mb-2">Condition Multipliers</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {['running', 'non_running', 'accident_damaged', 'rusted_scrap'].map((cond) => (
                  <Input
                    key={cond}
                    label={humanizeLabel(cond)}
                    type="number"
                    step="0.05"
                    min={0.1}
                    value={formData.conditionMultipliers[cond]}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        conditionMultipliers: {
                          ...formData.conditionMultipliers,
                          [cond]: Number(e.target.value)
                        }
                      })
                    }
                    required
                  />
                ))}
              </div>
            </div>

            <div className="border-t border-edge pt-3">
              <p className="text-xs font-bold uppercase [color:var(--success-text)] mb-2">Fuel Multipliers</p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {['petrol', 'diesel', 'cng', 'electric', 'hybrid'].map((fuel) => (
                  <Input
                    key={fuel}
                    label={humanizeLabel(fuel)}
                    type="number"
                    step="0.02"
                    min={0.1}
                    value={formData.fuelMultipliers[fuel]}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        fuelMultipliers: {
                          ...formData.fuelMultipliers,
                          [fuel]: Number(e.target.value)
                        }
                      })
                    }
                    required
                  />
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" onClick={() => setEditingRule(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="gap-1.5">
                <SlidersHorizontal size={15} />
                {saving ? 'Saving...' : 'Save Rule'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </DashboardLayout>
  );
};

export default AdminValuationRules;
