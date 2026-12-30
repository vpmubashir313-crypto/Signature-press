import { useState } from 'react';
import { FileText, Scale, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  formatCurrency,
  formatDistance,
  formatWeight,
  ORDER_STATUS_META,
} from '../../lib/billing';
import type { OrderStatus } from '../../types';
import { PaymentText } from '../SharedUI';

const ALL_STATUSES: OrderStatus[] = [
  'booked',
  'pickup_scheduled',
  'picked_up',
  'weighed',
  'processing',
  'quality_check',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

export function AdminOrders() {
  const {
    orders,
    workers,
    assignWorkerToOrder,
    updateOrderStatus,
    setSelectedOrderId,
    setActiveRole,
    setCustomerScreen,
    setWorkerScreen,
  } = useApp();

  const [queryText, setQueryText] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');

  const filtered = orders.filter((o) => {
    const matchesStatus = statusFilter === 'all' || o.status === statusFilter;
    const q = queryText.trim().toLowerCase();
    const matchesText =
      !q ||
      o.orderCode.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.serviceName.toLowerCase().includes(q);
    return matchesStatus && matchesText;
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#7A5C1F] mb-1">
          Order Dispatch &amp; Lifecycle Control
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B1F3A]">
          Orders Ledger
        </h1>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search order code, customer, or service..."
            className="w-full min-h-[42px] pl-10 pr-4 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-[#0B1F3A]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'booked', label: 'Booked' },
              { id: 'picked_up', label: 'Picked Up' },
              { id: 'weighed', label: 'Weighed' },
              { id: 'processing', label: 'Processing' },
              { id: 'out_for_delivery', label: 'Delivery' },
              { id: 'delivered', label: 'Delivered' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-left">
                <th className="py-3 px-4 font-medium">Order</th>
                <th className="py-3 px-3 font-medium">Customer &amp; Distance</th>
                <th className="py-3 px-3 font-medium">Service</th>
                <th className="py-3 px-3 font-medium text-right">Est / Actual</th>
                <th className="py-3 px-3 font-medium text-right">Bill</th>
                <th className="py-3 px-3 font-medium">Assigned Worker</th>
                <th className="py-3 px-3 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    {orders.length === 0
                      ? 'No orders recorded in Firestore yet.'
                      : 'No matching orders found. Adjust your search or filter.'}
                  </td>
                </tr>
              ) : (
                filtered.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-mono font-semibold text-[#0B1F3A]">
                        {order.orderCode}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {order.pickupDate}
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-semibold text-[#0B1F3A]">
                        {order.customerName}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                        {order.addressLabel} · {formatDistance(order.distanceKm)}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-slate-700 whitespace-nowrap">
                      {order.serviceName}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      <div className="text-slate-500">
                        Est {formatWeight(order.estimatedWeightKg)}
                      </div>
                      <div className="font-semibold text-[#0B1F3A]">
                        {order.actualWeightKg
                          ? `Act ${formatWeight(order.actualWeightKg)}`
                          : 'Unweighed'}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      <div className="font-semibold text-[#0B1F3A]">
                        {formatCurrency(order.finalTotal ?? order.estimatedTotal)}
                      </div>
                      <div className="mt-0.5 flex justify-end">
                        <PaymentText status={order.paymentStatus} />
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <select
                        value={order.workerId || ''}
                        onChange={(e) => {
                          if (e.target.value) {
                            assignWorkerToOrder(order.id, e.target.value);
                          }
                        }}
                        aria-label={`Assign worker for ${order.orderCode}`}
                        className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-[#0B1F3A]"
                      >
                        <option value="">Unassigned</option>
                        {workers.map((w) => (
                          <option key={w.uid} value={w.uid}>
                            {w.displayName}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-3">
                      <select
                        value={order.status}
                        onChange={(e) =>
                          updateOrderStatus(order.id, e.target.value as OrderStatus)
                        }
                        aria-label={`Status for ${order.orderCode}`}
                        className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-[#0B1F3A]"
                      >
                        {ALL_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {ORDER_STATUS_META[st].short}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {order.status !== 'cancelled' && order.status !== 'delivered' && (
                          <button
                            onClick={() => {
                              setSelectedOrderId(order.id);
                              setActiveRole('worker');
                              setWorkerScreen('weighing');
                            }}
                            className="min-h-[34px] px-2.5 rounded-lg border border-[#D4AF63]/60 text-[#7A5C1F] hover:bg-[#FCF9F2] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <Scale className="w-3.5 h-3.5" />
                            Weigh
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setSelectedOrderId(order.id);
                            setActiveRole('customer');
                            setCustomerScreen('invoice');
                          }}
                          className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 text-[#0B1F3A] hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          View
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
