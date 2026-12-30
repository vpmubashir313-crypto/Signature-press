import { CheckCircle2, FileText, MapPin, Package, Scale, UserCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  formatCurrency,
  formatDistance,
  formatWeight,
  ORDER_STATUS_META,
  TRACKING_STEPS,
} from '../../lib/billing';
import { PaymentText, StatusText } from '../SharedUI';

export function CustomerTracking() {
  const {
    orders,
    selectedOrderId,
    setSelectedOrderId,
    setCustomerScreen,
    cancelOrder,
    currentUser,
    openAuthModal,
  } = useApp();

  const activeOrder = orders.find((o) => o.id === selectedOrderId) || orders[0];

  if (!activeOrder) {
    return (
      <div className="space-y-6 pb-8">
        <div>
          <p className="text-xs font-medium text-[#7A5C1F] mb-1">
            Live Laundry Milestone Timeline
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B1F3A]">
            Order Tracking
          </h1>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <Package className="w-8 h-8 text-[#99742A] mx-auto mb-3" />
          <h2 className="font-display text-2xl font-semibold text-[#0B1F3A]">
            No orders to track yet
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
            {currentUser.isLiveFirebase
              ? 'Once you schedule a pickup, live weighing, processing, and delivery milestones will appear here.'
              : 'Sign in with Google to view your private order history and real-time progress.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {!currentUser.isLiveFirebase && (
              <button
                onClick={() => openAuthModal('login')}
                className="min-h-[42px] px-5 rounded-lg border border-[#0B1F3A] text-[#0B1F3A] text-xs font-semibold cursor-pointer"
              >
                Sign In with Google
              </button>
            )}
            <button
              onClick={() => setCustomerScreen('booking')}
              className="min-h-[42px] px-5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold cursor-pointer"
            >
              Book a Pickup
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentStep = ORDER_STATUS_META[activeOrder.status].step;
  const canCancel =
    activeOrder.status === 'booked' || activeOrder.status === 'pickup_scheduled';

  return (
    <div className="space-y-6 pb-8">
      <div>
        <p className="text-xs font-medium text-[#7A5C1F] mb-1">
          Live Laundry Milestone Timeline
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B1F3A]">
          Order Tracking
        </h1>
      </div>

      {/* Horizontal order selector tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {orders.map((order) => {
          const selected = order.id === activeOrder.id;
          return (
            <button
              key={order.id}
              onClick={() => setSelectedOrderId(order.id)}
              className={`min-h-[40px] px-4 rounded-lg border text-xs font-medium shrink-0 transition-colors cursor-pointer whitespace-nowrap ${
                selected
                  ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                  : 'bg-white text-[#0B1F3A] border-slate-200 hover:border-slate-300'
              }`}
            >
              <span className="font-mono font-semibold">{order.orderCode}</span>
              <span className="mx-1.5 opacity-50">·</span>
              <span>{ORDER_STATUS_META[order.status].short}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100">
            <div>
              <div className="font-mono text-xs font-semibold text-[#7A5C1F]">
                {activeOrder.orderCode}
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#0B1F3A] mt-0.5">
                {activeOrder.serviceName}
              </h2>
              <div className="mt-1.5">
                <StatusText status={activeOrder.status} />
              </div>
            </div>
            <button
              onClick={() => setCustomerScreen('invoice')}
              className="min-h-[40px] px-4 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#122C52] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              View Invoice
            </button>
          </div>

          {activeOrder.status === 'cancelled' ? (
            <div className="py-10 text-center text-sm text-[#991B1B]">
              This order was cancelled before pickup collection.
            </div>
          ) : (
            <ol className="pt-6 space-y-5">
              {TRACKING_STEPS.map((stepKey, idx) => {
                const meta = ORDER_STATUS_META[stepKey];
                const stepNum = idx + 1;
                const completed = stepNum < currentStep;
                const isCurrent = stepNum === currentStep;
                return (
                  <li key={stepKey} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono font-semibold shrink-0 ${
                          completed
                            ? 'bg-[#0B1F3A] text-[#D4AF63]'
                            : isCurrent
                            ? 'bg-[#D4AF63] text-[#0B1F3A]'
                            : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        {completed ? <CheckCircle2 className="w-4 h-4" /> : stepNum}
                      </div>
                      {idx < TRACKING_STEPS.length - 1 && (
                        <div
                          className={`w-px flex-1 my-1 min-h-[20px] ${
                            completed ? 'bg-[#0B1F3A]' : 'bg-slate-200'
                          }`}
                        />
                      )}
                    </div>
                    <div className="pb-2 min-w-0">
                      <div
                        className={`text-sm font-semibold ${
                          isCurrent || completed ? 'text-[#0B1F3A]' : 'text-slate-400'
                        }`}
                      >
                        {meta.label}
                        {isCurrent && (
                          <span className="ml-2 text-xs font-medium text-[#7A5C1F]">
                            · Current stage
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {stepKey === 'booked' &&
                          `Scheduled for ${activeOrder.pickupDate} (${activeOrder.pickupSlot})`}
                        {stepKey === 'pickup_scheduled' &&
                          (activeOrder.workerName
                            ? `${activeOrder.workerName} assigned for doorstep pickup`
                            : 'Dispatch team assigning nearby pickup executive')}
                        {stepKey === 'picked_up' &&
                          `Collected from ${activeOrder.addressLabel} (${formatDistance(activeOrder.distanceKm)})`}
                        {stepKey === 'weighed' &&
                          (activeOrder.actualWeightKg
                            ? `Verified actual weight: ${formatWeight(activeOrder.actualWeightKg)} (Est. ${formatWeight(activeOrder.estimatedWeightKg)})`
                            : 'Awaiting digital hub scale verification')}
                        {stepKey === 'processing' &&
                          'Color-sorted wash, drying, and tailored steam press in progress'}
                        {stepKey === 'quality_check' &&
                          'Final stain, collar crease, and packaging inspection'}
                        {stepKey === 'out_for_delivery' &&
                          'Garment bundle en route to your doorstep'}
                        {stepKey === 'delivered' &&
                          'Delivered safely. Thank you for choosing SIGNATURE PRESS – Laundry & Fabric Care.'}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <aside className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0B1F3A]">
              Weight &amp; Bill Comparison
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-50 rounded-xl p-3.5">
                <div className="text-[11px] text-slate-500">Estimated</div>
                <div className="font-mono text-base font-semibold text-[#0B1F3A] tabular-nums mt-0.5">
                  {formatWeight(activeOrder.estimatedWeightKg)}
                </div>
                <div className="font-mono text-xs text-slate-600 tabular-nums mt-1">
                  {formatCurrency(activeOrder.estimatedTotal)}
                </div>
              </div>
              <div className="bg-[#FCF9F2] rounded-xl p-3.5 border border-[#D4AF63]/30">
                <div className="text-[11px] text-[#7A5C1F] font-medium">Actual / Final</div>
                <div className="font-mono text-base font-semibold text-[#0B1F3A] tabular-nums mt-0.5">
                  {activeOrder.actualWeightKg
                    ? formatWeight(activeOrder.actualWeightKg)
                    : 'Pending'}
                </div>
                <div className="font-mono text-xs font-semibold text-[#7A5C1F] tabular-nums mt-1">
                  {activeOrder.finalTotal
                    ? formatCurrency(activeOrder.finalTotal)
                    : 'After weighing'}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
              <span className="text-slate-500 flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-[#99742A]" />
                Payment Status ({activeOrder.paymentMethod.toUpperCase()})
              </span>
              <PaymentText status={activeOrder.paymentStatus} />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-[#0B1F3A]">
              Pickup &amp; Specialist Details
            </h3>
            <div className="flex items-start gap-2.5 text-slate-600">
              <MapPin className="w-4 h-4 text-[#99742A] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-[#0B1F3A]">
                  {activeOrder.addressLabel} · {formatDistance(activeOrder.distanceKm)}
                </div>
                <div className="mt-0.5">{activeOrder.addressLine}</div>
              </div>
            </div>
            <div className="flex items-center gap-2.5 text-slate-600">
              <UserCheck className="w-4 h-4 text-[#99742A] shrink-0" />
              <span>
                {activeOrder.workerName
                  ? `Assigned: ${activeOrder.workerName}`
                  : 'Specialist will be assigned shortly'}
              </span>
            </div>
            {activeOrder.workerNote && (
              <div className="rounded-lg bg-slate-50 p-3 text-slate-700 leading-relaxed">
                <span className="font-semibold text-[#0B1F3A]">Hub note:</span>{' '}
                {activeOrder.workerNote}
              </div>
            )}
          </div>

          {canCancel && (
            <button
              onClick={() => cancelOrder(activeOrder.id)}
              className="w-full min-h-[42px] rounded-lg border border-red-200 text-[#B91C1C] text-xs font-semibold hover:bg-red-50 transition-colors cursor-pointer"
            >
              Cancel Order Before Pickup
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}
