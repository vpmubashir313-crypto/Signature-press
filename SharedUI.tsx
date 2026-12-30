import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Info,
  Package,
  Scale,
  Sparkles,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import type { OrderStatus } from '../types';
import { ORDER_STATUS_META } from '../lib/billing';

export function BrandMark({
  tone = 'dark',
  className = '',
}: {
  tone?: 'dark' | 'light';
  className?: string;
}) {
  const textColor = tone === 'light' ? 'text-white' : 'text-[#0B1F3A]';
  const subColor = tone === 'light' ? 'text-[#D4AF63]' : 'text-[#7A5C1F]';
  const strokeColor = tone === 'light' ? '#D4AF63' : '#99742A';

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2"
          y="2"
          width="28"
          height="28"
          rx="6"
          stroke={strokeColor}
          strokeWidth="1.5"
        />
        <path
          d="M16 7.5C14.8 7.5 14 8.3 14 9.2C14 10.1 14.8 10.7 16 11.2V12.6L8.2 17.8C7.5 18.2 7.8 19.3 8.6 19.3H23.4C24.2 19.3 24.5 18.2 23.8 17.8L16 12.6"
          stroke={strokeColor}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M10.5 23.2H21.5"
          stroke={tone === 'light' ? '#FFFFFF' : '#0B1F3A'}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <span className="flex flex-col leading-none text-left">
        <span
          className={`font-display text-lg sm:text-xl font-bold tracking-[0.06em] ${textColor} whitespace-nowrap`}
        >
          SIGNATURE PRESS
        </span>
        <span
          className={`text-[9px] sm:text-[10px] font-medium tracking-[0.04em] ${subColor} mt-0.5 whitespace-nowrap`}
        >
          – Laundry &amp; Fabric Care
        </span>
      </span>
    </span>
  );
}

export function DemoPricingNotice({
  compact = false,
  tone = 'light',
  className = '',
}: {
  compact?: boolean;
  tone?: 'light' | 'dark';
  className?: string;
}) {
  const styles =
    tone === 'dark'
      ? 'bg-[#D4AF63]/15 border-[#D4AF63]/40 text-[#F4E3B8]'
      : 'bg-[#FCF9F2] border-[#D4AF63]/55 text-[#7A5C1F]';

  return (
    <div
      role="note"
      className={`rounded-xl border flex items-start gap-2.5 ${
        compact ? 'px-3 py-2 text-[11px]' : 'px-4 py-3 text-xs'
      } leading-relaxed ${styles} ${className}`}
    >
      <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
      <span>
        <strong>Demo Pricing:</strong>{' '}
        {compact
          ? 'Shown rates are demo values until Admin confirms live pricing.'
          : 'Displayed per-KG service rates, pickup/delivery charges, and tax rates are demo values until the Admin confirms and publishes actual pricing in the Rate Card.'}
      </span>
    </div>
  );
}

export function SmartImage({
  src,
  alt,
  className = '',
  fallbackTitle,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`bg-gradient-to-br from-[#0B1F3A] via-[#122C52] to-[#071529] text-[#D4AF63] flex flex-col items-center justify-center p-4 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Sparkles className="w-6 h-6 mb-2 opacity-80" />
        <span className="font-display text-sm text-white/90 text-center">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

const STATUS_STYLE_MAP = {
  navy: 'text-[#0B1F3A]',
  gold: 'text-[#7A5C1F]',
  blue: 'text-[#1D4ED8]',
  green: 'text-[#15803D]',
  red: 'text-[#B91C1C]',
} as const;

export function StatusText({
  status,
  compact = false,
}: {
  status: OrderStatus;
  compact?: boolean;
}) {
  const meta = ORDER_STATUS_META[status];
  const color = STATUS_STYLE_MAP[meta.tone];

  const Icon =
    status === 'delivered'
      ? CheckCircle2
      : status === 'cancelled'
      ? XCircle
      : status === 'weighed'
      ? Scale
      : status === 'out_for_delivery' || status === 'picked_up'
      ? Truck
      : status === 'booked' || status === 'pickup_scheduled'
      ? Clock
      : Package;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${color} whitespace-nowrap`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      {compact ? meta.short : meta.label}
    </span>
  );
}

export function PaymentText({
  status,
}: {
  status: 'pending' | 'paid' | 'refunded';
}) {
  if (status === 'paid') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        Paid
      </span>
    );
  }
  if (status === 'refunded') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
        Refunded
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#9A3412] whitespace-nowrap">
      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
      Pending
    </span>
  );
}

export function ModalSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#061224]/60 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} bg-white rounded-t-3xl sm:rounded-2xl max-h-[92vh] flex flex-col overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-slate-300" />
        </div>
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 py-4 border-b border-slate-200">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-semibold text-[#0B1F3A] leading-tight">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-slate-500 mt-1">{subtitle}</p>
            )}
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-[#0B1F3A] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 sm:px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function ToastBanner({
  message,
  tone = 'navy',
  onDismiss,
}: {
  message: string | null;
  tone?: 'navy' | 'gold' | 'error';
  onDismiss: () => void;
}) {
  if (!message) return null;
  const bg =
    tone === 'error'
      ? 'bg-[#991B1B] text-white'
      : tone === 'gold'
      ? 'bg-[#7A5C1F] text-white'
      : 'bg-[#0B1F3A] text-white';

  return (
    <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 w-full max-w-md no-print">
      <div
        className={`${bg} rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-sm font-medium shadow-lg`}
        role="status"
      >
        <span>{message}</span>
        <button
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="text-white/80 hover:text-white cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
