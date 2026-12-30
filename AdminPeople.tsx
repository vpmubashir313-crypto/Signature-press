import React, { useState } from 'react';
import { Phone, Plus, Shield, Star, User, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrency } from '../../lib/billing';

export function AdminCustomers() {
  const { customers, orders } = useApp();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#7A5C1F] mb-1">
          Customer Directory &amp; Lifetime Value
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B1F3A]">
          Customers
        </h1>
        <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
          <Shield className="w-3.5 h-3.5 text-[#99742A]" />
          Private email and phone details are isolated in a protected subcollection accessible only to the account owner and admins.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-left">
                <th className="py-3 px-5 font-medium">Customer</th>
                <th className="py-3 px-3 font-medium">Private Contact</th>
                <th className="py-3 px-3 font-medium">Joined</th>
                <th className="py-3 px-3 font-medium text-right">Orders</th>
                <th className="py-3 px-5 font-medium text-right">Lifetime Spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500">
                    <Users className="w-6 h-6 text-slate-300 mx-auto mb-2" />
                    No registered customers yet.
                  </td>
                </tr>
              ) : (
                customers.map((c) => {
                  const custOrders = orders.filter((o) => o.ownerId === c.uid);
                  const spend = custOrders.reduce(
                    (sum, o) => sum + (o.finalTotal ?? o.estimatedTotal),
                    0
                  );
                  return (
                    <tr key={c.uid} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#0B1F3A] text-[#D4AF63] flex items-center justify-center font-semibold text-xs shrink-0">
                            {c.displayName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-semibold text-[#0B1F3A]">
                              {c.displayName}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono">
                              {c.uid.slice(0, 12)}…
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Shield className="w-3 h-3 text-[#99742A]" />
                          {c.email || 'Protected PII'}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 font-mono text-slate-500">
                        {c.joinedDate || '—'}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums font-semibold text-[#0B1F3A]">
                        {custOrders.length}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono tabular-nums font-semibold text-[#0B1F3A]">
                        {formatCurrency(spend)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminWorkers() {
  const { workers, orders, addWorker, toggleWorkerStatus, setActiveWorkerUid, setActiveRole } =
    useApp();

  const [authUid, setAuthUid] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [roleTitle, setRoleTitle] = useState('Fabric Care Specialist');
  const [zone, setZone] = useState('');

  const handleAddWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (displayName.trim().length < 2) return;
    await addWorker({
      uid: authUid.trim() || undefined,
      displayName,
      phone,
      roleTitle,
      zone,
    });
    setAuthUid('');
    setDisplayName('');
    setPhone('');
    setZone('');
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#7A5C1F] mb-1">
          Press Specialists &amp; Pickup Fleet
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B1F3A]">
          Workers Roster
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          {workers.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
              <User className="w-7 h-7 text-slate-300 mx-auto" />
              <p className="text-sm font-medium text-[#0B1F3A]">
                No staff members added yet
              </p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Add a worker using their Firebase Auth UID so they can sign in with Google and access assigned orders in the Worker Panel.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {workers.map((w) => {
                const assignedCount = orders.filter(
                  (o) =>
                    o.workerId === w.uid &&
                    !['delivered', 'cancelled'].includes(o.status)
                ).length;
                return (
                  <div
                    key={w.uid}
                    className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#0B1F3A] text-[#D4AF63] flex items-center justify-center shrink-0">
                          <User className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-[#0B1F3A] truncate">
                            {w.displayName}
                          </div>
                          <div className="text-xs text-slate-500 truncate">{w.roleTitle}</div>
                        </div>
                      </div>
                      <button
                        onClick={() => toggleWorkerStatus(w.uid)}
                        className={`text-xs font-semibold px-2.5 py-1 rounded-md border cursor-pointer whitespace-nowrap ${
                          w.status === 'Active'
                            ? 'text-[#15803D] border-green-200 bg-green-50'
                            : w.status === 'On Route'
                            ? 'text-[#7A5C1F] border-[#D4AF63]/50 bg-[#FCF9F2]'
                            : 'text-slate-500 border-slate-200 bg-slate-50'
                        }`}
                      >
                        {w.status}
                      </button>
                    </div>

                    <div className="text-xs text-slate-600 space-y-1.5 pt-2 border-t border-slate-100">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono truncate">
                          <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          {w.phone || 'Not listed'}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#0B1F3A] shrink-0">
                          <Star className="w-3.5 h-3.5 text-[#B8924A] fill-[#B8924A]" />
                          {w.rating > 0 ? w.rating.toFixed(1) : 'New'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-slate-500">
                        <span>Zone: {w.zone}</span>
                        <span className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                          {assignedCount} active
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setActiveWorkerUid(w.uid);
                        setActiveRole('worker');
                      }}
                      className="w-full min-h-[38px] rounded-lg border border-slate-200 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
                    >
                      Open Worker Panel View
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <form
          onSubmit={handleAddWorker}
          className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-display text-2xl font-semibold text-[#0B1F3A]">
            Add Staff Member
          </h2>
          <div>
            <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
              Firebase Auth UID (for Google login)
            </label>
            <input
              type="text"
              value={authUid}
              onChange={(e) => setAuthUid(e.target.value)}
              placeholder="Paste worker's Auth UID"
              className="w-full min-h-[42px] px-3.5 rounded-lg border border-slate-300 text-xs font-mono focus:outline-none focus:border-[#0B1F3A]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Full name as on account"
              className="w-full min-h-[42px] px-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B1F3A]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
              Mobile Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 00000 00000"
              className="w-full min-h-[42px] px-3.5 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:border-[#0B1F3A]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
              Role Title
            </label>
            <input
              type="text"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              className="w-full min-h-[42px] px-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B1F3A]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
              Assigned Service Zone
            </label>
            <input
              type="text"
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              placeholder="Hub sector or route"
              className="w-full min-h-[42px] px-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B1F3A]"
            />
          </div>
          <button
            type="submit"
            className="w-full min-h-[44px] rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#122C52] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Worker
          </button>
        </form>
      </div>
    </div>
  );
}
