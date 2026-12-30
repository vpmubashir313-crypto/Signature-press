import { useMemo, useState } from 'react';
import { Calendar, Clock, MapPin } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDistance, PICKUP_SLOTS } from '../../lib/billing';
import { StatusText } from '../SharedUI';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatLocalIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function CustomerSchedule() {
  const { orders, currentUser, openAuthModal, rescheduleOrder, setCustomerScreen, setSelectedOrderId } = useApp();

  const upcomingDays = useMemo(() => {
    const base = new Date();
    return Array.from({ length: 6 }, (_, i) => {
      const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
      return {
        date: formatLocalIsoDate(dt),
        day: DAY_NAMES[dt.getDay()],
        num: String(dt.getDate()).padStart(2, '0'),
        month: MONTH_NAMES[dt.getMonth()],
      };
    });
  }, []);

  const todayStr = upcomingDays[0].date;
  const [activeDate, setActiveDate] = useState(todayStr);
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [newDate, setNewDate] = useState(upcomingDays[1]?.date || todayStr);
  const [newSlot, setNewSlot] = useState(PICKUP_SLOTS[0]);

  const schedulable = orders.filter((o) =>
    ['booked', 'pickup_scheduled', 'picked_up', 'out_for_delivery'].includes(o.status)
  );
  const filteredForDate = schedulable.filter((o) => o.pickupDate === activeDate);
  const listToDisplay = filteredForDate.length > 0 ? filteredForDate : schedulable;

  const handleSaveReschedule = async (orderId: string) => {
    await rescheduleOrder(orderId, newDate, newSlot);
    setEditingOrderId(null);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#7A5C1F] mb-1">
            Doorstep Collection Slots
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B1F3A]">
            Pickup Scheduling
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            View upcoming pickups or reschedule orders before collection.
          </p>
        </div>
        <button
          onClick={() => setCustomerScreen('booking')}
          className="min-h-[42px] px-5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#122C52] cursor-pointer whitespace-nowrap"
        >
          Schedule New Pickup
        </button>
      </div>

      {/* Dynamic 6-day horizontal date scroller */}
      <div className="flex gap-2.5 overflow-x-auto pb-1">
        {upcomingDays.map((d) => {
          const active = activeDate === d.date;
          const count = schedulable.filter((o) => o.pickupDate === d.date).length;
          return (
            <button
              key={d.date}
              onClick={() => setActiveDate(d.date)}
              className={`min-w-[78px] px-3 py-3 rounded-xl border text-center transition-colors shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                  : 'bg-white text-[#0B1F3A] border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className={`text-[11px] ${active ? 'text-[#D4AF63]' : 'text-slate-500'}`}>
                {d.day}
              </div>
              <div className="font-mono text-xl font-semibold tabular-nums mt-0.5">
                {d.num}
              </div>
              <div className={`text-[10px] mt-0.5 ${active ? 'text-slate-300' : 'text-slate-400'}`}>
                {count > 0 ? `${count} scheduled` : d.month}
              </div>
            </button>
          );
        })}
      </div>

      {schedulable.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <Calendar className="w-7 h-7 text-slate-300 mx-auto" />
          <h2 className="font-display text-2xl font-semibold text-[#0B1F3A]">
            No Upcoming Pickups
          </h2>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {currentUser.isLiveFirebase
              ? 'Book a laundry pickup within 10 KM to view and manage your collection windows here.'
              : 'Sign in with Google and book a laundry pickup to schedule and manage doorstep collections.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {!currentUser.isLiveFirebase && (
              <button
                onClick={() => openAuthModal('login')}
                className="min-h-[42px] px-5 rounded-lg border border-[#0B1F3A] text-[#0B1F3A] text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Sign In with Google
              </button>
            )}
            <button
              onClick={() => setCustomerScreen('booking')}
              className="min-h-[42px] px-5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#122C52] cursor-pointer"
            >
              Book a Pickup
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="text-xs text-slate-500">
            {filteredForDate.length > 0
              ? `Showing ${filteredForDate.length} pickup(s) on ${activeDate}.`
              : `No pickups specifically on ${activeDate}. Showing all ${schedulable.length} upcoming orders.`}
          </div>

          <div className="space-y-4">
            {listToDisplay.map((order) => {
              const canReschedule =
                order.status === 'booked' || order.status === 'pickup_scheduled';
              const isEditing = editingOrderId === order.id;
              return (
                <div
                  key={order.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-[#0B1F3A]">
                          {order.orderCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{order.serviceName}</span>
                        <span aria-hidden="true">·</span>
                        <StatusText status={order.status} compact />
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 mt-2">
                        <span className="inline-flex items-center gap-1.5 font-mono">
                          <Calendar className="w-3.5 h-3.5 text-[#99742A]" />
                          {order.pickupDate}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#99742A]" />
                          {order.pickupSlot}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#99742A]" />
                          {order.addressLabel} · {formatDistance(order.distanceKm)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setSelectedOrderId(order.id);
                          setCustomerScreen('tracking');
                        }}
                        className="min-h-[38px] px-3.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
                      >
                        Track
                      </button>
                      {canReschedule && !isEditing && (
                        <button
                          onClick={() => {
                            setEditingOrderId(order.id);
                            setNewDate(order.pickupDate);
                            setNewSlot(order.pickupSlot);
                          }}
                          className="min-h-[38px] px-3.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#122C52] cursor-pointer"
                        >
                          Reschedule
                        </button>
                      )}
                    </div>
                  </div>

                  {isEditing && (
                    <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          New Date
                        </label>
                        <input
                          type="date"
                          min={todayStr}
                          value={newDate}
                          onChange={(e) => setNewDate(e.target.value)}
                          className="w-full min-h-[42px] px-3 rounded-lg border border-slate-300 text-xs font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          New Time Window
                        </label>
                        <select
                          value={newSlot}
                          onChange={(e) => setNewSlot(e.target.value)}
                          className="w-full min-h-[42px] px-3 rounded-lg border border-slate-300 text-xs bg-white"
                        >
                          {PICKUP_SLOTS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleSaveReschedule(order.id)}
                          className="flex-1 min-h-[42px] rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold cursor-pointer"
                        >
                          Save Slot
                        </button>
                        <button
                          onClick={() => setEditingOrderId(null)}
                          className="px-3 min-h-[42px] rounded-lg border border-slate-200 text-xs text-slate-600 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
