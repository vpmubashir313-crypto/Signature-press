import {
  BarChart3,
  CreditCard,
  LayoutDashboard,
  LogIn,
  Package,
  Receipt,
  Settings,
  ShieldAlert,
  Truck,
  UserCheck,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { AdminScreen } from '../../types';
import { AdminOverview } from './AdminOverview';
import { AdminOrders } from './AdminOrders';
import { AdminCustomers, AdminWorkers } from './AdminPeople';
import { AdminPricing } from './AdminPricing';
import { AdminExpenses, AdminLogistics, AdminPayments } from './AdminOperations';

const NAV_ITEMS: { id: AdminScreen; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', icon: Package },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'workers', label: 'Workers', icon: UserCheck },
  { id: 'pricing', label: 'Pricing', icon: Settings },
  { id: 'logistics', label: 'Pickup & Delivery', icon: Truck },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'expenses', label: 'Expenses', icon: Receipt },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
];

export function AdminApp() {
  const { adminScreen, setAdminScreen, currentUser, openAuthModal } = useApp();

  if (!currentUser.isLiveFirebase || currentUser.role !== 'admin') {
    return (
      <main className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#0B1F3A] text-[#D4AF63] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="font-display text-3xl font-semibold text-[#0B1F3A]">
            Admin Access Required
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {currentUser.isLiveFirebase
              ? 'Your signed-in account does not have Administrator privileges. Operations, pricing, and financial records are restricted by Firestore security rules.'
              : 'Sign in with an authorized Administrator Google account to manage orders, workers, pricing rules, payments, expenses, and reports.'}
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

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-60 shrink-0 bg-[#0B1F3A] text-white p-4 gap-1 no-print">
        <div className="px-3 py-2 text-[11px] font-medium text-[#D4AF63] tracking-wide mb-1">
          Admin Dashboard
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = adminScreen === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setAdminScreen(item.id)}
              className={`w-full min-h-[42px] px-3 rounded-lg text-xs font-medium flex items-center gap-3 transition-colors cursor-pointer text-left ${
                active
                  ? 'bg-[#D4AF63] text-[#0B1F3A] font-semibold'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </aside>

      {/* Mobile Horizontal Scroll Sub-Nav */}
      <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto bg-[#0B1F3A] px-4 py-2.5 no-print">
        {NAV_ITEMS.map((item) => {
          const active = adminScreen === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setAdminScreen(item.id)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#D4AF63] text-[#0B1F3A] font-semibold'
                  : 'text-slate-200 bg-white/5 hover:bg-white/15'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Main Workspace Viewport */}
      <main className="flex-1 min-w-0 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 pb-14">
        {adminScreen === 'overview' && <AdminOverview mode="overview" />}
        {adminScreen === 'orders' && <AdminOrders />}
        {adminScreen === 'customers' && <AdminCustomers />}
        {adminScreen === 'workers' && <AdminWorkers />}
        {adminScreen === 'pricing' && <AdminPricing />}
        {adminScreen === 'logistics' && <AdminLogistics />}
        {adminScreen === 'payments' && <AdminPayments />}
        {adminScreen === 'expenses' && <AdminExpenses />}
        {adminScreen === 'reports' && <AdminOverview mode="reports" />}
      </main>
    </div>
  );
}
