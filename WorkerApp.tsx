import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  LogIn,
  MapPin,
  PackageCheck,
  Scale,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  calculateBillBreakdown,
  formatCurrency,
  formatDistance,
  formatWeight,
} from '../../lib/billing';
import type { OrderStatus, WorkerScreen } from '../../types';
import { StatusText } from '../SharedUI';

const WORKER_TABS: { id: WorkerScreen; label: string; icon: typeof ClipboardList }[] = [
  { id: 'queue', label: 'Assigned', icon: ClipboardList },
  { id: 'weighing', label: 'Weigh', icon: Scale },
  { id: 'processing', label: 'Process', icon: Sparkles },
  { id: 'completed', label: 'Done', icon: PackageCheck },
];

const NEXT_STATUS_ACTION: Partial<
  Record<OrderStatus, { next: OrderStatus; label: string }>
> = {
  booked: { next: 'picked_up', label: 'Confirm Pickup' },
  pickup_scheduled: { next: 'picked_up', label: 'Confirm Pickup' },
  picked_up: { next: 'weighed', label: 'Enter Actual Weight' },
  weighed: { next: 'processing', label: 'Start Processing' },
  processing: { next: 'quality_check', label: 'Move to Quality Check' },
  quality_check: { next: 'out_for_delivery', label: 'Out for Delivery' },
  out_for_delivery: { next: 'delivered', label: 'Mark Delivered' },
};

