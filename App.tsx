/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Briefcase, LogIn, User, Wrench } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthModal } from './components/AuthModal';
import { BrandMark, ToastBanner } from './components/SharedUI';
import { CustomerApp } from './components/customer/CustomerApp';
import { AdminApp } from './components/admin/AdminApp';
import { WorkerApp } from './components/worker/WorkerApp';

function AppShell() {
  const {
    activeRole,
    setActiveRole,
    setCustomerScreen,
    currentUser,
    openAuthModal,
    toast,
    clearToast,
  } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#0B1F3A]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8 no-print">
        {/* Zone 1: Brand Title */}
        <button
          onClick={() => {
            setActiveRole('customer');
            setCustomerScreen('home');
          }}
          className="cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8924A] rounded"
        >
          <BrandMark />
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Workspace navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          <button
            onClick={() => {
              setActiveRole('customer');
              setCustomerScreen('home');
            }}
            className={`hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b ${
              activeRole === 'customer'
                ? 'text-[#0B1F3A] font-semibold border-[#B8924A]'
                : 'border-transparent'
            }`}
          >
            Customer App
          </button>
          <button
            onClick={() => setActiveRole('admin')}
            className={`hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b ${
              activeRole === 'admin'
                ? 'text-[#0B1F3A] font-semibold border-[#B8924A]'
                : 'border-transparent'
            }`}
          >
            Admin Dashboard
          </button>
          <button
            onClick={() => setActiveRole('worker')}
            className={`hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b ${
              activeRole === 'worker'
                ? 'text-[#0B1F3A] font-semibold border-[#B8924A]'
                : 'border-transparent'
            }`}
          >
            Worker Panel
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="shrink-0">
          {currentUser.isLiveFirebase ? (
            <button
              onClick={() => {
                setActiveRole('customer');
                setCustomerScreen('profile');
              }}
              className="min-h-[40px] px-4 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#122C52] transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-2"
            >
              <User className="w-3.5 h-3.5 text-[#D4AF63]" />
              {currentUser.displayName.split(' ')[0]}
            </button>
          ) : (
            <button
              onClick={() => openAuthModal('login')}
              className="min-h-[40px] px-4 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#122C52] transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-2"
            >
              <LogIn className="w-3.5 h-3.5 text-[#D4AF63]" />
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* Mobile Compact Role Switcher Strip */}
      <div className="md:hidden bg-white border-b border-slate-200 px-3 py-2 grid grid-cols-3 gap-1 no-print">
        <button
          onClick={() => setActiveRole('customer')}
          className={`min-h-[36px] rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${
            activeRole === 'customer'
              ? 'bg-[#0B1F3A] text-white'
              : 'text-slate-600 bg-slate-50'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          Customer
        </button>
        <button
          onClick={() => setActiveRole('admin')}
          className={`min-h-[36px] rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${
            activeRole === 'admin'
              ? 'bg-[#0B1F3A] text-white'
              : 'text-slate-600 bg-slate-50'
          }`}
        >
          <Briefcase className="w-3.5 h-3.5" />
          Admin
        </button>
        <button
          onClick={() => setActiveRole('worker')}
          className={`min-h-[36px] rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${
            activeRole === 'worker'
              ? 'bg-[#0B1F3A] text-white'
              : 'text-slate-600 bg-slate-50'
          }`}
        >
          <Wrench className="w-3.5 h-3.5" />
          Worker
        </button>
      </div>

      {/* Active Role Application */}
      <div className="flex-1">
        {activeRole === 'customer' && <CustomerApp />}
        {activeRole === 'admin' && <AdminApp />}
        {activeRole === 'worker' && <WorkerApp />}
      </div>

      <footer className="bg-white border-t border-slate-200 px-4 sm:px-6 lg:px-8 py-4 pb-20 md:pb-4 no-print">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
          <span className="font-semibold text-[#0B1F3A] tracking-wide">
            SIGNATURE PRESS – Laundry &amp; Fabric Care
          </span>
          <span>
            Actual weight KG billing · Max 10 KM pickup &amp; delivery radius · ©{' '}
            {new Date().getFullYear()}
          </span>
        </div>
      </footer>

      <AuthModal />
      <ToastBanner
        message={toast?.message || null}
        tone={toast?.tone}
        onDismiss={clearToast}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
