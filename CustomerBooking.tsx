import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  Scale,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  calculateBillBreakdown,
  formatCurrency,
  formatDistance,
  formatWeight,
  PICKUP_SLOTS,
} from '../../lib/billing';
import type { PaymentMethod, SavedAddress } from '../../types';
import { DemoPricingNotice } from '../SharedUI';

export function CustomerBooking() {
  const {
    services,
    pricing,
    catalogSynced,
    addresses,
    currentUser,
    preselectedServiceId,
    createOrder,
    openAuthModal,
    setCustomerScreen,
  } = useApp();

  const activeServices = services.filter((s) => s.active);
  const displayServices = activeServices.length > 0 ? activeServices : services;
  const maxRadius = Math.min(10, pricing.maxRadiusKm);

  const defaultAddress = addresses.find((a) => a.isDefault) || addresses[0];
  const todayStr = new Date().toISOString().slice(0, 10);

  const [serviceId, setServiceId] = useState<string>(
    preselectedServiceId ||
      displayServices.find((s) => s.id === 'wash-fold-iron')?.id ||
      displayServices[0].id
  );
  const [estimatedWeight, setEstimatedWeight] = useState<number>(3.0);
  const [addressMode, setAddressMode] = useState<'saved' | 'custom'>(
    addresses.length > 0 ? 'saved' : 'custom'
  );
  const [selectedAddressId, setSelectedAddressId] = useState<string>(
    defaultAddress?.id || ''
  );
  const [customLabel, setCustomLabel] = useState('Home');
  const [customLine, setCustomLine] = useState('');
  const [customDistance, setCustomDistance] = useState<number>(3.5);
  const [saveNewAddress, setSaveNewAddress] = useState<boolean>(true);
  const [pickupDate, setPickupDate] = useState(todayStr);
  const [pickupSlot, setPickupSlot] = useState(PICKUP_SLOTS[1]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (preselectedServiceId) {
      setServiceId(preselectedServiceId);
    }
  }, [preselectedServiceId]);

  useEffect(() => {
    if (addresses.length > 0 && !selectedAddressId) {
      setSelectedAddressId((addresses.find((a) => a.isDefault) || addresses[0]).id);
    }
  }, [addresses, selectedAddressId]);

  const service = services.find((s) => s.id === serviceId) || services[0];
  const savedAddr =
    addresses.find((a) => a.id === selectedAddressId) || defaultAddress;

  const activeDistanceKm =
    addressMode === 'saved' && savedAddr ? savedAddr.distanceKm : customDistance;

  const activeAddressObj: SavedAddress | null =
    addressMode === 'saved' && savedAddr
      ? savedAddr
      : customLine.trim().length >= 5
      ? {
          id: 'custom-temp',
          ownerId: currentUser.uid || 'guest',
          label: customLabel.trim() || 'Pickup',
          addressLine: customLine.trim(),
          distanceKm: customDistance,
          isDefault: false,
        }
      : null;

  const bill = calculateBillBreakdown({
    weightKg: estimatedWeight,
    ratePerKg: service.ratePerKg,
    distanceKm: activeDistanceKm,
    pricing,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser.isLiveFirebase) {
      openAuthModal('login');
      return;
    }
    if (!bill.withinRadius || !activeAddressObj) return;
    setSubmitting(true);
    try {
      await createOrder({
        serviceId: service.id,
        estimatedWeightKg: estimatedWeight,
        address: activeAddressObj,
        pickupDate,
        pickupSlot,
        paymentMethod,
        notes,
        saveAddress: addressMode === 'custom' && saveNewAddress,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-8">
      <div>
        <p className="text-xs font-medium text-[#7A5C1F] mb-1">
          Step-by-Step Laundry Booking
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B1F3A]">
          Schedule a Pickup
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Estimated charges appear below. Final invoice is calculated after actual weight
          measurement at our hub.
        </p>
      </div>

      {!catalogSynced && <DemoPricingNotice />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Form Column */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Service */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#0B1F3A]">
              1. Select Laundry Service
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {displayServices.map((s) => {
                const active = s.id === serviceId;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setServiceId(s.id)}
                    className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'border-[#0B1F3A] bg-[#F4F6FA]'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-[#0B1F3A]">
                        {s.name}
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#7A5C1F] tabular-nums">
                        {formatCurrency(s.ratePerKg)}/kg
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {s.turnaroundHours}h turnaround
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Estimated Weight */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-[#0B1F3A]">
                2. Estimated Clothes Weight (KG)
              </h2>
              <span className="font-mono text-lg font-semibold text-[#0B1F3A] tabular-nums">
                {formatWeight(estimatedWeight)}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  setEstimatedWeight((w) =>
                    Math.max(pricing.minWeightKg, Number((w - 0.5).toFixed(1)))
                  )
                }
                aria-label="Decrease weight"
                className="min-h-[44px] min-w-[44px] rounded-lg border border-slate-200 flex items-center justify-center text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                type="range"
                min={pricing.minWeightKg}
                max={25}
                step={0.5}
                value={estimatedWeight}
                onChange={(e) => setEstimatedWeight(Number(e.target.value))}
                className="flex-1 accent-[#0B1F3A] cursor-pointer"
              />
              <button
                type="button"
                onClick={() =>
                  setEstimatedWeight((w) => Math.min(25, Number((w + 0.5).toFixed(1))))
                }
                aria-label="Increase weight"
                className="min-h-[44px] min-w-[44px] rounded-lg border border-slate-200 flex items-center justify-center text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {[2, 4, 6, 8, 12].map((kg) => (
                <button
                  key={kg}
                  type="button"
                  onClick={() => setEstimatedWeight(kg)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-mono font-medium border cursor-pointer ${
                    estimatedWeight === kg
                      ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {kg} kg
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5 text-[#99742A] shrink-0" />
              Actual weight will be recorded at pickup/hub and reflected on your final bill.
            </p>
          </section>

          {/* 3. Pickup Address & Distance Check */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#0B1F3A]">
                3. Pickup Address (Max {maxRadius} KM)
              </h2>
              {addresses.length > 0 && (
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setAddressMode('saved')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                      addressMode === 'saved'
                        ? 'bg-white text-[#0B1F3A] shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    Saved
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddressMode('custom')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                      addressMode === 'custom'
                        ? 'bg-white text-[#0B1F3A] shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    New Address
                  </button>
                </div>
              )}
            </div>

            {addressMode === 'saved' && addresses.length > 0 ? (
              <div className="space-y-2.5">
                {addresses.map((addr) => {
                  const selected = addr.id === savedAddr?.id;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => setSelectedAddressId(addr.id)}
                      className={`w-full text-left p-4 rounded-xl border flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#0B1F3A] bg-[#F4F6FA]'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <MapPin className="w-4 h-4 text-[#99742A] shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#0B1F3A]">
                            {addr.label}
                            {addr.isDefault && (
                              <span className="ml-2 text-[11px] font-medium text-[#7A5C1F]">
                                · Default
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-600 mt-0.5">
                            {addr.addressLine}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-semibold text-[#0B1F3A] tabular-nums shrink-0">
                        {formatDistance(addr.distanceKm)}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setCustomerScreen('addresses')}
                  className="text-xs font-semibold text-[#7A5C1F] hover:underline cursor-pointer"
                >
                  + Manage saved addresses
                </button>
              </div>
            ) : (
              <div className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={customLabel}
                    onChange={(e) => setCustomLabel(e.target.value)}
                    placeholder="Label (e.g. Home)"
                    className="min-h-[44px] px-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B1F3A]"
                  />
                  <input
                    type="text"
                    value={customLine}
                    onChange={(e) => setCustomLine(e.target.value)}
                    placeholder="Street, building, area"
                    className="sm:col-span-2 min-h-[44px] px-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B1F3A]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-600">Distance from SIGNATURE PRESS – Laundry &amp; Fabric Care Hub</span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        bill.withinRadius ? 'text-[#15803D]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {formatDistance(customDistance)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={15}
                    step={0.5}
                    value={customDistance}
                    onChange={(e) => setCustomDistance(Number(e.target.value))}
                    className="w-full accent-[#0B1F3A] cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                    <span>0.5 km</span>
                    <span>Max {maxRadius} km</span>
                    <span>15 km</span>
                  </div>
                </div>
                {currentUser.isLiveFirebase && (
                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveNewAddress}
                      onChange={(e) => setSaveNewAddress(e.target.checked)}
                      className="w-4 h-4 accent-[#0B1F3A]"
                    />
                    Save this address to my account for future pickups
                  </label>
                )}
              </div>
            )}

            {!bill.withinRadius ? (
              <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3.5 flex items-start gap-2.5 text-xs text-[#991B1B]">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <strong>Outside Service Area:</strong> {formatDistance(activeDistanceKm)}{' '}
                  exceeds our maximum {maxRadius} KM pickup &amp; delivery radius.
                  Please choose an address within {maxRadius} km.
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] px-3.5 py-2.5 flex items-center gap-2 text-xs text-[#166534]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Within our {maxRadius} KM service zone ({formatDistance(activeDistanceKm)}).
              </div>
            )}
          </section>

          {/* 4. Schedule, Payment & Care Notes */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#0B1F3A]">
              4. Pickup Schedule &amp; Payment
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Pickup Date
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="date"
                    min={todayStr}
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
                    className="w-full min-h-[44px] pl-10 pr-3 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:border-[#0B1F3A]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Time Window
                </label>
                <select
                  value={pickupSlot}
                  onChange={(e) => setPickupSlot(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-[#0B1F3A]"
                >
                  {PICKUP_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Preferred Payment Method
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'upi', label: 'UPI' },
                    { id: 'card', label: 'Card' },
                    { id: 'cash', label: 'Cash' },
                  ] as const
                ).map((pm) => (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPaymentMethod(pm.id)}
                    className={`min-h-[42px] px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                      paymentMethod === pm.id
                        ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {pm.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Garment Care Notes (Optional)
              </label>
              <textarea
                rows={2}
                maxLength={300}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Light starch on white shirts, keep delicates separate..."
                className="w-full p-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B1F3A]"
              />
            </div>
          </section>
        </div>

        {/* Sticky Estimated Bill Summary */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="bg-[#0B1F3A] text-white rounded-2xl p-6 space-y-5">
            <div>
              <p className="text-xs text-[#D4AF63] font-medium">
                Estimated Bill {!catalogSynced && '(Demo Rates)'}
              </p>
              <h2 className="font-display text-2xl font-semibold text-white mt-0.5">
                Order Summary
              </h2>
            </div>

            {!catalogSynced && <DemoPricingNotice compact tone="dark" />}

            <div className="space-y-3 text-xs border-y border-white/15 py-4">
              <div className="flex justify-between gap-3">
                <span className="text-slate-300">Service</span>
                <span className="font-semibold text-white">{service.name}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-300">Estimated Weight</span>
                <span className="font-mono tabular-nums text-white">
                  {formatWeight(bill.billableWeightKg)} × {formatCurrency(service.ratePerKg)}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-300">Service Subtotal</span>
                <span className="font-mono tabular-nums text-white">
                  {formatCurrency(bill.serviceSubtotal)}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-300">
                  Pickup &amp; Delivery ({formatDistance(activeDistanceKm)})
                </span>
                <span className="font-mono tabular-nums text-white">
                  {bill.freeDeliveryApplied
                    ? 'Free'
                    : formatCurrency(bill.deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-300">
                  Tax / GST ({pricing.taxRatePercent}%)
                </span>
                <span className="font-mono tabular-nums text-white">
                  {formatCurrency(bill.taxAmount)}
                </span>
              </div>
            </div>

            <div className="flex items-baseline justify-between">
              <span className="text-sm text-slate-200">Estimated Total</span>
              <span className="font-mono text-3xl font-semibold text-[#D4AF63] tabular-nums">
                {formatCurrency(bill.total)}
              </span>
            </div>

            <p className="text-[11px] text-slate-300 leading-relaxed">
              This is an estimated bill based on {formatWeight(bill.billableWeightKg)}. Your
              final invoice will adjust automatically once our specialist records the
              actual scale weight.
            </p>

            <button
              type="submit"
              disabled={
                submitting ||
                (currentUser.isLiveFirebase && (!bill.withinRadius || !activeAddressObj))
              }
              className="w-full min-h-[48px] rounded-xl bg-[#D4AF63] text-[#0B1F3A] text-sm font-semibold hover:bg-[#E0BE74] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {!currentUser.isLiveFirebase
                ? 'Sign In with Google to Confirm Booking'
                : submitting
                ? 'Confirming Pickup...'
                : !bill.withinRadius
                ? `Outside ${maxRadius} KM Radius`
                : !activeAddressObj
                ? 'Enter Pickup Address'
                : 'Confirm Booking'}
            </button>
          </div>
        </aside>
      </div>
    </form>
  );
}
