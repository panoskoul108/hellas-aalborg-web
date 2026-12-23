'use client';
import React, { useState, useEffect } from 'react';
import { Icons } from '../Icons';
import { supabase } from '../../app/supabase';

interface AuthCheckoutStepProps {
  lang: 'da' | 'en' | 'el';
  ui: any;
  t: any;
  chatUi: any;
  auth: any;
  onProceedToCheckout: () => void;
}

export default function AuthCheckoutStep({
  lang,
  ui,
  t,
  chatUi,
  auth,
  onProceedToCheckout,
}: AuthCheckoutStepProps) {
  const [showAuthForm, setShowAuthForm] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  useEffect(() => {
    setShowAuthForm(false);
    setResetMode(false);
    setResetSent(false);
    setResetError('');
    if (auth.setVerificationSent) auth.setVerificationSent(false);
  }, []);

  const verifyTexts = {
    da: {
      title: 'Bekræft din e-mail',
      desc: `Vi har sendt et bekræftelseslink til ${auth.email}. Klik på linket i din indbakke (tjek evt. spam) for at aktivere din konto og få dine 35 DKK i velkomstbonus!`,
      goToLogin: 'Gå til login',
    },
    en: {
      title: 'Verify your email',
      desc: `We sent a confirmation link to ${auth.email}. Click the link in your inbox (check spam if needed) to activate your account and unlock your 35 DKK bonus!`,
      goToLogin: 'Go to login',
    },
    el: {
      title: 'Επιβεβαίωσε το email σου',
      desc: `Στείλαμε σύνδεσμο επιβεβαίωσης στο ${auth.email}. Πάτα το link στα εισερχόμενά σου (έλεγξε και τα spam) για να ενεργοποιηθεί ο λογαριασμός σου και τα 35 DKK δώρο!`,
      goToLogin: 'Μετάβαση στη σύνδεση',
    },
  }[lang];

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');
    setResetSent(false);

    const targetEmail = (resetEmail || auth.email || '').trim();
    if (!targetEmail) {
      setResetError(chatUi.missingEmail);
      return;
    }

    setResetLoading(true);
    try {
      const redirectTo = `${window.location.origin}/reset-password`;
      const { error } = await supabase.auth.resetPasswordForEmail(targetEmail, {
        redirectTo,
      });
      if (error) throw error;
      setResetSent(true);
    } catch (err: any) {
      setResetError(err?.message || 'Error');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 py-2">
      <div className="bg-white border border-[#BAE6FD] rounded-2xl p-5 flex items-center gap-4 shadow-sm">
        <div className="w-10 h-10 rounded-full bg-[#E6F6FC] text-[#0284C7] flex items-center justify-center shrink-0 border border-[#BAE6FD]">
          <Icons.Gift />
        </div>
        <div>
          <h4 className="font-bold text-[#0C2D48] text-sm mb-1">
            {lang === 'da'
              ? 'Opret konto & få 35 DKK!'
              : lang === 'en'
              ? 'Create an account & get 35 DKK!'
              : 'Φτιάξε λογαριασμό & κέρδισε 35 DKK!'}
          </h4>
          <p className="text-xs text-[#0C2D48]/70 leading-relaxed">
            {lang === 'da'
              ? 'Saml point og spar på dine næste ordrer.'
              : lang === 'en'
              ? 'Collect points and save on your next orders.'
              : 'Μάζεψε πόντους και κέρδισε έκπτωση στις επόμενες παραγγελίες σου.'}
          </p>
        </div>
      </div>

      {auth.verificationSent ? (
        <div className="flex flex-col gap-4">
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto text-2xl">
              ✉️
            </div>
            <h3 className="text-base font-black text-[#0C2D48] uppercase tracking-wide">
              {verifyTexts.title}
            </h3>
            <p className="text-xs text-[#0C2D48]/80 leading-relaxed">{verifyTexts.desc}</p>
            <button
              type="button"
              onClick={() => {
                auth.setVerificationSent(false);
                auth.setAuthMode('login');
              }}
              className="w-full bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold py-3.5 rounded-xl text-xs uppercase tracking-wide transition-colors"
            >
              {verifyTexts.goToLogin}
            </button>
          </div>

          <button
            type="button"
            onClick={onProceedToCheckout}
            className="w-full bg-white hover:bg-[#F4FAFF] text-[#0C2D48] font-bold py-4 rounded-xl border border-[#0284C7]/35 uppercase tracking-wide transition-colors"
          >
            {ui.guestCheckout}
          </button>
        </div>
      ) : !showAuthForm ? (
        <div className="flex flex-col gap-4 mt-2">
          <button
            type="button"
            onClick={() => setShowAuthForm(true)}
            className="w-full bg-[#0284C7] hover:bg-[#0369A1] text-white font-black py-4 rounded-xl uppercase tracking-wide transition-transform active:scale-95 shadow-md"
          >
            {lang === 'da'
              ? 'Opret konto / Log ind'
              : lang === 'en'
              ? 'Create Account / Login'
              : 'Εγγραφη / Εισοδος'}
          </button>

          <div className="flex items-center gap-4 my-2">
            <hr className="flex-1 border-[#BAE6FD]" />
            <span className="text-xs text-[#0C2D48]/60 font-bold uppercase">{ui.or}</span>
            <hr className="flex-1 border-[#BAE6FD]" />
          </div>

          <div className="text-center">
            <button
              type="button"
              onClick={onProceedToCheckout}
              className="w-full bg-white hover:bg-[#F4FAFF] text-[#0C2D48] font-bold py-4 rounded-xl border border-[#0284C7]/35 uppercase tracking-wide transition-colors"
            >
              {ui.guestCheckout}
            </button>
            <p className="text-[#0C2D48]/70 text-xs mt-4">{ui.guestDesc}</p>
          </div>
        </div>
      ) : resetMode ? (
        <div className="flex flex-col gap-4">
          <div className="bg-white p-6 rounded-2xl border border-[#BAE6FD] shadow-sm relative">
            <button
              type="button"
              onClick={() => {
                setShowAuthForm(false);
                setResetMode(false);
              }}
              className="absolute top-4 right-4 text-[#0C2D48]/50 hover:text-[#0C2D48] p-1"
            >
              <Icons.Close />
            </button>

            <h3 className="text-base font-bold text-[#0C2D48] text-center mb-2 uppercase tracking-wide">
              {chatUi.resetTitle}
            </h3>
            <p className="text-xs text-[#0C2D48]/70 text-center mb-5 leading-relaxed">
              {chatUi.resetDesc}
            </p>

            {resetError && (
              <div className="bg-rose-50 text-rose-700 p-3 rounded-lg text-xs font-bold text-center border border-rose-200 mb-4">
                {resetError}
              </div>
            )}

            {resetSent ? (
              <div className="space-y-4">
                <div className="bg-emerald-50 text-emerald-800 p-4 rounded-xl text-xs font-medium text-center border border-emerald-200 leading-relaxed">
                  {chatUi.resetSuccess}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setResetMode(false);
                    setResetSent(false);
                  }}
                  className="w-full bg-white hover:bg-[#F4FAFF] text-[#0C2D48] border border-[#0284C7]/35 font-bold py-3.5 rounded-xl text-xs uppercase tracking-wide transition-colors"
                >
                  {chatUi.backToLogin}
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotPassword} className="flex flex-col gap-4">
                <input
                  type="email"
                  placeholder={ui.emailPlh}
                  value={resetEmail || auth.email || ''}
                  onChange={(e) => {
                    setResetEmail(e.target.value);
                    if (auth.setEmail) auth.setEmail(e.target.value);
                  }}
                  required
                  className="w-full bg-[#F4FAFF] border border-[#BAE6FD] rounded-xl p-4 text-[#0C2D48] text-sm outline-none focus:border-[#0284C7] transition-colors placeholder:text-[#0C2D48]/45"
                />
                <button
                  type="submit"
                  disabled={resetLoading}
                  className="w-full bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold py-4 rounded-xl uppercase tracking-wide transition-colors disabled:opacity-50"
                >
                  {resetLoading ? chatUi.sendingLink : chatUi.sendResetLink}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResetMode(false);
                    setResetError('');
                  }}
                  className="w-full text-xs text-[#0E7490] hover:text-[#0369A1] font-bold mt-1 transition-colors"
                >
                  {chatUi.backToLogin}
                </button>
              </form>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="bg-white p-6 rounded-2xl border border-[#BAE6FD] shadow-sm relative">
            <button
              type="button"
              onClick={() => setShowAuthForm(false)}
              className="absolute top-4 right-4 text-[#0C2D48]/50 hover:text-[#0C2D48] p-1"
            >
              <Icons.Close />
            </button>

            <h3 className="text-base font-bold text-[#0C2D48] text-center mb-6 uppercase tracking-wide">
              {auth.authMode === 'signup' ? ui.regTitle : ui.loginTitle}
            </h3>

            <form
              onSubmit={(e) => auth.handleAuth(e, onProceedToCheckout)}
              className="flex flex-col gap-4"
            >
              {auth.authError && (
                <div className="bg-rose-50 text-rose-700 p-3 rounded-lg text-sm font-medium text-center border border-rose-200">
                  {auth.authError}
                </div>
              )}

              {auth.authMode === 'signup' && (
                <div className="flex flex-col gap-4">
                  <input
                    type="text"
                    placeholder={ui.nameLabel}
                    value={auth.regName}
                    onChange={(e) => auth.setRegName(e.target.value)}
                    required
                    className="w-full bg-[#F4FAFF] border border-[#BAE6FD] rounded-xl p-4 text-[#0C2D48] text-sm outline-none focus:border-[#0284C7] transition-colors placeholder:text-[#0C2D48]/45"
                  />
                  <input
                    type="tel"
                    placeholder={ui.phoneLabel}
                    value={auth.regPhone}
                    onChange={(e) => auth.setRegPhone(e.target.value)}
                    required
                    className="w-full bg-[#F4FAFF] border border-[#BAE6FD] rounded-xl p-4 text-[#0C2D48] text-sm outline-none focus:border-[#0284C7] transition-colors placeholder:text-[#0C2D48]/45"
                  />
                  <input
                    type="text"
                    onFocus={(e) => (e.target.type = 'date')}
                    onBlur={(e) => {
                      if (!e.target.value) e.target.type = 'text';
                    }}
                    placeholder={t.dobPlaceholder}
                    value={auth.regDob}
                    onChange={(e) => auth.setRegDob(e.target.value)}
                    className="w-full bg-[#F4FAFF] border border-[#BAE6FD] rounded-xl p-4 text-[#0C2D48] text-sm outline-none focus:border-[#0284C7] transition-colors placeholder:text-[#0C2D48]/45"
                  />
                </div>
              )}
              <input
                type="email"
                placeholder={ui.emailPlh}
                value={auth.email}
                onChange={(e) => auth.setEmail(e.target.value)}
                required
                className="w-full bg-[#F4FAFF] border border-[#BAE6FD] rounded-xl p-4 text-[#0C2D48] text-sm outline-none focus:border-[#0284C7] transition-colors placeholder:text-[#0C2D48]/45"
              />
              <input
                type="password"
                placeholder={ui.passPlh}
                value={auth.password}
                onChange={(e) => auth.setPassword(e.target.value)}
                required
                className="w-full bg-[#F4FAFF] border border-[#BAE6FD] rounded-xl p-4 text-[#0C2D48] text-sm outline-none focus:border-[#0284C7] transition-colors placeholder:text-[#0C2D48]/45"
              />

              {auth.authMode === 'login' && (
                <div className="flex justify-end -mt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(auth.email || '');
                      setResetSent(false);
                      setResetError('');
                      setResetMode(true);
                    }}
                    className="text-xs text-[#0E7490] hover:text-[#0369A1] font-bold transition-colors"
                  >
                    {chatUi.forgotPass}
                  </button>
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold py-4 rounded-xl mt-2 uppercase tracking-wide transition-colors"
              >
                {auth.authMode === 'signup' ? ui.regTitle : ui.loginTitle}
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                auth.setAuthMode(auth.authMode === 'signup' ? 'login' : 'signup');
                auth.setAuthError('');
              }}
              className="w-full text-sm text-[#0E7490] hover:text-[#0369A1] mt-6 font-bold transition-colors"
            >
              {auth.authMode === 'signup' ? ui.hasAcc : ui.noAcc}
            </button>
          </div>

          <div className="flex items-center gap-4 my-2">
            <hr className="flex-1 border-[#BAE6FD]" />
            <span className="text-xs text-[#0C2D48]/60 font-bold uppercase">{ui.or}</span>
            <hr className="flex-1 border-[#BAE6FD]" />
          </div>

          <button
            type="button"
            onClick={onProceedToCheckout}
            className="w-full bg-white hover:bg-[#F4FAFF] text-[#0C2D48] font-bold py-4 rounded-xl border border-[#0284C7]/35 uppercase tracking-wide transition-colors"
          >
            {ui.guestCheckout}
          </button>
        </div>
      )}
    </div>
  );
}
