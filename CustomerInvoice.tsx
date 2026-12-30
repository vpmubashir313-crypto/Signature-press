import { ArrowLeft, FileText, Printer } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  formatCurrencyExact,
  formatDistance,
  formatWeight,
} from '../../lib/billing';
import { BrandMark, DemoPricingNotice, PaymentText } from '../SharedUI';

export function CustomerInvoice() {
  const {
    orders,
    catalogSynced,
    selectedOrderId,
    setSelectedOrderId,
    setCustomerScreen,
    currentUser,
    setActiveRole,
  } = useApp();
  const order = orders.find((o) => o.id === selectedOrderId) || orders[0];

  if (!order) {
    return (
      <div className="space-y-6 pb-10">
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center max-w-2xl mx-auto">
          <FileText className="w-8 h-8 text-[#99742A] mx-auto mb-3" />
          <h1 className="font-display text-2xl font-semibold text-[#0B1F3A]">
            No invoices available yet
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Invoices are generated automatically once an order is booked and updated after
            actual weight verification.
          </p>
          <button
            onClick={() => setCustomerScreen('booking')}
            className="mt-5 min-h-[42px] px-5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold cursor-pointer"
          >
            Schedule a Pickup
          </button>
        </div>
      </div>
    );
  }

  const isFinalized =
    typeof order.actualWeightKg === 'number' && typeof order.finalTotal === 'number';
  const billedWeight = isFinalized ? order.actualWeightKg! : order.estimatedWeightKg;
  const serviceSubtotal = billedWeight * order.ratePerKg;
  const taxableBase = serviceSubtotal + order.deliveryFee;
  const taxAmount = (taxableBase * order.taxRatePercent) / 100;
  const totalAmount = isFinalized ? order.finalTotal! : order.estimatedTotal;

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-3">
          <button
            onClick={() =>
              currentUser.role === 'admin'
                ? setActiveRole('admin')
                : setCustomerScreen('tracking')
            }
            className="min-h-[40px] px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>
          <select
            value={order.id}
            onChange={(e) => setSelectedOrderId(e.target.value)}
            aria-label="Select invoice order"
            className="min-h-[40px] px-3 rounded-lg border border-slate-200 bg-white text-xs font-mono text-[#0B1F3A]"
          >
            {orders.map((o) => (
              <option key={o.id} value={o.id}>
                {o.orderCode} · {o.serviceName}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={() => window.print()}
          className="min-h-[40px] px-4 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#122C52] inline-flex items-center gap-2 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          Print / Save PDF
        </button>
      </div>

      {/* Crisp Luxury Atelier Invoice */}
      <article className="bg-white border border-slate-200 rounded-2xl overflow-hidden max-w-3xl mx-auto">
        <header className="bg-[#0B1F3A] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <BrandMark tone="light" />
            <p className="text-xs text-slate-300 mt-2">
              SIGNATURE PRESS – Laundry &amp; Fabric Care · Central Processing Hub
            </p>
          </div>
          <div className="sm:text-right">
            <div className="text-xs text-[#D4AF63] font-medium">
              {isFinalized ? 'Final Tax Invoice' : 'Estimated Proforma Bill'}
            </div>
            <div className="font-mono text-2xl font-semibold tabular-nums mt-0.5">
              INV-{order.orderCode}
            </div>
            <div className="text-xs text-slate-300 font-mono mt-0.5">
              Date: {order.pickupDate}
            </div>
          </div>
        </header>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-6 border-b border-slate-200 text-xs">
            <div>
              <div className="text-slate-400 font-medium mb-1">Billed To</div>
              <div className="text-sm font-semibold text-[#0B1F3A]">
                {order.customerName}
              </div>
              <div className="text-slate-600 mt-1">{order.addressLine}</div>
            </div>
            <div className="sm:text-right space-y-1">
              <div className="text-slate-400 font-medium mb-1">Service Metadata</div>
              <div className="text-slate-700">
                Pickup Slot: <span className="font-medium">{order.pickupSlot}</span>
              </div>
              <div className="text-slate-700">
                Hub Distance:{' '}
                <span className="font-mono font-medium tabular-nums">
                  {formatDistance(order.distanceKm)}
                </span>
              </div>
              <div className="flex sm:justify-end items-center gap-2 pt-1">
                <span className="text-slate-500">Payment:</span>
                <PaymentText status={order.paymentStatus} />
                <span className="text-slate-400 font-mono">
                  ({order.paymentMethod.toUpperCase()})
                </span>
              </div>
              {order.paymentStatus === 'paid' && (
                <div className="text-[11px] text-slate-500 font-mono">
                  Ref: pay-{order.id}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 bg-[#F7F8FA] rounded-xl p-4 text-xs">
            <div>
              <div className="text-slate-500">Estimated Weight</div>
              <div className="font-mono text-base font-semibold text-[#0B1F3A] tabular-nums mt-0.5">
                {formatWeight(order.estimatedWeightKg)}
              </div>
            </div>
            <div>
              <div className="text-slate-500">Actual Scale Weight</div>
              <div className="font-mono text-base font-semibold text-[#7A5C1F] tabular-nums mt-0.5">
                {isFinalized ? formatWeight(order.actualWeightKg!) : 'Pending'}
              </div>
            </div>
            <div>
              <div className="text-slate-500">Weight Variance</div>
              <div className="font-mono text-base font-semibold text-[#0B1F3A] tabular-nums mt-0.5">
                {isFinalized
                  ? `${order.actualWeightKg! - order.estimatedWeightKg >= 0 ? '+' : ''}${(
                      order.actualWeightKg! - order.estimatedWeightKg
                    ).toFixed(1)} kg`
                  : '—'}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500 text-left">
                  <th className="py-2.5 pr-4 font-medium">Description</th>
                  <th className="py-2.5 px-3 font-medium text-right">Qty / Dist</th>
                  <th className="py-2.5 px-3 font-medium text-right">Rate</th>
                  <th className="py-2.5 pl-4 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                <tr>
                  <td className="py-3.5 pr-4">
                    <div className="font-semibold text-[#0B1F3A]">
                      {order.serviceName}
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      {isFinalized
                        ? 'Billed on verified actual weight'
                        : 'Provisional booking estimate'}
                    </div>
                  </td>
                  <td className="py-3.5 px-3 font-mono text-right tabular-nums">
                    {formatWeight(billedWeight)}
                  </td>
                  <td className="py-3.5 px-3 font-mono text-right tabular-nums">
                    {formatCurrencyExact(order.ratePerKg)}/kg
                  </td>
                  <td className="py-3.5 pl-4 font-mono font-semibold text-right text-[#0B1F3A] tabular-nums">
                    {formatCurrencyExact(serviceSubtotal)}
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 pr-4">
                    <div className="font-semibold text-[#0B1F3A]">
                      Pickup &amp; Delivery Logistics
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      Round-trip within 10 KM service radius
                    </div>
                  </td>
                  <td className="py-3.5 px-3 font-mono text-right tabular-nums">
                    {formatDistance(order.distanceKm)}
                  </td>
                  <td className="py-3.5 px-3 font-mono text-right tabular-nums">
                    {order.deliveryFee === 0 ? 'Complimentary' : 'Zone fee'}
                  </td>
                  <td className="py-3.5 pl-4 font-mono font-semibold text-right text-[#0B1F3A] tabular-nums">
                    {formatCurrencyExact(order.deliveryFee)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-200">
            <div className="w-full sm:w-72 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">
                  {formatCurrencyExact(taxableBase)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Tax / GST ({order.taxRatePercent}%)</span>
                <span className="font-mono tabular-nums">
                  {formatCurrencyExact(taxAmount)}
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-3 border-t border-slate-200">
                <span className="text-sm font-semibold text-[#0B1F3A]">
                  {isFinalized ? 'Final Amount' : 'Estimated Total'}
                </span>
                <span className="font-mono text-2xl font-semibold text-[#0B1F3A] tabular-nums">
                  {formatCurrencyExact(totalAmount)}
                </span>
              </div>
            </div>
          </div>

          {!isFinalized && (
            <p className="text-[11px] text-[#7A5C1F] bg-[#FCF9F2] rounded-lg px-4 py-3 border border-[#D4AF63]/30">
              Note: This is an estimated invoice based on your booking weight. Once the
              assigned worker submits the verified hub scale reading, your final invoice
              will update automatically.
            </p>
          )}
          {!catalogSynced && <DemoPricingNotice compact />}
        </div>
      </article>
    </div>
  );
}
