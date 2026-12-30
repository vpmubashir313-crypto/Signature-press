import {
  Briefcase,
  Database,
  LogIn,
  LogOut,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  Wrench,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function CustomerProfile() {
  const {
    currentUser,
    setActiveRole,
    setCustomerScreen,
    addresses,
    orders,
    openAuthModal,
    signOutUser,
    publishDefaultCatalogToFirestore,
    catalogSynced,
  } = useApp();

  return (
    <div className="space-y-6 pb-8">
      <div>
        <p className="text-xs font-medium text-[#7A5C1F] mb-1">
          Account &amp; Role Access
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B1F3A]">
          Profile
        </h1>
      </div>

      {/* Account Card */}
      <section className="bg-[#0B1F3A] text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#D4AF63] text-[#0B1F3A] flex items-center justify-center font-display text-2xl font-bold shrink-0">
            {currentUser.displayName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-white truncate">
              {currentUser.displayName}
            </h2>
            <p className="text-xs text-slate-300 truncate">
              {currentUser.email || 'Not signed in'}
            </p>
            <p className="text-xs text-[#D4AF63] mt-1 font-mono">
              Role: {currentUser.role.toUpperCase()}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {currentUser.isLiveFirebase ? (
            <button
              onClick={signOutUser}
              className="min-h-[42px] px-4 rounded-lg border border-white/25 text-white text-xs font-semibold hover:bg-white/10 inline-flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          ) : (
            <>
              <button
                onClick={() => openAuthModal('login')}
                className="min-h-[42px] px-4 rounded-lg bg-[#D4AF63] text-[#0B1F3A] text-xs font-semibold hover:bg-[#E0BE74] inline-flex items-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                Google Login
              </button>
              <button
                onClick={() => openAuthModal('otp')}
                className="min-h-[42px] px-4 rounded-lg border border-white/25 text-white text-xs font-semibold hover:bg-white/10 inline-flex items-center gap-2 cursor-pointer"
              >
                <Phone className="w-4 h-4" />
                Mobile OTP
              </button>
            </>
          )}
        </div>
      </section>

      {/* Role-Based Portals */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#0B1F3A]">
            Authorized Workspaces
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Access to Admin Dashboard and Worker Panel writes is strictly enforced by
            Firebase Firestore security rules based on your verified account role.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            onClick={() => setActiveRole('customer')}
            className="text-left p-4 rounded-xl border border-[#0B1F3A] bg-[#F4F6FA] cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg bg-[#0B1F3A] text-[#D4AF63] flex items-center justify-center mb-3">
              <User className="w-4 h-4" />
            </div>
            <div className="text-sm font-semibold text-[#0B1F3A]">Customer App</div>
            <div className="text-xs text-slate-500 mt-1">
              Booking, tracking, addresses &amp; invoices
            </div>
          </button>

          {currentUser.role === 'admin' && (
            <button
              onClick={() => setActiveRole('admin')}
              className="text-left p-4 rounded-xl border border-slate-200 hover:border-[#0B1F3A] cursor-pointer"
            >
              <div className="w-9 h-9 rounded-lg bg-[#0B1F3A] text-[#D4AF63] flex items-center justify-center mb-3">
                <Briefcase className="w-4 h-4" />
              </div>
              <div className="text-sm font-semibold text-[#0B1F3A]">Admin Dashboard</div>
              <div className="text-xs text-slate-500 mt-1">
                Orders, pricing, workers, payments &amp; P&amp;L
              </div>
            </button>
          )}

          {(currentUser.role === 'worker' || currentUser.role === 'admin') && (
            <button
              onClick={() => setActiveRole('worker')}
              className="text-left p-4 rounded-xl border border-slate-200 hover:border-[#0B1F3A] cursor-pointer"
            >
              <div className="w-9 h-9 rounded-lg bg-[#0B1F3A] text-[#D4AF63] flex items-center justify-center mb-3">
                <Wrench className="w-4 h-4" />
              </div>
              <div className="text-sm font-semibold text-[#0B1F3A]">Worker Panel</div>
              <div className="text-xs text-slate-500 mt-1">
                Assigned orders, weight entry &amp; status
              </div>
            </button>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          onClick={() => setCustomerScreen('addresses')}
          className="text-left bg-white border border-slate-200 rounded-2xl p-5 hover:border-[#0B1F3A]/40 transition-colors cursor-pointer"
        >
          <MapPin className="w-5 h-5 text-[#99742A] mb-2" />
          <div className="text-sm font-semibold text-[#0B1F3A]">
            Saved Addresses ({addresses.length})
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Manage pickup spots within the 10 KM service zone.
          </div>
        </button>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <ShieldCheck className="w-5 h-5 text-[#0B1F3A] mb-2" />
          <div className="text-sm font-semibold text-[#0B1F3A]">
            Firebase Security &amp; Sync
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {currentUser.isLiveFirebase
              ? `Signed in · ${orders.length} live order record(s) synced`
              : 'Sign in with Google to sync bookings, addresses, and invoices securely.'}
          </div>
          {currentUser.isLiveFirebase && currentUser.role === 'admin' && !catalogSynced && (
            <button
              onClick={publishDefaultCatalogToFirestore}
              className="mt-3 min-h-[38px] px-3.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              Confirm &amp; Publish Rate Card
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
