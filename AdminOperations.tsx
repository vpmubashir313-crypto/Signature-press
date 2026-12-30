import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, CreditCard, MapPin, Plus, Receipt, Truck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  EXPENSE_CATEGORY_LABELS,
  formatCurrency,
  formatDistance,
} from '../../lib/billing';
import type { ExpenseCategory } from '../../types';
import { PaymentText, StatusText } from '../SharedUI';

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function AdminLogistics() {
  const { orders, updateOrderStatus } = useApp();
  const pickups = orders.filter((o) =>
    ['booked', 'pickup_scheduled'].includes(o.status)
  );
  const deliveries = orders.filter((o) =>
    ['quality_check', 'out_for_delivery'].includes(o.status)
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#7A5C1F] mb-1">
          Within 10 KM Service Radius
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B1F3A]">
          Pickup &amp; Delivery Dispatch
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pickups Queue */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-display text-2xl font-semibold text-[#0B1F3A]">
              Scheduled Pickups ({pickups.length})
            </h2>
            <Truck className="w-4 h-4 text-[#99742A]" />
          </div>
          {pickups.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              No pending pickups queued right now.
            </p>
          ) : (
            <div className="space-y-3">
              {pickups.map((o) => (
                <div
                  key={o.id}
                  className="border border-slate-200 rounded-xl p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono text-xs font-semibold text-[#0B1F3A]">
                        {o.orderCode} · {o.customerName}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#99742A]" />
                        {o.addressLabel} · {formatDistance(o.distanceKm)}
                      </div>
                    </div>
                    <StatusText status={o.status} compact />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-600 pt-2 border-t border-slate-100">
                    <span>
                      {o.pickupDate} · {o.pickupSlot}
                    </span>
                    <button
                      onClick={() => updateOrderStatus(o.id, 'picked_up')}
                      className="min-h-[34px] px-3 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      Mark Picked Up
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Deliveries Queue */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-display text-2xl font-semibold text-[#0B1F3A]">
              Ready &amp; Out for Delivery ({deliveries.length})
            </h2>
            <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
          </div>
          {deliveries.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              No bundles currently awaiting delivery dispatch.
            </p>
          ) : (
            <div className="space-y-3">
              {deliveries.map((o) => (
                <div
                  key={o.id}
                  className="border border-slate-200 rounded-xl p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono text-xs font-semibold text-[#0B1F3A]">
                        {o.orderCode} · {o.customerName}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {o.workerName || 'Unassigned'} · {formatDistance(o.distanceKm)}
                      </div>
                    </div>
                    <StatusText status={o.status} compact />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-600 pt-2 border-t border-slate-100">
                    <span className="font-mono font-semibold text-[#0B1F3A]">
                      Bill {formatCurrency(o.finalTotal ?? o.estimatedTotal)}
                    </span>
                    <button
                      onClick={() =>
                        updateOrderStatus(
                          o.id,
                          o.status === 'quality_check' ? 'out_for_delivery' : 'delivered'
                        )
                      }
                      className="min-h-[34px] px-3 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold cursor-pointer"
                    >
                      {o.status === 'quality_check' ? 'Dispatch Delivery' : 'Confirm Delivered'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export function AdminPayments() {
  const { orders, payments, markPaymentStatus } = useApp();
  const [filter, setFilter] = useState<'all' | 'paid' | 'pending'>('all');

  const list = orders.filter((o) => filter === 'all' || o.paymentStatus === filter);
  const collected = orders
    .filter((o) => o.paymentStatus === 'paid')
    .reduce((sum, o) => sum + (o.finalTotal ?? o.estimatedTotal), 0);
  const pending = orders
    .filter((o) => o.paymentStatus === 'pending' && o.status !== 'cancelled')
    .reduce((sum, o) => sum + (o.finalTotal ?? o.estimatedTotal), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#7A5C1F] mb-1">
            Collections &amp; Receivables
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B1F3A]">
            Payments
          </h1>
        </div>

        <div className="flex gap-1.5 bg-white border border-slate-200 p-1 rounded-xl">
          {(['all', 'paid', 'pending'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`min-h-[34px] px-3.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                filter === tab ? 'bg-[#0B1F3A] text-white' : 'text-slate-600'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Collected Payments</div>
          <div className="font-mono text-2xl font-semibold text-[#15803D] tabular-nums mt-1">
            {formatCurrency(collected)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Pending Receivables</div>
          <div className="font-mono text-2xl font-semibold text-[#9A3412] tabular-nums mt-1">
            {formatCurrency(pending)}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-left">
                <th className="py-3 px-5 font-medium">Order</th>
                <th className="py-3 px-3 font-medium">Customer</th>
                <th className="py-3 px-3 font-medium">Method</th>
                <th className="py-3 px-3 font-medium text-right">Amount</th>
                <th className="py-3 px-3 font-medium">Status</th>
                <th className="py-3 px-5 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    <CreditCard className="w-6 h-6 text-slate-300 mx-auto mb-2" />
                    No payment records match this view yet.
                  </td>
                </tr>
              ) : (
                list.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5 font-mono font-semibold text-[#0B1F3A]">
                      {o.orderCode}
                    </td>
                    <td className="py-3 px-3 text-slate-700">{o.customerName}</td>
                    <td className="py-3 px-3 font-mono text-slate-600 uppercase">
                      {o.paymentMethod}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-[#0B1F3A]">
                      {formatCurrency(o.finalTotal ?? o.estimatedTotal)}
                    </td>
                    <td className="py-3 px-3">
                      <PaymentText status={o.paymentStatus} />
                    </td>
                    <td className="py-3 px-5 text-right">
                      {o.paymentStatus === 'pending' && o.status !== 'cancelled' ? (
                        <button
                          onClick={() => markPaymentStatus(o.id, 'paid')}
                          className="min-h-[32px] px-3 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold cursor-pointer"
                        >
                          Mark Paid
                        </button>
                      ) : (
                        <span className="text-slate-400">
                          {o.status === 'cancelled' ? 'Cancelled' : 'Settled'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-[#0B1F3A]">
            Firestore Payment Ledger ({payments.length})
          </h2>
          <span className="text-[11px] text-slate-500">
            Written atomically when payments are settled
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-left">
                <th className="py-2.5 px-5 font-medium">Payment ID</th>
                <th className="py-2.5 px-3 font-medium">Order</th>
                <th className="py-2.5 px-3 font-medium">Method</th>
                <th className="py-2.5 px-3 font-medium text-right">Amount</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 px-5 font-medium text-right">Recorded</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No settled payment entries recorded in Firestore yet.
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5 font-mono text-slate-600">{p.id}</td>
                    <td className="py-3 px-3 font-mono font-semibold text-[#0B1F3A]">
                      {p.orderCode}
                    </td>
                    <td className="py-3 px-3 font-mono uppercase text-slate-600">
                      {p.method}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-[#0B1F3A]">
                      {formatCurrency(p.amount)}
                    </td>
                    <td className="py-3 px-3">
                      <PaymentText status={p.status} />
                    </td>
                    <td className="py-3 px-5 text-right font-mono text-slate-500">
                      {p.recordedAt ? p.recordedAt.slice(0, 10) : '—'}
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

export function AdminExpenses() {
  const { expenses, addExpense } = useApp();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('detergents');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayIsoDate);
  const [notes, setNotes] = useState('');

  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (title.trim().length < 2 || !numeric || numeric <= 0) return;
    await addExpense({ title, category, amount: numeric, date, notes });
    setTitle('');
    setAmount('');
    setNotes('');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#7A5C1F] mb-1">
            Supplies, Utilities &amp; Fleet Costs
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B1F3A]">
            Expenses
          </h1>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-500">Total Recorded</div>
          <div className="font-mono text-2xl font-semibold text-[#0B1F3A] tabular-nums">
            {formatCurrency(totalExpenses)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-left">
                  <th className="py-3 px-5 font-medium">Expense</th>
                  <th className="py-3 px-3 font-medium">Category</th>
                  <th className="py-3 px-3 font-medium">Date</th>
                  <th className="py-3 px-5 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expenses.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-slate-500">
                      <Receipt className="w-6 h-6 text-slate-300 mx-auto mb-2" />
                      No operating expenses recorded yet.
                    </td>
                  </tr>
                ) : (
                  expenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5">
                        <div className="font-semibold text-[#0B1F3A]">{exp.title}</div>
                        {exp.notes && (
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {exp.notes}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-slate-600">
                        {EXPENSE_CATEGORY_LABELS[exp.category]}
                      </td>
                      <td className="py-3.5 px-3 font-mono text-slate-500">{exp.date}</td>
                      <td className="py-3.5 px-5 text-right font-mono font-semibold tabular-nums text-[#0B1F3A]">
                        {formatCurrency(exp.amount)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-display text-2xl font-semibold text-[#0B1F3A]">
            Record Expense
          </h2>
          <div>
            <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
              Description
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Steam iron pad replacement"
              className="w-full min-h-[42px] px-3.5 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="w-full min-h-[42px] px-3 rounded-lg border border-slate-300 text-sm bg-white"
            >
              {(Object.keys(EXPENSE_CATEGORY_LABELS) as ExpenseCategory[]).map((key) => (
                <option key={key} value={key}>
                  {EXPENSE_CATEGORY_LABELS[key]}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                Amount (₹)
              </label>
              <input
                type="number"
                min={1}
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="1500"
                className="w-full min-h-[42px] px-3 rounded-lg border border-slate-300 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-lg border border-slate-300 text-xs font-mono"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
              Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Vendor or invoice ref"
              className="w-full min-h-[42px] px-3.5 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full min-h-[44px] rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#122C52] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Expense
          </button>
        </form>
      </div>
    </div>
  );
}