export function WorkerApp() {
  const {
    currentUser,
    openAuthModal,
    orders,
    workers,
    pricing,
    activeWorkerUid,
    setActiveWorkerUid,
    workerScreen,
    setWorkerScreen,
    selectedOrderId,
    submitActualWeight,
    updateOrderStatus,
  } = useApp();

  const isAdmin = currentUser.role === 'admin';
  const isAuthorized =
    currentUser.isLiveFirebase &&
    (currentUser.role === 'worker' || currentUser.role === 'admin');

  const [selectedId, setSelectedId] = useState<string>(selectedOrderId || '');
  const [actualWeightInput, setActualWeightInput] = useState<string>('5.0');
  const [workerNote, setWorkerNote] = useState<string>('');
  const [showAllOrders, setShowAllOrders] = useState<boolean>(isAdmin);

  useEffect(() => {
    if (selectedOrderId) {
      setSelectedId(selectedOrderId);
    }
  }, [selectedOrderId]);

  if (!isAuthorized) {
    return (
      <main className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#0B1F3A] text-[#D4AF63] flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="font-display text-3xl font-semibold text-[#0B1F3A]">
            Worker Panel Access Required
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {currentUser.isLiveFirebase
              ? 'Your account is registered as a Customer. Ask an administrator to add your UID to the workers roster to access assigned hub orders.'
              : 'Sign in with an authorized Worker or Admin Google account to view assigned orders, record actual KG weights, and update processing stages.'}
          </p>
          {!currentUser.isLiveFirebase && (
            <button
              onClick={() => openAuthModal('login')}
              className="min-h-[44px] px-6 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#122C52] inline-flex items-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4 text-[#D4AF63]" />
              Sign In with Google
            </button>
          )}
        </div>
      </main>
    );
  }

  const activeWorker = isAdmin
    ? workers.find((w) => w.uid === activeWorkerUid) || workers[0]
    : undefined;

  const headerName = isAdmin
    ? activeWorker?.displayName || `${currentUser.displayName} (Admin)`
    : currentUser.displayName;
  const headerSubtitle = isAdmin
    ? activeWorker?.roleTitle || 'Administrator supervising hub operations'
    : 'Assigned Fabric Care Specialist';
  const headerZone = isAdmin ? activeWorker?.zone || 'Central Hub' : 'Assigned Route';

  // Firestore rules strictly restrict non-admin workers to orders where workerId == auth.uid
  const scopedOrders = isAdmin
    ? showAllOrders
      ? orders.filter((o) => o.status !== 'cancelled')
      : orders.filter(
          (o) =>
            activeWorker &&
            o.workerId === activeWorker.uid &&
            o.status !== 'cancelled'
        )
    : orders.filter(
        (o) => o.workerId === currentUser.uid && o.status !== 'cancelled'
      );

  const assignedQueue = scopedOrders.filter((o) => o.status !== 'delivered');
  // Per Firestore security rule isValidWorkerTransition, weighing happens when status is 'picked_up'
  const readyToWeigh = scopedOrders.filter((o) => o.status === 'picked_up');
  const awaitingPickup = scopedOrders.filter((o) =>
    ['booked', 'pickup_scheduled'].includes(o.status)
  );
  const inProcessing = scopedOrders.filter((o) =>
    ['weighed', 'processing', 'quality_check', 'out_for_delivery'].includes(o.status)
  );
  const completedOrders = scopedOrders.filter((o) => o.status === 'delivered');

  const weighCandidates = isAdmin ? assignedQueue : readyToWeigh;
  const weighOrder =
    weighCandidates.find((o) => o.id === selectedId) || weighCandidates[0];

  const numericWeight = Math.max(0.1, Number(actualWeightInput) || 0);
  const liveFinalBill = weighOrder
    ? calculateBillBreakdown({
        weightKg: numericWeight,
        ratePerKg: weighOrder.ratePerKg,
        distanceKm: weighOrder.distanceKm,
        pricing: { ...pricing, taxRatePercent: weighOrder.taxRatePercent },
        lockedDeliveryFee: weighOrder.deliveryFee,
      })
    : null;

  const openWeighScreen = (orderId: string, estKg: number) => {
    setSelectedId(orderId);
    setActualWeightInput(estKg.toFixed(1));
    setWorkerNote('');
    setWorkerScreen('weighing');
  };

  const handleWeightSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!weighOrder || numericWeight <= 0) return;
    await submitActualWeight(weighOrder.id, numericWeight, workerNote);
    setWorkerNote('');
    setWorkerScreen('processing');
  };

  return (
    <div className="min-h-[calc(100vh-4rem)]">
      {/* Desktop Top Sub-Nav */}
      <div className="hidden md:flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 lg:px-8 h-12 no-print">
        <div className="flex items-center gap-6 h-full">
          {WORKER_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setWorkerScreen(tab.id)}
              className={`h-full text-xs font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                workerScreen === tab.id
                  ? 'border-[#B8924A] text-[#0B1F3A] font-semibold'
                  : 'border-transparent text-slate-500 hover:text-[#0B1F3A]'
              }`}
            >
              {tab.label} Orders
            </button>
          ))}
        </div>

        {isAdmin && (
          <div className="flex items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-1.5 text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={showAllOrders}
                onChange={(e) => setShowAllOrders(e.target.checked)}
                className="accent-[#0B1F3A]"
              />
              Show all hub orders
            </label>
            {workers.length > 0 && (
              <select
                value={activeWorker?.uid || ''}
                onChange={(e) => setActiveWorkerUid(e.target.value)}
                aria-label="Filter by worker"
                className="min-h-[32px] px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-[#0B1F3A]"
              >
                {workers.map((w) => (
                  <option key={w.uid} value={w.uid}>
                    {w.displayName}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
      </div>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-12 space-y-6">
        {/* Worker Header Strip */}
        <section className="bg-[#0B1F3A] text-white rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#D4AF63] font-medium">
              Worker Operations Panel · {headerZone}
            </p>
            <h1 className="font-display text-3xl font-semibold text-white mt-0.5">
              {headerName}
            </h1>
            <p className="text-xs text-slate-300 mt-1">{headerSubtitle}</p>
          </div>

          <div className="grid grid-cols-3 gap-4 text-center sm:text-right">
            <div>
              <div className="font-mono text-2xl font-semibold text-[#D4AF63] tabular-nums">
                {readyToWeigh.length}
              </div>
              <div className="text-[11px] text-slate-300">To Weigh</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-white tabular-nums">
                {inProcessing.length}
              </div>
              <div className="text-[11px] text-slate-300">Processing</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-white tabular-nums">
                {completedOrders.length}
              </div>
              <div className="text-[11px] text-slate-300">Delivered</div>
            </div>
          </div>
        </section>

        {/* Mobile Admin worker filter */}
        {isAdmin && (
          <div className="md:hidden flex items-center justify-between gap-3">
            {workers.length > 0 ? (
              <select
                value={activeWorker?.uid || ''}
                onChange={(e) => setActiveWorkerUid(e.target.value)}
                aria-label="Select worker"
                className="flex-1 min-h-[40px] px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-[#0B1F3A]"
              >
                {workers.map((w) => (
                  <option key={w.uid} value={w.uid}>
                    Worker: {w.displayName}
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-xs text-slate-500">All hub orders</span>
            )}
            {workers.length > 0 && (
              <button
                onClick={() => setShowAllOrders((v) => !v)}
                className="min-h-[40px] px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-[#0B1F3A] whitespace-nowrap cursor-pointer"
              >
                {showAllOrders ? 'All Orders' : 'Selected Only'}
              </button>
            )}
          </div>
        )}

        {/* QUEUE SCREEN */}
        {workerScreen === 'queue' && (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#0B1F3A]">
              Assigned Orders ({assignedQueue.length})
            </h2>
            {assignedQueue.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-1.5">
                <ClipboardList className="w-7 h-7 text-slate-300 mx-auto mb-1" />
                <p className="text-sm font-medium text-[#0B1F3A]">
                  No active orders assigned right now
                </p>
                <p className="text-xs text-slate-500">
                  When an administrator assigns a pickup to your account, it will appear here immediately.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {assignedQueue.map((order) => {
                  const action = NEXT_STATUS_ACTION[order.status];
                  const canWeighNow = order.status === 'picked_up' || isAdmin;
                  return (
                    <article
                      key={order.id}
                      className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-mono text-xs font-semibold text-[#7A5C1F]">
                              {order.orderCode}
                            </div>
                            <h3 className="text-base font-semibold text-[#0B1F3A]">
                              {order.customerName}
                            </h3>
                          </div>
                          <StatusText status={order.status} compact />
                        </div>
                        <div className="text-xs text-slate-600 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#99742A] shrink-0" />
                          <span className="truncate">
                            {order.addressLine} ({formatDistance(order.distanceKm)})
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 font-mono pt-1">
                          <span>{order.serviceName}</span>
                          <span aria-hidden="true">·</span>
                          <span>Est {formatWeight(order.estimatedWeightKg)}</span>
                          {order.actualWeightKg && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[#0B1F3A]">
                                Act {formatWeight(order.actualWeightKg)}
                              </span>
                            </>
                          )}
                        </div>
                        {order.notes && (
                          <div className="text-xs bg-slate-50 rounded-lg p-2.5 text-slate-700">
                            {order.notes}
                          </div>
                        )}
                      </div>

                      <div className="flex gap-2 pt-2 border-t border-slate-100">
                        {canWeighNow && (
                          <button
                            onClick={() =>
                              openWeighScreen(
                                order.id,
                                order.actualWeightKg ?? order.estimatedWeightKg
                              )
                            }
                            className="flex-1 min-h-[42px] rounded-lg border border-[#0B1F3A] text-[#0B1F3A] text-xs font-semibold hover:bg-slate-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Scale className="w-3.5 h-3.5" />
                            {typeof order.actualWeightKg === 'number'
                              ? 'Update Weight'
                              : 'Enter Weight'}
                          </button>
                        )}
                        {action && (
                          <button
                            onClick={() => {
                              if (action.next === 'weighed') {
                                openWeighScreen(order.id, order.estimatedWeightKg);
                              } else {
                                updateOrderStatus(order.id, action.next);
                              }
                            }}
                            className="flex-1 min-h-[42px] rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#122C52] inline-flex items-center justify-center gap-1 cursor-pointer"
                          >
                            {action.label}
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* WEIGHT ENTRY SCREEN */}
        {workerScreen === 'weighing' && (
          !weighOrder || !liveFinalBill ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
              <Scale className="w-7 h-7 text-slate-300 mx-auto" />
              <p className="text-sm font-medium text-[#0B1F3A]">
                No orders ready for scale entry
              </p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {awaitingPickup.length > 0
                  ? `Confirm pickup for ${awaitingPickup.length} awaiting order(s) first so they can be weighed securely.`
                  : 'Picked-up orders assigned to you will appear here for digital scale measurement and final billing.'}
              </p>
              {awaitingPickup.length > 0 && (
                <button
                  onClick={() => setWorkerScreen('queue')}
                  className="mt-2 min-h-[40px] px-4 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold cursor-pointer"
                >
                  Go to Assigned Orders
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleWeightSubmit}
                className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
              >
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1.5">
                    Select Order to Weigh
                  </label>
                  <select
                    value={weighOrder.id}
                    onChange={(e) => {
                      const next = weighCandidates.find((o) => o.id === e.target.value);
                      if (next) {
                        setSelectedId(next.id);
                        setActualWeightInput(
                          (next.actualWeightKg ?? next.estimatedWeightKg).toFixed(1)
                        );
                      }
                    }}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-medium text-[#0B1F3A]"
                  >
                    {weighCandidates.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.orderCode} · {o.customerName} ({o.serviceName})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="bg-[#0B1F3A] rounded-2xl p-6 text-center text-white">
                  <div className="text-xs text-[#D4AF63] font-medium mb-2">
                    Digital Scale Reading (KG)
                  </div>
                  <div className="flex items-center justify-center gap-3">
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      max="150"
                      value={actualWeightInput}
                      onChange={(e) => setActualWeightInput(e.target.value)}
                      aria-label="Actual weight in kilograms"
                      className="w-40 bg-white/10 border border-white/25 rounded-xl px-4 py-3 text-center font-mono text-4xl font-semibold text-[#D4AF63] tabular-nums focus:outline-none focus:border-[#D4AF63]"
                    />
                    <span className="font-mono text-xl text-slate-300">kg</span>
                  </div>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    {[-1, -0.5, -0.1, 0.1, 0.5, 1].map((delta) => (
                      <button
                        key={delta}
                        type="button"
                        onClick={() =>
                          setActualWeightInput((prev) =>
                            Math.max(0.1, (Number(prev) || 0) + delta).toFixed(1)
                          )
                        }
                        className="min-h-[36px] px-3 rounded-lg bg-white/10 text-xs font-mono hover:bg-white/20 cursor-pointer"
                      >
                        {delta > 0 ? `+${delta}` : delta}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1.5">
                    Weighing &amp; Inspection Note
                  </label>
                  <textarea
                    rows={2}
                    maxLength={300}
                    value={workerNote}
                    onChange={(e) => setWorkerNote(e.target.value)}
                    placeholder="Fabric care notes or stain inspection details..."
                    className="w-full p-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0B1F3A]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[48px] rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#122C52] transition-colors cursor-pointer"
                >
                  Confirm Weight &amp; Finalize Bill ({formatCurrency(liveFinalBill.total)})
                </button>
              </form>

              <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[#0B1F3A]">
                  Final Bill Preview
                </h2>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-slate-50 rounded-xl p-3.5">
                    <div className="text-slate-500">Customer Est.</div>
                    <div className="font-mono text-lg font-semibold text-[#0B1F3A] tabular-nums mt-0.5">
                      {formatWeight(weighOrder.estimatedWeightKg)}
                    </div>
                    <div className="font-mono text-slate-600 tabular-nums mt-0.5">
                      {formatCurrency(weighOrder.estimatedTotal)}
                    </div>
                  </div>
                  <div className="bg-[#FCF9F2] border border-[#D4AF63]/40 rounded-xl p-3.5">
                    <div className="text-[#7A5C1F] font-medium">Actual Measured</div>
                    <div className="font-mono text-lg font-semibold text-[#0B1F3A] tabular-nums mt-0.5">
                      {formatWeight(numericWeight)}
                    </div>
                    <div className="font-mono font-semibold text-[#7A5C1F] tabular-nums mt-0.5">
                      {formatCurrency(liveFinalBill.total)}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-slate-100 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">
                      {weighOrder.serviceName} ({formatWeight(liveFinalBill.billableWeightKg)} ×{' '}
                      {formatCurrency(weighOrder.ratePerKg)})
                    </span>
                    <span className="font-mono tabular-nums text-[#0B1F3A]">
                      {formatCurrency(liveFinalBill.serviceSubtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">
                      Pickup &amp; Delivery ({formatDistance(weighOrder.distanceKm)})
                    </span>
                    <span className="font-mono tabular-nums text-[#0B1F3A]">
                      {formatCurrency(liveFinalBill.deliveryFee)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">
                      GST / Tax ({weighOrder.taxRatePercent}%)
                    </span>
                    <span className="font-mono tabular-nums text-[#0B1F3A]">
                      {formatCurrency(liveFinalBill.taxAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-3 border-t border-slate-200 items-baseline">
                    <span className="text-sm font-semibold text-[#0B1F3A]">
                      Final Payable Bill
                    </span>
                    <span className="font-mono text-2xl font-semibold text-[#0B1F3A] tabular-nums">
                      {formatCurrency(liveFinalBill.total)}
                    </span>
                  </div>
                </div>
              </aside>
            </div>
          )
        )}

        {/* PROCESSING STATUS SCREEN */}
        {workerScreen === 'processing' && (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#0B1F3A]">
              In-Hub Processing &amp; Delivery ({inProcessing.length})
            </h2>
            {inProcessing.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
                No orders currently in processing.
              </div>
            ) : (
              <div className="space-y-3">
                {inProcessing.map((o) => {
                  const action = NEXT_STATUS_ACTION[o.status];
                  return (
                    <div
                      key={o.id}
                      className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono font-semibold text-[#0B1F3A]">
                            {o.orderCode}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-slate-700">{o.customerName}</span>
                          <span aria-hidden="true">·</span>
                          <StatusText status={o.status} compact />
                        </div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums">
                          {o.serviceName} · Actual{' '}
                          {o.actualWeightKg ? formatWeight(o.actualWeightKg) : 'pending'} ·
                          Final {formatCurrency(o.finalTotal ?? o.estimatedTotal)}
                        </div>
                        {o.workerNote && (
                          <div className="text-xs text-slate-600">{o.workerNote}</div>
                        )}
                      </div>
                      {action && (
                        <button
                          onClick={() => updateOrderStatus(o.id, action.next)}
                          className="min-h-[42px] px-5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#122C52] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          {action.label}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* COMPLETED SCREEN */}
        {workerScreen === 'completed' && (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#0B1F3A]">
              Delivered Orders ({completedOrders.length})
            </h2>
            {completedOrders.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
                No completed deliveries recorded yet.
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
                {completedOrders.map((o) => (
                  <div
                    key={o.id}
                    className="p-5 flex items-center justify-between gap-4 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                        <span className="font-mono font-semibold text-[#0B1F3A]">
                          {o.orderCode}
                        </span>
                        <span className="text-slate-600">{o.customerName}</span>
                      </div>
                      <div className="text-slate-500 mt-1 font-mono tabular-nums">
                        {o.serviceName} · {formatWeight(o.actualWeightKg ?? o.estimatedWeightKg)}
                      </div>
                    </div>
                    <div className="font-mono text-sm font-semibold text-[#0B1F3A] tabular-nums">
                      {formatCurrency(o.finalTotal ?? o.estimatedTotal)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Worker mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe no-print"
      >
        <div className="grid grid-cols-4 h-15">
          {WORKER_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = workerScreen === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setWorkerScreen(tab.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] cursor-pointer ${
                  active ? 'text-[#0B1F3A]' : 'text-slate-400'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'text-[#B8924A]' : ''}`} />
                <span className={`text-[10px] ${active ? 'font-semibold' : 'font-medium'}`}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
