import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Download, FileSpreadsheet } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrency, formatWeight } from '../../lib/billing';
import { PaymentText, StatusText } from '../SharedUI';

export function AdminOverview({ mode = 'overview' }: { mode?: 'overview' | 'reports' }) {
  const {
    orders,
    expenses,
    services,
    catalogSynced,
    publishDefaultCatalogToFirestore,
    setAdminScreen,
    setActiveRole,
    setSelectedOrderId,
    setCustomerScreen,
  } = useApp();

  const totalRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + (o.finalTotal ?? o.estimatedTotal), 0);
  const collectedRevenue = orders
    .filter((o) => o.paymentStatus === 'paid')
    .reduce((sum, o) => sum + (o.finalTotal ?? o.estimatedTotal), 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netMargin = totalRevenue - totalExpenses;
  const activeOrdersCount = orders.filter(
    (o) => !['delivered', 'cancelled'].includes(o.status)
  ).length;
  const totalKg = orders.reduce(
    (sum, o) => sum + (o.actualWeightKg ?? o.estimatedWeightKg),
    0
  );
  const avgKg = orders.length ? totalKg / orders.length : 0;

  const serviceBreakdown = services.map((svc) => {
    const matched = orders.filter((o) => o.serviceId === svc.id);
    const rev = matched.reduce((sum, o) => sum + (o.finalTotal ?? o.estimatedTotal), 0);
    const kg = matched.reduce((sum, o) => sum + (o.actualWeightKg ?? o.estimatedWeightKg), 0);
    return { name: svc.name, orders: matched.length, revenue: rev, kg };
  });

  // Derive daily Revenue vs Expenses directly from live Firestore records (no demo data)
  const trendData = useMemo(() => {
    const buckets = new Map<string, { day: string; revenue: number; expenses: number }>();

    orders
      .filter((o) => o.status !== 'cancelled' && o.pickupDate)
      .forEach((o) => {
        const key = o.pickupDate.slice(0, 10);
        const existing = buckets.get(key) || { day: key.slice(5), revenue: 0, expenses: 0 };
        existing.revenue += o.finalTotal ?? o.estimatedTotal;
        buckets.set(key, existing);
      });

    expenses
      .filter((e) => e.date)
      .forEach((e) => {
        const key = e.date.slice(0, 10);
        const existing = buckets.get(key) || { day: key.slice(5), revenue: 0, expenses: 0 };
        existing.expenses += e.amount;
        buckets.set(key, existing);
      });

    return Array.from(buckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7)
      .map(([, val]) => val);
  }, [orders, expenses]);

  const handleExportCsv = () => {
    const header =
      'OrderCode,Customer,Service,EstKg,ActualKg,DistanceKm,DeliveryFee,EstimatedTotal,FinalTotal,Status,PaymentStatus,Date\n';
    const rows = orders
      .map((o) => {
        const safeName = o.customerName.replace(/"/g, '""');
        const safeService = o.serviceName.replace(/"/g, '""');
        return `${o.orderCode},"${safeName}","${safeService}",${o.estimatedWeightKg},${
          o.actualWeightKg ?? ''
        },${o.distanceKm},${o.deliveryFee},${o.estimatedTotal},${o.finalTotal ?? ''},${
          o.status
        },${o.paymentStatus},${o.pickupDate}`;
      })
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `signature-press-report-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#7A5C1F] mb-1">
            {mode === 'reports'
              ? 'Financial & Operations Analytics'
              : 'SIGNATURE PRESS – Laundry & Fabric Care'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B1F3A]">
            {mode === 'reports' ? 'Reports & Profit Summary' : 'Admin Overview'}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!catalogSynced && (
            <button
              onClick={publishDefaultCatalogToFirestore}
              className="min-h-[40px] px-4 rounded-lg border border-[#B8924A] bg-[#FCF9F2] text-[#7A5C1F] text-xs font-semibold hover:bg-[#F5EEDB] cursor-pointer whitespace-nowrap"
            >
              Publish Rate Card
            </button>
          )}
          <button
            onClick={handleExportCsv}
            disabled={orders.length === 0}
            className="min-h-[40px] px-4 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#122C52] disabled:opacity-45 inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export CSV Report
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="text-xs text-slate-500">Order Volume Revenue</div>
          <div className="font-mono text-2xl font-semibold text-[#0B1F3A] tabular-nums mt-1.5">
            {formatCurrency(totalRevenue)}
          </div>
          <div className="text-xs text-[#15803D] mt-1 font-medium font-mono tabular-nums">
            {formatCurrency(collectedRevenue)} collected
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="text-xs text-slate-500">Active Orders</div>
          <div className="font-mono text-2xl font-semibold text-[#0B1F3A] tabular-nums mt-1.5">
            {activeOrdersCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            of {orders.length} total orders
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="text-xs text-slate-500">Avg Weight / Order</div>
          <div className="font-mono text-2xl font-semibold text-[#0B1F3A] tabular-nums mt-1.5">
            {formatWeight(avgKg)}
          </div>
          <div className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
            {formatWeight(totalKg)} total load
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="text-xs text-slate-500">Operating Expenses</div>
          <div className="font-mono text-2xl font-semibold text-[#0B1F3A] tabular-nums mt-1.5">
            {formatCurrency(totalExpenses)}
          </div>
          <div className="text-xs mt-1 font-medium font-mono tabular-nums text-[#7A5C1F]">
            Net gap {formatCurrency(netMargin)}
          </div>
        </div>
      </section>

      {/* Revenue vs Expense Chart + Service Mix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#0B1F3A]">
                Revenue vs Expenses
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Live totals grouped from your recorded Firestore orders and expenses
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#0B1F3A]" />
                Revenue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#D4AF63]" />
                Expenses
              </span>
            </div>
          </div>
          {trendData.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center border border-dashed border-slate-200 rounded-xl px-6">
              <BarChart3 className="w-7 h-7 text-slate-300 mb-2" />
              <p className="text-sm font-medium text-[#0B1F3A]">
                No financial records yet
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                Once real orders or operating expenses are saved, daily revenue and expense trends appear here automatically.
              </p>
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trendData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="day"
                    tick={{ fill: '#64748B', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(1)}k` : `₹${v}`)}
                  />
                  <Tooltip
                    formatter={(value: unknown) => formatCurrency(Number(value))}
                    contentStyle={{
                      borderRadius: 10,
                      border: '1px solid #E2E8F0',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="revenue" name="Revenue" fill="#0B1F3A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#D4AF63" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-2xl font-semibold text-[#0B1F3A]">
              Service Mix
            </h2>
            <FileSpreadsheet className="w-4 h-4 text-[#99742A]" />
          </div>
          <div className="divide-y divide-slate-100">
            {serviceBreakdown.map((item) => {
              const pct = totalRevenue > 0 ? Math.round((item.revenue / totalRevenue) * 100) : 0;
              return (
                <div key={item.name} className="py-3.5 space-y-1.5">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="font-semibold text-[#0B1F3A]">{item.name}</span>
                    <span className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                      {formatCurrency(item.revenue)}
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#B8924A] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                    <span>
                      {item.orders} orders · {formatWeight(item.kg)}
                    </span>
                    <span>{pct}% share</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Recent Orders Compact Table */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold text-[#0B1F3A]">
            Recent Order Activity
          </h2>
          <button
            onClick={() => setAdminScreen('orders')}
            className="text-xs font-semibold text-[#7A5C1F] hover:underline cursor-pointer"
          >
            Manage All Orders
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-left">
                <th className="py-2.5 px-5 font-medium">Order</th>
                <th className="py-2.5 px-3 font-medium">Customer</th>
                <th className="py-2.5 px-3 font-medium">Service</th>
                <th className="py-2.5 px-3 font-medium text-right">Weight</th>
                <th className="py-2.5 px-3 font-medium text-right">Total</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 px-5 font-medium">Payment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No orders recorded in Firestore yet.
                  </td>
                </tr>
              ) : (
                orders.slice(0, 6).map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5">
                      <button
                        onClick={() => {
                          setSelectedOrderId(order.id);
                          setActiveRole('customer');
                          setCustomerScreen('invoice');
                        }}
                        className="font-mono font-semibold text-[#0B1F3A] hover:text-[#7A5C1F] hover:underline cursor-pointer"
                      >
                        {order.orderCode}
                      </button>
                    </td>
                    <td className="py-3 px-3 font-medium text-[#0B1F3A]">
                      {order.customerName}
                    </td>
                    <td className="py-3 px-3 text-slate-600">{order.serviceName}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                      {order.actualWeightKg
                        ? formatWeight(order.actualWeightKg)
                        : `~${formatWeight(order.estimatedWeightKg)}`}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-[#0B1F3A]">
                      {formatCurrency(order.finalTotal ?? order.estimatedTotal)}
                    </td>
                    <td className="py-3 px-3">
                      <StatusText status={order.status} compact />
                    </td>
                    <td className="py-3 px-5">
                      <PaymentText status={order.paymentStatus} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
