import React, { useEffect, useState } from 'react';
import { CheckCircle2, Save } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrency } from '../../lib/billing';
import type { ServiceItem } from '../../types';
import { DemoPricingNotice } from '../SharedUI';

const CORE_RATE_FIELDS: { id: string; label: string }[] = [
  { id: 'wash', label: 'Wash per KG (₹)' },
  { id: 'wash-fold', label: 'Wash + Fold per KG (₹)' },
  { id: 'iron', label: 'Ironing per KG (₹)' },
  { id: 'wash-fold-iron', label: 'Wash + Fold + Iron per KG (₹)' },
];

export function AdminPricing() {
  const {
    services,
    pricing,
    catalogSynced,
    savePricingConfig,
    updateServiceItem,
    publishFullRateCardToFirestore,
  } = useApp();

  const [form, setForm] = useState(pricing);
  const [serviceDrafts, setServiceDrafts] = useState<ServiceItem[]>(services);
  const [savingAll, setSavingAll] = useState(false);

  // Keep local form drafts synchronized when Firestore config loads/updates
  useEffect(() => {
    setForm(pricing);
  }, [pricing]);

  useEffect(() => {
    setServiceDrafts(services);
  }, [services]);

  const effectiveRadius = Math.min(10, Math.max(1, Number(form.maxRadiusKm) || 10));
  const previewZones = Array.from(
    new Set([1, 2, 4, 6, 8, effectiveRadius].filter((km) => km <= effectiveRadius))
  );

  const patchDraft = (id: string, patch: Partial<ServiceItem>) => {
    setServiceDrafts((prev) =>
      prev.map((svc) => (svc.id === id ? { ...svc, ...patch } : svc))
    );
  };

  const getDraft = (id: string) => serviceDrafts.find((s) => s.id === id);

  const handleSaveGlobal = async (e: React.FormEvent) => {
    e.preventDefault();
    await savePricingConfig({
      basePickupFee: Math.max(0, Number(form.basePickupFee)),
      perKmFee: Math.max(0, Number(form.perKmFee)),
      maxRadiusKm: Math.min(10, Math.max(1, Number(form.maxRadiusKm))),
      minWeightKg: Math.max(0.5, Number(form.minWeightKg)),
      taxRatePercent: Math.min(30, Math.max(0, Number(form.taxRatePercent))),
      freeDeliveryMinAmount: Math.max(0, Number(form.freeDeliveryMinAmount)),
    });
  };

  const hasInvalidDraft = serviceDrafts.some(
    (s) => s.name.trim().length < 2 || Number(s.ratePerKg) < 1
  );

  const handlePublishAll = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (hasInvalidDraft) return;
    setSavingAll(true);
    try {
      await publishFullRateCardToFirestore(serviceDrafts, {
        ...form,
        maxRadiusKm: effectiveRadius,
      });
    } finally {
      setSavingAll(false);
    }
  };

  const foldDraft = getDraft('fold');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#7A5C1F] mb-1">
            SIGNATURE PRESS – Laundry &amp; Fabric Care · Rate Card &amp; Radius Policy
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B1F3A]">
            Admin Pricing Settings
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Configure all per-KG rates, pickup &amp; distance charges, minimum order weight, and free delivery threshold. Publishing syncs live prices immediately to the Customer Website and new invoices.
          </p>
        </div>
        <button
          type="button"
          onClick={() => handlePublishAll()}
          disabled={savingAll || hasInvalidDraft}
          className="min-h-[44px] px-5 rounded-xl bg-[#D4AF63] text-[#0B1F3A] text-xs font-semibold hover:bg-[#E0BE74] disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Save className="w-4 h-4" />
          {savingAll ? 'Publishing...' : 'Save & Publish Rate Card'}
        </button>
      </div>

      {catalogSynced ? (
        <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] px-4 py-3 text-xs text-[#166534] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            <strong>Live Pricing Confirmed:</strong> Updated rates are active on the Customer Website, Quick Estimator, Booking Summary, and all new invoices.
          </span>
        </div>
      ) : (
        <DemoPricingNotice />
      )}

      {/* Unified Quick Rate Card Form — all 8 requested core fields together */}
      <form
        onSubmit={handlePublishAll}
        className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6"
      >
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#0B1F3A]">
            Master Rate Card {!catalogSynced && <span className="text-sm font-sans font-medium text-[#7A5C1F]">· Demo Values</span>}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Update every core rate below and click <strong>Save &amp; Publish Rate Card</strong> to push live changes atomically to Firestore.
          </p>
        </div>

        {/* Per-KG Service Rates */}
        <div className="space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#7A5C1F]">
            Service Rates (Per KG)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {CORE_RATE_FIELDS.map((field) => {
              const draft = getDraft(field.id);
              if (!draft) return null;
              return (
                <div key={field.id}>
                  <label
                    htmlFor={`rate-${field.id}`}
                    className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                  >
                    {field.label}
                  </label>
                  <input
                    id={`rate-${field.id}`}
                    type="number"
                    min={1}
                    max={5000}
                    required
                    value={draft.ratePerKg}
                    onChange={(e) =>
                      patchDraft(field.id, { ratePerKg: Number(e.target.value) })
                    }
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-300 text-sm font-mono font-semibold text-[#0B1F3A] tabular-nums focus:outline-none focus:border-[#0B1F3A]"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Pickup, Distance & Order Thresholds */}
        <div className="space-y-3 pt-4 border-t border-slate-100">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#7A5C1F]">
            Pickup, Distance &amp; Order Rules
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label
                htmlFor="basePickupFee"
                className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
              >
                Base Pickup Charge (₹)
              </label>
              <input
                id="basePickupFee"
                type="number"
                min={0}
                required
                value={form.basePickupFee}
                onChange={(e) =>
                  setForm({ ...form, basePickupFee: Number(e.target.value) })
                }
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-300 text-sm font-mono font-semibold text-[#0B1F3A] tabular-nums focus:outline-none focus:border-[#0B1F3A]"
              />
            </div>
            <div>
              <label
                htmlFor="perKmFee"
                className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
              >
                Additional Distance Charge per KM (₹)
              </label>
              <input
                id="perKmFee"
                type="number"
                min={0}
                required
                value={form.perKmFee}
                onChange={(e) =>
                  setForm({ ...form, perKmFee: Number(e.target.value) })
                }
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-300 text-sm font-mono font-semibold text-[#0B1F3A] tabular-nums focus:outline-none focus:border-[#0B1F3A]"
              />
            </div>
            <div>
              <label
                htmlFor="minWeightKg"
                className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
              >
                Minimum Order Weight (KG)
              </label>
              <input
                id="minWeightKg"
                type="number"
                step={0.5}
                min={0.5}
                required
                value={form.minWeightKg}
                onChange={(e) =>
                  setForm({ ...form, minWeightKg: Number(e.target.value) })
                }
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-300 text-sm font-mono font-semibold text-[#0B1F3A] tabular-nums focus:outline-none focus:border-[#0B1F3A]"
              />
            </div>
            <div>
              <label
                htmlFor="freeDeliveryMinAmount"
                className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
              >
                Free Delivery Threshold (₹)
              </label>
              <input
                id="freeDeliveryMinAmount"
                type="number"
                min={0}
                required
                value={form.freeDeliveryMinAmount}
                onChange={(e) =>
                  setForm({ ...form, freeDeliveryMinAmount: Number(e.target.value) })
                }
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-300 text-sm font-mono font-semibold text-[#0B1F3A] tabular-nums focus:outline-none focus:border-[#0B1F3A]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
            <div>
              <label
                htmlFor="maxRadiusKm"
                className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
              >
                Max Service Radius (KM, hard cap 10)
              </label>
              <input
                id="maxRadiusKm"
                type="number"
                min={1}
                max={10}
                value={effectiveRadius}
                onChange={(e) =>
                  setForm({
                    ...form,
                    maxRadiusKm: Math.min(10, Math.max(1, Number(e.target.value))),
                  })
                }
                className="w-full min-h-[42px] px-3.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-[#0B1F3A]"
              />
            </div>
            <div>
              <label
                htmlFor="taxRatePercent"
                className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
              >
                Tax / GST Rate (%)
              </label>
              <input
                id="taxRatePercent"
                type="number"
                step={0.5}
                min={0}
                max={30}
                value={form.taxRatePercent}
                onChange={(e) =>
                  setForm({ ...form, taxRatePercent: Number(e.target.value) })
                }
                className="w-full min-h-[42px] px-3.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-[#0B1F3A]"
              />
            </div>
            {foldDraft && (
              <div>
                <label
                  htmlFor="rate-fold"
                  className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                >
                  Fold Only per KG (₹)
                </label>
                <input
                  id="rate-fold"
                  type="number"
                  min={1}
                  max={5000}
                  value={foldDraft.ratePerKg}
                  onChange={(e) =>
                    patchDraft('fold', { ratePerKg: Number(e.target.value) })
                  }
                  className="w-full min-h-[42px] px-3.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-[#0B1F3A]"
                />
              </div>
            )}
          </div>
        </div>

        {/* Live Distance Fee Preview */}
        <div className="bg-[#F7F8FA] border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-[#0B1F3A] mb-2">
            Live Distance Charge Preview (up to {effectiveRadius} KM)
            {!catalogSynced && (
              <span className="ml-2 font-normal text-[#7A5C1F]">
                · Demo values until published
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {previewZones.map((km) => (
              <div
                key={km}
                className="bg-white border border-slate-200 rounded-lg p-2.5 text-center"
              >
                <div className="text-[11px] text-slate-500 font-mono">{km} km</div>
                <div className="font-mono text-sm font-semibold text-[#0B1F3A] tabular-nums mt-0.5">
                  {formatCurrency(
                    Math.round(Number(form.basePickupFee || 0) + km * Number(form.perKmFee || 0))
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={savingAll || hasInvalidDraft}
            className="min-h-[46px] px-6 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#122C52] disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4 text-[#D4AF63]" />
            {savingAll ? 'Publishing Rate Card...' : 'Save & Publish Rate Card'}
          </button>
          <button
            type="button"
            onClick={handleSaveGlobal}
            className="min-h-[46px] px-5 rounded-xl border border-[#0B1F3A] text-[#0B1F3A] text-xs font-semibold hover:bg-slate-50 cursor-pointer"
          >
            Save Distance &amp; Tax Only
          </button>
        </div>
      </form>

      {/* Detailed Service Catalog Editor */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#0B1F3A]">
            Service Catalog Details
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Edit individual service names, short codes, turnaround times, descriptions, or visibility on the Customer Website.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {serviceDrafts.map((draft) => {
            const live = services.find((s) => s.id === draft.id);
            return (
              <div
                key={draft.id}
                className={`bg-white border rounded-2xl p-5 space-y-4 ${
                  draft.active ? 'border-slate-200' : 'border-slate-200 opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#7A5C1F] uppercase">
                        ID: {draft.id}
                      </span>
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer ml-auto">
                        <input
                          type="checkbox"
                          checked={draft.active}
                          onChange={(e) => patchDraft(draft.id, { active: e.target.checked })}
                          className="accent-[#0B1F3A]"
                        />
                        {draft.active ? 'Active' : 'Hidden'}
                      </label>
                    </div>
                    <div className="font-mono text-xl font-semibold text-[#0B1F3A] tabular-nums mt-1">
                      {formatCurrency(live?.ratePerKg ?? draft.ratePerKg)}/kg
                      {!catalogSynced && (
                        <span className="ml-2 text-xs font-sans font-normal text-[#7A5C1F]">
                          (Demo)
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Service Name
                    </label>
                    <input
                      type="text"
                      value={draft.name}
                      onChange={(e) => patchDraft(draft.id, { name: e.target.value })}
                      className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B1F3A]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Code
                    </label>
                    <input
                      type="text"
                      maxLength={8}
                      value={draft.shortCode}
                      onChange={(e) =>
                        patchDraft(draft.id, { shortCode: e.target.value.toUpperCase() })
                      }
                      className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 text-sm font-mono uppercase focus:outline-none focus:border-[#0B1F3A]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Rate per KG (₹)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={5000}
                      value={draft.ratePerKg}
                      onChange={(e) =>
                        patchDraft(draft.id, { ratePerKg: Number(e.target.value) })
                      }
                      className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-[#0B1F3A]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Turnaround (Hours)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={168}
                      value={draft.turnaroundHours}
                      onChange={(e) =>
                        patchDraft(draft.id, { turnaroundHours: Number(e.target.value) })
                      }
                      className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-[#0B1F3A]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    maxLength={300}
                    value={draft.description}
                    onChange={(e) => patchDraft(draft.id, { description: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-[#0B1F3A]"
                  />
                </div>

                <button
                  disabled={draft.name.trim().length < 2 || Number(draft.ratePerKg) < 1}
                  onClick={() =>
                    updateServiceItem(draft.id, {
                      name: draft.name,
                      shortCode: draft.shortCode,
                      ratePerKg: draft.ratePerKg,
                      turnaroundHours: draft.turnaroundHours,
                      description: draft.description,
                      active: draft.active,
                    })
                  }
                  className="w-full min-h-[40px] rounded-lg border border-[#0B1F3A] text-[#0B1F3A] text-xs font-semibold hover:bg-[#0B1F3A] hover:text-white disabled:opacity-45 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save {draft.name.trim() || 'Service'}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
