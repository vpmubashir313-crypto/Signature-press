import {
  ArrowRight,
  Calendar,
  ChevronRight,
  FileText,
  MapPin,
  Package,
  Scale,
  Truck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { HERO_IMAGE } from '../../data/seedData';
import {
  formatCurrency,
  formatDistance,
  formatWeight,
  ORDER_STATUS_META,
} from '../../lib/billing';
import { DemoPricingNotice, SmartImage, StatusText } from '../SharedUI';

export function CustomerHome() {
  const {
    services,
    pricing,
    catalogSynced,
    orders,
    addresses,
    currentUser,
    setCustomerScreen,
    setPreselectedServiceId,
    setSelectedOrderId,
  } = useApp();

  const activeServices = services.filter((s) => s.active);
  const displayServices = activeServices.length > 0 ? activeServices : services;
  const maxRadius = Math.min(10, pricing.maxRadiusKm);
  const minRate = Math.min(...displayServices.map((s) => s.ratePerKg));

  const activeOrder =
    orders.find((o) => o.status !== 'delivered' && o.status !== 'cancelled') || orders[0];
  const recentOrders = orders.slice(0, 3);
  const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0];

  const greetingText = currentUser.isLiveFirebase
    ? `Welcome back, ${currentUser.displayName.split(' ')[0]}`
    : 'SIGNATURE PRESS – Laundry & Fabric Care';

  const handleBookService = (serviceId: string) => {
    setPreselectedServiceId(serviceId);
    setCustomerScreen('booking');
  };

  return (
    <div className="space-y-8 pb-8">
      {/* Luxury Atelier Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-[#0B1F3A] rounded-2xl overflow-hidden text-white">
        <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#D4AF63] mb-3">
              {greetingText} · Max {maxRadius} KM Delivery Radius
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold leading-[1.08] tracking-tight text-white mb-4">
              Tailored laundry &amp; fabric care, weighed and billed fairly.
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-lg mb-7">
              Schedule doorstep pickup within {maxRadius} km. Pay only for the
              actual clothes weight measured at our central hub, with transparent estimated
              and final invoices.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => {
                setPreselectedServiceId(
                  displayServices.find((s) => s.id === 'wash-fold-iron')?.id ||
                    displayServices[0]?.id ||
                    'wash-fold-iron'
                );
                setCustomerScreen('booking');
              }}
              className="min-h-[46px] px-6 rounded-lg bg-[#D4AF63] text-[#0B1F3A] text-sm font-semibold hover:bg-[#E0BE74] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              Book a Pickup
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCustomerScreen('services')}
              className="min-h-[46px] px-5 rounded-lg border border-white/25 text-white text-sm font-medium hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
            >
              View Rate Card
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 relative min-h-[240px] lg:min-h-[360px]">
          <SmartImage
            src={HERO_IMAGE}
            alt="SIGNATURE PRESS – Laundry & Fabric Care interior with crisp pressed shirts on brass rails"
            fallbackTitle="SIGNATURE PRESS – Laundry & Fabric Care"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B1F3A]/80 via-[#0B1F3A]/15 to-transparent lg:bg-gradient-to-r lg:from-[#0B1F3A]/45 lg:via-transparent lg:to-transparent" />
          {defaultAddr && (
            <div className="absolute bottom-4 left-4 right-4 sm:left-6 sm:right-6 flex items-center justify-between gap-3 bg-[#061224]/85 backdrop-blur-sm border border-white/15 rounded-xl px-4 py-3 text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <MapPin className="w-4 h-4 text-[#D4AF63] shrink-0" />
                <div className="min-w-0">
                  <div className="font-semibold text-white truncate">
                    {defaultAddr.label} · {formatDistance(defaultAddr.distanceKm)} from hub
                  </div>
                  <div className="text-slate-300 truncate">{defaultAddr.addressLine}</div>
                </div>
              </div>
              <button
                onClick={() => setCustomerScreen('addresses')}
                className="text-[#D4AF63] font-medium hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Change
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 4-column summary strip directly below hero */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          onClick={() => setCustomerScreen('services')}
          className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-[#0B1F3A]/40 transition-colors cursor-pointer"
        >
          <div className="text-xs text-slate-500 mb-1">
            Starting Rate {!catalogSynced && '(Demo)'}
          </div>
          <div className="font-mono text-xl font-semibold text-[#0B1F3A] tabular-nums">
            {formatCurrency(minRate)}/kg
          </div>
          <div className="text-xs text-[#7A5C1F] mt-1 font-medium">Actual weight billing</div>
        </button>
        <button
          onClick={() => setCustomerScreen('addresses')}
          className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-[#0B1F3A]/40 transition-colors cursor-pointer"
        >
          <div className="text-xs text-slate-500 mb-1">Service Radius</div>
          <div className="font-mono text-xl font-semibold text-[#0B1F3A] tabular-nums">
            {maxRadius} km
          </div>
          <div className="text-xs text-slate-600 mt-1">
            {formatCurrency(pricing.basePickupFee)} + {formatCurrency(pricing.perKmFee)}/km
            {!catalogSynced && ' (Demo)'}
          </div>
        </button>
        <button
          onClick={() => setCustomerScreen('schedule')}
          className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-[#0B1F3A]/40 transition-colors cursor-pointer"
        >
          <div className="text-xs text-slate-500 mb-1">Turnaround</div>
          <div className="font-mono text-xl font-semibold text-[#0B1F3A] tabular-nums">
            12–36 hr
          </div>
          <div className="text-xs text-slate-600 mt-1">Daily 8 AM – 8 PM slots</div>
        </button>
        <button
          onClick={() => setCustomerScreen('booking')}
          className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-[#0B1F3A]/40 transition-colors cursor-pointer"
        >
          <div className="text-xs text-slate-500 mb-1">
            Free Delivery {!catalogSynced && '(Demo)'}
          </div>
          <div className="font-mono text-xl font-semibold text-[#0B1F3A] tabular-nums">
            {formatCurrency(pricing.freeDeliveryMinAmount)}+
          </div>
          <div className="text-xs text-[#15803D] mt-1 font-medium">Automatic at checkout</div>
        </button>
      </section>

      {/* Active Order Snapshot */}
      {activeOrder && (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                <span className="font-mono font-semibold text-[#0B1F3A]">
                  {activeOrder.orderCode}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeOrder.serviceName}</span>
                <span aria-hidden="true">·</span>
                <StatusText status={activeOrder.status} compact />
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#0B1F3A]">
                {ORDER_STATUS_META[activeOrder.status].label}
              </h2>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={() => {
                  setSelectedOrderId(activeOrder.id);
                  setCustomerScreen('invoice');
                }}
                className="min-h-[40px] px-4 rounded-lg border border-slate-200 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5" />
                Invoice
              </button>
              <button
                onClick={() => {
                  setSelectedOrderId(activeOrder.id);
                  setCustomerScreen('tracking');
                }}
                className="min-h-[40px] px-4 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#122C52] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                Track Order
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="py-4">
            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#B8924A] transition-all duration-300"
                style={{
                  width: `${(ORDER_STATUS_META[activeOrder.status].step / 8) * 100}%`,
                }}
              />
            </div>
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="flex items-center gap-2 text-slate-600">
                <Calendar className="w-3.5 h-3.5 text-[#99742A] shrink-0" />
                <span className="truncate">
                  {activeOrder.pickupDate} · {activeOrder.pickupSlot.split('–')[0].trim()}
                </span>
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <Scale className="w-3.5 h-3.5 text-[#99742A] shrink-0" />
                <span className="font-mono tabular-nums">
                  {activeOrder.actualWeightKg
                    ? `${formatWeight(activeOrder.actualWeightKg)} actual`
                    : `${formatWeight(activeOrder.estimatedWeightKg)} est.`}
                </span>
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <Truck className="w-3.5 h-3.5 text-[#99742A] shrink-0" />
                <span className="truncate">
                  {activeOrder.workerName || 'Assigning specialist'}
                </span>
              </div>
              <div className="font-mono font-semibold text-[#0B1F3A] tabular-nums sm:text-right">
                {activeOrder.finalTotal
                  ? `Final ${formatCurrency(activeOrder.finalTotal)}`
                  : `Est. ${formatCurrency(activeOrder.estimatedTotal)}`}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Services Showcase Grid */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-semibold text-[#0B1F3A]">
              Laundry Services
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Transparent per-kilogram pricing billed after verified hub scale weighing.
            </p>
          </div>
          <button
            onClick={() => setCustomerScreen('services')}
            className="text-xs font-semibold text-[#0B1F3A] hover:text-[#7A5C1F] transition-colors inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            Compare All
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {!catalogSynced && <DemoPricingNotice />}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayServices.map((service) => (
            <div
              key={service.id}
              className="group bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col hover:border-[#0B1F3A]/40 transition-colors"
            >
              <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                <SmartImage
                  src={service.imageUrl}
                  alt={service.name}
                  fallbackTitle={service.name}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <h3 className="font-semibold text-base text-[#0B1F3A]">
                    {service.name}
                  </h3>
                  <span className="font-mono text-sm font-semibold text-[#7A5C1F] tabular-nums whitespace-nowrap">
                    {formatCurrency(service.ratePerKg)}/kg
                  </span>
                </div>
                <p className="text-xs text-slate-500 mb-3">
                  {service.turnaroundHours}h turnaround · Min {pricing.minWeightKg} kg
                  {!catalogSynced && ' · Demo rate'}
                </p>
                <p className="text-xs text-slate-600 leading-relaxed flex-1 mb-4">
                  {service.description}
                </p>
                <button
                  onClick={() => handleBookService(service.id)}
                  className="w-full min-h-[42px] rounded-lg border border-[#0B1F3A] text-[#0B1F3A] text-xs font-semibold hover:bg-[#0B1F3A] hover:text-white transition-colors cursor-pointer"
                >
                  Book {service.name}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Orders or Clean Empty State */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold text-[#0B1F3A]">
            Recent Orders
          </h2>
          {recentOrders.length > 0 && (
            <button
              onClick={() => setCustomerScreen('tracking')}
              className="text-xs font-semibold text-[#0B1F3A] hover:text-[#7A5C1F] cursor-pointer whitespace-nowrap"
            >
              View All Orders
            </button>
          )}
        </div>

        {recentOrders.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
            <Package className="w-7 h-7 text-[#99742A] mx-auto mb-3" />
            <h3 className="font-semibold text-sm text-[#0B1F3A]">No orders yet</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {currentUser.isLiveFirebase
                ? 'Schedule your first pickup to track weighing, processing, and final invoices here.'
                : 'Sign in with Google and book your first pickup to track live orders and invoices.'}
            </p>
            <button
              onClick={() => setCustomerScreen('booking')}
              className="mt-4 min-h-[42px] px-5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#122C52] cursor-pointer"
            >
              Book First Pickup
            </button>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
            {recentOrders.map((order) => (
              <button
                key={order.id}
                onClick={() => {
                  setSelectedOrderId(order.id);
                  setCustomerScreen('tracking');
                }}
                className="w-full text-left px-5 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/80 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-[#0B1F3A]">
                      {order.orderCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{order.serviceName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {order.actualWeightKg
                        ? formatWeight(order.actualWeightKg)
                        : `~${formatWeight(order.estimatedWeightKg)}`}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-2.5 text-xs text-slate-600">
                    <StatusText status={order.status} compact />
                    <span aria-hidden="true">·</span>
                    <span>{order.pickupDate}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <div className="font-mono text-sm font-semibold text-[#0B1F3A] tabular-nums">
                      {formatCurrency(order.finalTotal ?? order.estimatedTotal)}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {order.finalTotal ? 'Final bill' : 'Estimated'}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
