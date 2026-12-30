import React, { useState } from 'react';
import { AlertTriangle, LogIn, MapPin, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { calculateDeliveryFee, formatCurrency, formatDistance } from '../../lib/billing';
import { DemoPricingNotice } from '../SharedUI';

export function CustomerAddresses() {
  const {
    addresses,
    currentUser,
    openAuthModal,
    pricing,
    catalogSynced,
    addAddress,
    deleteAddress,
    setDefaultAddress,
  } = useApp();
  const [label, setLabel] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [landmark, setLandmark] = useState('');
  const [distanceKm, setDistanceKm] = useState(4.0);
  const [isDefault, setIsDefault] = useState(false);

  const maxRadius = Math.min(10, pricing.maxRadiusKm);
  const withinRadius = distanceKm > 0 && distanceKm <= maxRadius;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser.isLiveFirebase) {
      openAuthModal('login');
      return;
    }
    if (!withinRadius || label.trim().length < 1 || addressLine.trim().length < 5) return;
    const saved = await addAddress({
      label: label.trim(),
      addressLine: addressLine.trim(),
      landmark: landmark.trim() || undefined,
      distanceKm,
      isDefault: addresses.length === 0 ? true : isDefault,
    });
    if (saved) {
      setLabel('');
      setAddressLine('');
      setLandmark('');
      setDistanceKm(4.0);
      setIsDefault(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <p className="text-xs font-medium text-[#7A5C1F] mb-1">
          Pickup &amp; Delivery Locations
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B1F3A]">
          Saved Addresses
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Pickup &amp; delivery charges are calculated from your address distance within our{' '}
          {maxRadius} KM service zone.
        </p>
      </div>

      {!catalogSynced && <DemoPricingNotice compact />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-3">
          {addresses.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2.5">
              <MapPin className="w-7 h-7 text-slate-300 mx-auto" />
              <h2 className="font-display text-2xl font-semibold text-[#0B1F3A]">
                No Saved Addresses Yet
              </h2>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {currentUser.isLiveFirebase
                  ? 'Add your home or office pickup address on the right to speed up future bookings.'
                  : 'Sign in with Google to store private pickup addresses securely in your account.'}
              </p>
              {!currentUser.isLiveFirebase && (
                <button
                  onClick={() => openAuthModal('login')}
                  className="mt-2 min-h-[42px] px-5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <LogIn className="w-4 h-4 text-[#D4AF63]" />
                  Sign In with Google
                </button>
              )}
            </div>
          ) : (
            addresses.map((addr) => {
              const fee = calculateDeliveryFee(addr.distanceKm, pricing);
              return (
                <div
                  key={addr.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 flex items-start justify-between gap-4"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#F4F6FA] text-[#0B1F3A] flex items-center justify-center shrink-0">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="font-semibold text-sm text-[#0B1F3A]">
                          {addr.label}
                        </h2>
                        {addr.isDefault && (
                          <span className="text-xs font-medium text-[#7A5C1F]">
                            · Default
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{addr.addressLine}</p>
                      {addr.landmark && (
                        <p className="text-xs text-slate-400 mt-0.5">{addr.landmark}</p>
                      )}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs mt-2.5 text-slate-500">
                        <span className="font-mono font-medium text-[#0B1F3A] tabular-nums">
                          {formatDistance(addr.distanceKm)} from hub
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          Pickup &amp; delivery {formatCurrency(fee)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2 shrink-0">
                    {!addr.isDefault && (
                      <button
                        onClick={() => setDefaultAddress(addr.id)}
                        className="text-xs font-semibold text-[#0B1F3A] hover:text-[#7A5C1F] cursor-pointer whitespace-nowrap"
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      onClick={() => deleteAddress(addr.id)}
                      aria-label={`Delete ${addr.label}`}
                      className="p-2 rounded-lg text-slate-400 hover:text-[#B91C1C] hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <form
          onSubmit={handleAdd}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-display text-2xl font-semibold text-[#0B1F3A]">
            Add New Address
          </h2>
          <div>
            <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
              Label
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Home, Studio, Parents"
              className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B1F3A]"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
              Full Address
            </label>
            <textarea
              rows={2}
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
              placeholder="Flat/House no., street, neighborhood"
              className="w-full p-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B1F3A]"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
              Landmark (Optional)
            </label>
            <input
              type="text"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder="Opposite park / gate number"
              className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B1F3A]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="font-medium text-[#0B1F3A]">Distance from Hub</span>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  withinRadius ? 'text-[#15803D]' : 'text-[#B91C1C]'
                }`}
              >
                {formatDistance(distanceKm)} · Fee{' '}
                {formatCurrency(calculateDeliveryFee(distanceKm, pricing))}
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={13}
              step={0.5}
              value={distanceKm}
              onChange={(e) => setDistanceKm(Number(e.target.value))}
              className="w-full accent-[#0B1F3A] cursor-pointer"
            />
            {!withinRadius && (
              <div className="mt-2 text-xs text-[#991B1B] flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                Max service radius is {maxRadius} km.
              </div>
            )}
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="w-4 h-4 accent-[#0B1F3A]"
            />
            Set as default pickup address
          </label>

          <button
            type="submit"
            disabled={!withinRadius}
            className="w-full min-h-[46px] rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#122C52] disabled:opacity-45 cursor-pointer inline-flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            {currentUser.isLiveFirebase ? 'Save Address' : 'Sign In & Save Address'}
          </button>
        </form>
      </div>
    </div>
  );
}
