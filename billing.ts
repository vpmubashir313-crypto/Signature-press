import type { BillBreakdown, PricingConfig } from '../types';

export const CURRENCY_SYMBOL = '₹';

export function formatCurrency(amount: number): string {
  return `${CURRENCY_SYMBOL}${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatCurrencyExact(amount: number): string {
  return `${CURRENCY_SYMBOL}${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatWeight(kg: number): string {
  return `${kg.toFixed(1)} kg`;
}

export function formatDistance(km: number): string {
  return `${km.toFixed(1)} km`;
}

export function calculateDeliveryFee(distanceKm: number, pricing: PricingConfig): number {
  const safeDistance = Math.max(0, Number(distanceKm.toFixed(1)));
  return Math.round(pricing.basePickupFee + safeDistance * pricing.perKmFee);
}

export function calculateBillBreakdown(params: {
  weightKg: number;
  ratePerKg: number;
  distanceKm: number;
  pricing: PricingConfig;
  lockedDeliveryFee?: number;
}): BillBreakdown {
  const { weightKg, ratePerKg, distanceKm, pricing, lockedDeliveryFee } = params;
  const maxRadius = Math.min(10, pricing.maxRadiusKm);
  const withinRadius = distanceKm > 0 && distanceKm <= maxRadius;
  const billableWeightKg = Math.max(pricing.minWeightKg, Number(weightKg) || 0);
  const serviceSubtotal = billableWeightKg * ratePerKg;

  const hasLockedFee = typeof lockedDeliveryFee === 'number';
  const rawDeliveryFee = hasLockedFee
    ? lockedDeliveryFee
    : calculateDeliveryFee(distanceKm, pricing);

  // When a delivery fee was locked at booking time, preserve it verbatim so
  // invoice line items (subtotal + deliveryFee + tax) always match finalTotal.
  const freeDeliveryApplied = hasLockedFee
    ? lockedDeliveryFee === 0
    : pricing.freeDeliveryMinAmount > 0 && serviceSubtotal >= pricing.freeDeliveryMinAmount;
  const deliveryFee = freeDeliveryApplied ? 0 : rawDeliveryFee;

  const taxableBase = serviceSubtotal + deliveryFee;
  const taxAmount = (taxableBase * pricing.taxRatePercent) / 100;
  const total = Math.round(taxableBase + taxAmount);

  return {
    billableWeightKg,
    serviceSubtotal,
    rawDeliveryFee,
    deliveryFee,
    freeDeliveryApplied,
    taxAmount,
    total,
    withinRadius,
  };
}

export const ORDER_STATUS_META = {
  booked: { label: 'Order Booked', short: 'Booked', step: 1, tone: 'navy' },
  pickup_scheduled: { label: 'Pickup Scheduled', short: 'Scheduled', step: 2, tone: 'navy' },
  picked_up: { label: 'Picked Up', short: 'Picked Up', step: 3, tone: 'gold' },
  weighed: { label: 'Weighed & Confirmed', short: 'Weighed', step: 4, tone: 'gold' },
  processing: { label: 'In Processing', short: 'Processing', step: 5, tone: 'blue' },
  quality_check: { label: 'Quality Check', short: 'QC Check', step: 6, tone: 'blue' },
  out_for_delivery: { label: 'Out for Delivery', short: 'Out for Delivery', step: 7, tone: 'gold' },
  delivered: { label: 'Delivered', short: 'Delivered', step: 8, tone: 'green' },
  cancelled: { label: 'Cancelled', short: 'Cancelled', step: 0, tone: 'red' },
} as const;

export const TRACKING_STEPS = [
  'booked',
  'pickup_scheduled',
  'picked_up',
  'weighed',
  'processing',
  'quality_check',
  'out_for_delivery',
  'delivered',
] as const;

export const PICKUP_SLOTS = [
  '08:00 AM – 10:00 AM',
  '10:00 AM – 12:00 PM',
  '01:00 PM – 03:00 PM',
  '03:30 PM – 05:30 PM',
  '06:00 PM – 08:00 PM',
];

export const EXPENSE_CATEGORY_LABELS = {
  detergents: 'Detergents & Solvents',
  utilities: 'Power & Steam Utilities',
  wages: 'Staff Wages',
  fuel: 'Pickup & Delivery Fuel',
  packaging: 'Garment Packaging',
  maintenance: 'Machine Maintenance',
} as const;

export function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || 'id_default';
}
