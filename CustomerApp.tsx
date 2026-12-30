import {
  CalendarPlus,
  Home,
  Package,
  Sparkles,
  User,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { CustomerScreen } from '../../types';
import { CustomerHome } from './CustomerHome';
import { CustomerServices } from './CustomerServices';
import { CustomerBooking } from './CustomerBooking';
import { CustomerAddresses } from './CustomerAddresses';
import { CustomerSchedule } from './CustomerSchedule';
import { CustomerTracking } from './CustomerTracking';
import { CustomerInvoice } from './CustomerInvoice';
import { CustomerProfile } from './CustomerProfile';

const MOBILE_TABS: { id: CustomerScreen; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'services', label: 'Services', icon: Sparkles },
  { id: 'booking', label: 'Book', icon: CalendarPlus },
  { id: 'tracking', label: 'Track', icon: Package },
  { id: 'profile', label: 'Profile', icon: User },
];

export function CustomerApp() {
  const { customerScreen, setCustomerScreen } = useApp();

  return (
    <div className="min-h-[calc(100vh-4rem)]">
      {/* Sub-navigation bar for secondary customer screens on desktop */}
      <div className="hidden md:flex items-center gap-6 border-b border-slate-200 bg-white px-6 lg:px-8 h-12 no-print">
        {(
          [
            { id: 'home', label: 'Home' },
            { id: 'services', label: 'Services' },
            { id: 'booking', label: 'Book Pickup' },
            { id: 'addresses', label: 'Addresses' },
            { id: 'schedule', label: 'Schedule' },
            { id: 'tracking', label: 'Track Order' },
            { id: 'invoice', label: 'Invoice' },
            { id: 'profile', label: 'Profile' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            onClick={() => setCustomerScreen(item.id)}
            className={`h-full text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              customerScreen === item.id
                ? 'border-[#B8924A] text-[#0B1F3A] font-semibold'
                : 'border-transparent text-slate-500 hover:text-[#0B1F3A]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Main Content Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-12">
        {customerScreen === 'home' && <CustomerHome />}
        {customerScreen === 'services' && <CustomerServices />}
        {customerScreen === 'booking' && <CustomerBooking />}
        {customerScreen === 'addresses' && <CustomerAddresses />}
        {customerScreen === 'schedule' && <CustomerSchedule />}
        {customerScreen === 'tracking' && <CustomerTracking />}
        {customerScreen === 'invoice' && <CustomerInvoice />}
        {customerScreen === 'profile' && <CustomerProfile />}
      </main>

      {/* Mobile Thumb-Zone Bottom Tab Bar */}
      <nav
        aria-label="Customer mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe no-print"
      >
        <div className="grid grid-cols-5 h-15">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active =
              customerScreen === tab.id ||
              (tab.id === 'tracking' &&
                (customerScreen === 'invoice' || customerScreen === 'schedule')) ||
              (tab.id === 'profile' && customerScreen === 'addresses');
            return (
              <button
                key={tab.id}
                onClick={() => setCustomerScreen(tab.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] transition-colors cursor-pointer ${
                  active ? 'text-[#0B1F3A]' : 'text-slate-400'
                }`}
              >
                <Icon
                  className={`w-5 h-5 ${active ? 'text-[#B8924A]' : ''}`}
                  strokeWidth={active ? 2.2 : 1.8}
                />
                <span className={`text-[10px] ${active ? 'font-semibold' : 'font-medium'}`}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
