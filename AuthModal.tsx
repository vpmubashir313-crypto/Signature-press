import React, { useState } from 'react';
import { ArrowRight, Info, Mail, Phone, ShieldCheck, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ModalSheet } from './SharedUI';

export function AuthModal() {
  const {
    authModalOpen,
    authModalTab,
    openAuthModal,
    closeAuthModal,
    signInWithGoogle,
    notify,
  } = useApp();

  const [phoneInput, setPhoneInput] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regError, setRegError] = useState('');

  const handleOtpNotice = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phoneInput.replace(/\D/g, '');
    if (digits.length < 10) {
      setPhoneError('Enter a valid 10-digit mobile number.');
      return;
    }
    setPhoneError('');
    notify(
      'Mobile OTP SMS requires enabling Phone Auth in the Firebase Console. Please continue with Google Sign-In for live authentication.',
      'gold'
    );
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (regName.trim().length < 2) {
      setRegError('Please enter your full name.');
      return;
    }
    if (!regEmail.includes('@')) {
      setRegError('Please enter a valid email address.');
      return;
    }
    if (regPhone.replace(/\D/g, '').length < 10) {
      setRegError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setRegError('');
    await signInWithGoogle();
  };

  return (
    <ModalSheet
      open={authModalOpen}
      onClose={closeAuthModal}
      title="Account Access"
      subtitle="Sign in with verified Google Authentication to book pickups and access your orders."
      maxWidth="max-w-md"
    >
      {/* Segmented tabs */}
      <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl mb-5">
        {(
          [
            { id: 'login', label: 'Google' },
            { id: 'otp', label: 'Mobile OTP' },
            { id: 'register', label: 'Register' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => openAuthModal(tab.id)}
            className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              authModalTab === tab.id
                ? 'bg-[#0B1F3A] text-white'
                : 'text-slate-600 hover:text-[#0B1F3A]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {authModalTab === 'login' && (
        <div className="space-y-4">
          <div className="bg-[#FCF9F2] border border-[#D4AF63]/40 rounded-xl p-4 text-xs text-slate-700 leading-relaxed flex gap-3">
            <ShieldCheck className="w-4 h-4 text-[#99742A] shrink-0 mt-0.5" />
            <div>
              Authenticated via Firebase Google Sign-In. Your profile, addresses, and
              order records are isolated by role-based Firestore security rules.
            </div>
          </div>

          <button
            onClick={signInWithGoogle}
            className="w-full min-h-[48px] rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#122C52] transition-colors flex items-center justify-center gap-3 cursor-pointer"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#FFFFFF"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#D4AF63"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#E2E8F0"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#FFFFFF"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Continue with Google
          </button>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <button
              onClick={() => openAuthModal('otp')}
              className="text-[#0B1F3A] font-medium hover:underline cursor-pointer"
            >
              Mobile OTP info
            </button>
            <button
              onClick={() => openAuthModal('register')}
              className="text-[#7A5C1F] font-medium hover:underline cursor-pointer"
            >
              New customer? Register
            </button>
          </div>
        </div>
      )}

      {authModalTab === 'otp' && (
        <form onSubmit={handleOtpNotice} className="space-y-4">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-600 flex gap-2.5 leading-relaxed">
            <Info className="w-4 h-4 text-[#0B1F3A] shrink-0 mt-0.5" />
            <div>
              Real SMS OTP verification requires enabling the <strong>Phone</strong>{' '}
              sign-in provider and reCAPTCHA in the Firebase Console. Until enabled, fake
              OTP bypasses are disabled for security — use <strong>Google Sign-In</strong>{' '}
              to access your verified account.
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0B1F3A] mb-1.5">
              Mobile Number
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="+91 XXXXX XXXXX"
                className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-[#0B1F3A]"
              />
            </div>
          </div>
          {phoneError && <p className="text-xs text-[#B91C1C] font-medium">{phoneError}</p>}
          <button
            type="submit"
            className="w-full min-h-[46px] rounded-xl bg-slate-100 text-[#0B1F3A] text-sm font-semibold hover:bg-slate-200 transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            Check SMS Provider Status
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="w-full min-h-[46px] rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#122C52] transition-colors cursor-pointer"
          >
            Continue with Google Instead
          </button>
        </form>
      )}

      {authModalTab === 'register' && (
        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#0B1F3A] mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="Your full name"
                className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0B1F3A]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B1F3A] mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0B1F3A]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B1F3A] mb-1.5">
              Mobile Number
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                value={regPhone}
                onChange={(e) => setRegPhone(e.target.value)}
                placeholder="+91 XXXXX XXXXX"
                className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-[#0B1F3A]"
              />
            </div>
          </div>
          {regError && <p className="text-xs text-[#B91C1C] font-medium">{regError}</p>}
          <button
            type="submit"
            className="w-full min-h-[46px] rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#122C52] transition-colors cursor-pointer"
          >
            Continue &amp; Verify with Google
          </button>
          <p className="text-[11px] text-slate-500 text-center">
            New accounts are created strictly with the Customer role. Elevated roles require
            verified Admin approval in Firestore.
          </p>
        </form>
      )}
    </ModalSheet>
  );
}
