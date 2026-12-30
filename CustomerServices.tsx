import { useState } from 'react';
import { ArrowRight, Check, Scale } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  calculateBillBreakdown,
  formatCurrency,
  formatDistance,
  formatWeight,
} from '../../lib/billing';
import { DemoPricingNotice, SmartImage } from '../SharedUI';

export function CustomerServices() {
  const { services, pricing, catalogSynced, setPreselectedServiceId, setCustomerScreen } = useApp();
  const activeServices = services.filter((s) => s.active);
  const displayServices = activeServices.length > 0 ? activeServices : services;
  const maxRadius = Math.min(10, pricing.maxRadiusKm);

  const [estimatorServiceId, setEstimatorServiceId] = useState(
    displayServices.find((s) => s.id === 'wash-fold-iron')?.id ||
      displayServices[0].id
  );
  const [estWeight, setEstWeight] = useState(5.0);
  const [estDistance, setEstDistance] = useState(4.0);

  const selectedService =
    displayServices.find((s) => s.id === estimatorServiceId) || displayServices[0];

  const estimate = calculateBillBreakdown({
    weightKg: estWeight,
    ratePerKg: selectedService.ratePerKg,
    distanceKm: Math.min(maxRadius, estDistance),
    pricing: { ...pricing, maxRadiusKm: maxRadius },
  });

  return (
    <div className="space-y-8 pb-8">
      <div>
        <p className="text-xs font-medium text-[#7A5C1F] mb-1">
          Transparent Per-KG Care Rates
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B1F3A]">
          Fabric Care Services
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
          Every order is weighed on a calibrated digital scale after pickup. You see an
          instant estimate while booking and receive a final bill based on exact weight.
        </p>
      </div>

      {!catalogSynced && <DemoPricingNotice />}

      {/* Interactive Rate & Distance Calculator */}
      <section className="bg-[#0B1F3A] text-white rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-5">
          <div className="flex items-center gap-2 text-xs text-[#D4AF63] font-medium">
            <Scale className="w-4 h-4" />
            Quick Weight &amp; Distance Estimator
          </div>

          <div className="flex flex-wrap gap-2">
            {displayServices.map((s) => (
              <button
                key={s.id}
                onClick={() => setEstimatorServiceId(s.id)}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  estimatorServiceId === s.id
                    ? 'bg-[#D4AF63] text-[#0B1F3A]'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-slate-300">Estimated Weight</span>
                <span className="font-mono font-semibold text-[#D4AF63] tabular-nums">
                  {formatWeight(estWeight)}
                </span>
              </div>
              <input
                type="range"
                min={pricing.minWeightKg}
                max={20}
                step={0.5}
                value={estWeight}
                onChange={(e) => setEstWeight(Number(e.target.value))}
                className="w-full accent-[#D4AF63] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-slate-300">Distance from Hub</span>
                <span className="font-mono font-semibold text-[#D4AF63] tabular-nums">
                  {formatDistance(estDistance)}
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={maxRadius}
                step={0.5}
                value={Math.min(maxRadius, estDistance)}
                onChange={(e) => setEstDistance(Number(e.target.value))}
                className="w-full accent-[#D4AF63] cursor-pointer"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white/10 rounded-xl p-5 space-y-2.5 text-sm">
          <div className="flex justify-between text-slate-200 text-xs">
            <span>
              {selectedService.name} ({formatWeight(estimate.billableWeightKg)} ×{' '}
              {formatCurrency(selectedService.ratePerKg)})
            </span>
            <span className="font-mono tabular-nums">
              {formatCurrency(estimate.serviceSubtotal)}
            </span>
          </div>
          <div className="flex justify-between text-slate-200 text-xs">
            <span>Pickup &amp; Delivery ({formatDistance(estDistance)})</span>
            <span className="font-mono tabular-nums">
              {estimate.freeDeliveryApplied
                ? 'Free'
                : formatCurrency(estimate.deliveryFee)}
            </span>
          </div>
          <div className="flex justify-between text-slate-200 text-xs">
            <span>GST / Tax ({pricing.taxRatePercent}%)</span>
            <span className="font-mono tabular-nums">
              {formatCurrency(estimate.taxAmount)}
            </span>
          </div>
          <div className="pt-3 border-t border-white/15 flex items-baseline justify-between">
            <span className="text-xs text-slate-300">Estimated Total</span>
            <span className="font-mono text-2xl font-semibold text-[#D4AF63] tabular-nums">
              {formatCurrency(estimate.total)}
            </span>
          </div>
          <button
            onClick={() => {
              setPreselectedServiceId(selectedService.id);
              setCustomerScreen('booking');
            }}
            className="w-full mt-2 min-h-[42px] rounded-lg bg-[#D4AF63] text-[#0B1F3A] text-xs font-semibold hover:bg-[#E0BE74] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            Book {selectedService.name}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Detailed 2x2 Service Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {displayServices.map((service) => (
          <article
            key={service.id}
            className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col"
          >
            <div className="aspect-[16/9] bg-slate-100 overflow-hidden">
              <SmartImage
                src={service.imageUrl}
                alt={service.name}
                fallbackTitle={service.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col">
              <div className="flex items-start justify-between gap-4 mb-2">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#0B1F3A]">
                    {service.name}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {service.turnaroundHours} hour turnaround · Minimum {pricing.minWeightKg} kg
                  </p>
                </div>
                <div className="text-right">
                  <div className="font-mono text-xl font-semibold text-[#7A5C1F] tabular-nums">
                    {formatCurrency(service.ratePerKg)}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    per kg{!catalogSynced ? ' (demo)' : ''}
                  </div>
                </div>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed mb-4">
                {service.description}
              </p>

              <ul className="space-y-2 mb-6 flex-1">
                {service.carePoints.map((point) => (
                  <li key={point} className="flex items-start gap-2 text-xs text-slate-700">
                    <Check className="w-3.5 h-3.5 text-[#99742A] shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => {
                  setPreselectedServiceId(service.id);
                  setCustomerScreen('booking');
                }}
                className="w-full min-h-[46px] rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#122C52] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                Select &amp; Schedule Pickup
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Distance Fee Policy Table */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6">
        <h2 className="font-display text-2xl font-semibold text-[#0B1F3A] mb-1">
          Distance-Based Pickup &amp; Delivery Charges
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Maximum service radius is strictly {maxRadius} km from the SIGNATURE PRESS – Laundry &amp; Fabric Care central hub.
          Orders above {formatCurrency(pricing.freeDeliveryMinAmount)} receive complimentary pickup &amp; delivery.
          {!catalogSynced && ' Shown fees are demo values until confirmed by Admin.'}
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 text-left">
                <th className="py-2.5 pr-4 font-medium">Zone Distance</th>
                <th className="py-2.5 px-4 font-medium">Calculation</th>
                <th className="py-2.5 pl-4 font-medium text-right">Round-Trip Fee</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {Array.from(new Set([2, 4, 6, 8, maxRadius].filter((km) => km <= maxRadius))).map((km) => (
                <tr key={km}>
                  <td className="py-3 pr-4 font-medium text-[#0B1F3A]">
                    Up to {km.toFixed(1)} km
                  </td>
                  <td className="py-3 px-4 text-slate-600 font-mono tabular-nums">
                    {formatCurrency(pricing.basePickupFee)} + ({km} ×{' '}
                    {formatCurrency(pricing.perKmFee)})
                  </td>
                  <td className="py-3 pl-4 font-mono font-semibold text-[#0B1F3A] text-right tabular-nums">
                    {formatCurrency(pricing.basePickupFee + km * pricing.perKmFee)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
