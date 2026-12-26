import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Mail, RefreshCw, ShieldCheck, Store } from 'lucide-react';
import { LAGOS_CITIES, NIGERIAN_BANKS, NIGERIAN_STATES } from '../lib/constants.ts';
import { formatAuthError } from '../lib/firebase.ts';
import { registerSellerApplication } from '../lib/marketplaceService.ts';
import type { AppRoute, SellerProfile, UserProfile } from '../types/marketplace.ts';

type AuthMode = 'signin' | 'signup' | 'reset';

export interface UnverifiedAuthUser {
  email: string;
  displayName: string;
}

export function AuthPage({
  brandName,
  userProfile,
  unverifiedUser,
  onGoogleSignIn,
  onEmailSignIn,
  onEmailSignUp,
  onPasswordReset,
  onResendVerification,
  onRefreshVerification,
  onSignOut,
  onNavigate,
}: {
  brandName: string;
  userProfile: UserProfile | null;
  unverifiedUser: UnverifiedAuthUser | null;
  onGoogleSignIn: () => Promise<void>;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onEmailSignUp: (fullName: string, email: string, password: string) => Promise<void>;
  onPasswordReset: (email: string) => Promise<void>;
  onResendVerification: () => Promise<void>;
  onRefreshVerification: () => Promise<boolean>;
  onSignOut: () => Promise<void>;
  onNavigate: (route: AppRoute) => void;
}) {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError('');
    setNotice('');
  };

  const handleGoogleLogin = async () => {
    setError('');
    setNotice('');
    setGoogleLoading(true);
    try {
      await onGoogleSignIn();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Please enter your email address.');
      return;
    }

    if (mode === 'reset') {
      setLoading(true);
      try {
        await onPasswordReset(cleanEmail);
        setNotice('Password reset link sent. Please check your inbox and spam folder.');
      } catch (err) {
        setError(formatAuthError(err));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === 'signup' && fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signin') {
        await onEmailSignIn(cleanEmail, password);
      } else {
        await onEmailSignUp(fullName.trim(), cleanEmail, password);
        setNotice('Account created! We sent a verification link to your email.');
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleCheckVerified = async () => {
    setError('');
    setNotice('');
    setVerifyLoading(true);
    try {
      const verified = await onRefreshVerification();
      if (!verified) {
        setNotice('Your email is not verified yet. Please click the link we emailed you and try again.');
      }
    } catch {
      setError('Unable to check verification status right now. Please try again.');
    } finally {
      setVerifyLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setNotice('');
    setResendLoading(true);
    try {
      await onResendVerification();
      setNotice('A fresh verification email has been sent. Please check your inbox and spam folder.');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setResendLoading(false);
    }
  };

  if (userProfile) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="bg-white border border-[#E4E7E2] rounded-2xl p-8">
          <h1 className="font-display text-2xl font-bold text-[#142018] mb-2">
            Signed in as {userProfile.fullName}
          </h1>
          <p className="text-sm text-[#526056] mb-6">{userProfile.email}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'customer-dashboard' })}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532D] transition-colors"
            >
              Customer dashboard
            </button>
            {userProfile.role === 'seller' && (
              <button
                type="button"
                onClick={() => onNavigate({ page: 'seller-dashboard' })}
                className="px-5 py-2.5 text-sm font-medium text-[#142018] bg-[#F2F4F0] rounded-lg hover:bg-[#E4E7E2] transition-colors"
              >
                Seller dashboard
              </button>
            )}
            {userProfile.role === 'admin' && (
              <button
                type="button"
                onClick={() => onNavigate({ page: 'admin-dashboard' })}
                className="px-5 py-2.5 text-sm font-medium text-[#142018] bg-[#F2F4F0] rounded-lg hover:bg-[#E4E7E2] transition-colors"
              >
                Admin console
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (unverifiedUser) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white border border-[#E4E7E2] rounded-2xl p-8 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#ECFDF3] text-[#166534] flex items-center justify-center mx-auto mb-4">
            <Mail className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#142018] mb-2">
            Verify your email
          </h1>
          <p className="text-sm text-[#526056] leading-relaxed mb-6">
            We sent a confirmation link to{' '}
            <strong className="font-semibold text-[#142018]">{unverifiedUser.email}</strong>.
            Open it to activate your account, save addresses, and place orders.
          </p>

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={verifyLoading}
              onClick={handleCheckVerified}
              className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] active:scale-[0.98] transition-all disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${verifyLoading ? 'animate-spin' : ''}`} />
              {verifyLoading ? 'Checking...' : "I've verified my email"}
            </button>

            <button
              type="button"
              disabled={resendLoading}
              onClick={handleResend}
              className="w-full py-2.5 px-4 text-sm font-medium text-[#142018] bg-[#F2F4F0] rounded-lg hover:bg-[#E4E7E2] transition-colors disabled:opacity-60"
            >
              {resendLoading ? 'Sending...' : 'Resend verification email'}
            </button>
          </div>

          {notice && (
            <p className="text-xs text-[#166534] bg-[#ECFDF3] border border-[#BBF7D0] rounded-lg px-3 py-2.5 mt-4">
              {notice}
            </p>
          )}
          {error && (
            <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2.5 mt-4">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={() => void onSignOut()}
            className="mt-6 text-xs font-medium text-[#6B776F] hover:text-[#142018] underline underline-offset-2"
          >
            Sign out or use another account
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-14 sm:py-16">
      <div className="bg-white border border-[#E4E7E2] rounded-2xl p-7 sm:p-8 shadow-sm">
        <p className="text-xs font-medium text-[#166534] mb-1.5">{brandName} account</p>
        <h1 className="font-display text-2xl font-bold text-[#142018] mb-1.5">
          {mode === 'signin'
            ? 'Welcome back'
            : mode === 'signup'
              ? 'Create your account'
              : 'Reset your password'}
        </h1>
        <p className="text-sm text-[#526056] leading-relaxed mb-6">
          {mode === 'reset'
            ? 'Enter the email address for your account and we will send you a reset link.'
            : 'Track orders, save Lagos delivery addresses, write reviews, or manage a seller store.'}
        </p>

        {mode !== 'reset' && (
          <div className="grid grid-cols-2 p-1 mb-6 bg-[#F2F4F0] rounded-lg" role="tablist" aria-label="Account mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => switchMode('signin')}
              className={`py-2 text-xs font-semibold rounded-md transition-all ${
                mode === 'signin'
                  ? 'bg-white text-[#142018] shadow-xs'
                  : 'text-[#526056] hover:text-[#142018]'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => switchMode('signup')}
              className={`py-2 text-xs font-semibold rounded-md transition-all ${
                mode === 'signup'
                  ? 'bg-white text-[#142018] shadow-xs'
                  : 'text-[#526056] hover:text-[#142018]'
              }`}
            >
              Create account
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-fullname" className="block text-xs font-medium text-[#526056] mb-1">
                Full name
              </label>
              <input
                id="auth-fullname"
                type="text"
                autoComplete="name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Chidinma Okafor"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg focus:outline-none focus:border-[#166534] transition-colors"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-[#526056] mb-1">
              Email address
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg focus:outline-none focus:border-[#166534] transition-colors"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="auth-password" className="block text-xs font-medium text-[#526056]">
                  Password
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => switchMode('reset')}
                    className="text-xs font-medium text-[#166534] hover:text-[#14532D]"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg focus:outline-none focus:border-[#166534] transition-colors"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6B776F] hover:text-[#142018]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2.5">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="text-xs text-[#166534] bg-[#ECFDF3] border border-[#BBF7D0] rounded-lg px-3 py-2.5">
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] active:scale-[0.98] transition-all disabled:opacity-60"
          >
            {loading
              ? 'Please wait...'
              : mode === 'signin'
                ? 'Sign in with email'
                : mode === 'signup'
                  ? 'Create account'
                  : 'Send reset link'}
          </button>
        </form>

        {mode === 'reset' ? (
          <button
            type="button"
            onClick={() => switchMode('signin')}
            className="w-full mt-4 text-xs font-medium text-[#166534] hover:text-[#14532D]"
          >
            Back to sign in
          </button>
        ) : (
          <>
            <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-[#8A968D]">
              <span className="flex-1 h-px bg-[#E4E7E2]" />
              <span>or</span>
              <span className="flex-1 h-px bg-[#E4E7E2]" />
            </div>

            <button
              type="button"
              disabled={googleLoading || loading}
              onClick={handleGoogleLogin}
              className="w-full py-2.5 px-4 text-sm font-medium text-[#142018] bg-white border border-[#D4DAD0] rounded-lg hover:bg-[#F8F9F7] active:scale-[0.98] transition-all disabled:opacity-60"
            >
              {googleLoading ? 'Connecting to Google...' : 'Continue with Google'}
            </button>
          </>
        )}

        <p className="text-xs text-[#6B776F] mt-6 leading-relaxed flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-[#166534] shrink-0 mt-0.5" />
          <span>
            New email accounts receive a quick verification link to protect your orders and saved Lagos delivery addresses.
          </span>
        </p>
      </div>
    </div>
  );
}

export function SellerRegisterPage({
  brandName,
  userProfile,
  existingSeller,
  commissionRate,
  onRegistered,
  onNavigate,
}: {
  brandName: string;
  userProfile: UserProfile | null;
  existingSeller: SellerProfile | null;
  commissionRate: number;
  onRegistered: () => Promise<void>;
  onNavigate: (route: AppRoute) => void;
}) {
  const [fullName, setFullName] = useState(userProfile?.fullName || '');
  const [businessName, setBusinessName] = useState('');
  const [description, setDescription] = useState('');
  const [email, setEmail] = useState(userProfile?.email || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [businessAddress, setBusinessAddress] = useState('');
  const [state, setState] = useState('Lagos');
  const [city, setCity] = useState('Ikeja');
  const [deliveryFee, setDeliveryFee] = useState('2500');
  const [deliveryPolicy, setDeliveryPolicy] = useState('Direct rider delivery across Lagos within 24–48 hours of payment verification.');
  const [bankName, setBankName] = useState(NIGERIAN_BANKS[0]);
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [idDocumentType, setIdDocumentType] = useState('NIN Slip / Card');
  const [idDocumentRef, setIdDocumentRef] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!userProfile) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-[#E4E7E2] rounded-2xl p-8">
          <div className="w-12 h-12 rounded-xl bg-[#ECFDF3] text-[#166534] flex items-center justify-center mx-auto mb-4">
            <Store className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#142018] mb-2">
            Become a {brandName} seller
          </h1>
          <p className="text-sm text-[#526056] mb-6 leading-relaxed">
            Keep {100 - commissionRate}% of every completed product sale. Sign in or create an account with your email or Google to apply.
          </p>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'auth' })}
            className="px-6 py-3 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] active:scale-[0.98] transition-all"
          >
            Sign in or create account
          </button>
        </div>
      </div>
    );
  }

  if (existingSeller || submitted) {
    const status = existingSeller?.status || 'pending';
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-[#E4E7E2] rounded-2xl p-8">
          <div className="w-12 h-12 rounded-full bg-[#ECFDF3] text-[#166534] flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#142018] mb-2">
            {status === 'approved' ? 'Your seller store is live' : 'Application submitted'}
          </h1>
          <p className="text-sm text-[#526056] mb-6 leading-relaxed">
            {status === 'approved'
              ? 'Manage products, incoming vendor sub-orders, commission history, and payouts from your dashboard.'
              : `Current verification status: ${status.toUpperCase()}. An administrator must review and approve your store before products go live.`}
          </p>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'seller-dashboard' })}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D]"
          >
            Open seller dashboard
          </button>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (accountNumber.replace(/\D/g, '').length < 10) {
      setError('Enter a valid 10-digit Nigerian bank account number (NUBAN).');
      return;
    }
    setSubmitting(true);
    try {
      await registerSellerApplication({
        uid: userProfile.uid,
        fullName,
        businessName,
        description,
        email,
        phone,
        businessAddress,
        city,
        state,
        deliveryFee: Number(deliveryFee) || 2500,
        deliveryPolicy,
        bankName,
        accountName,
        accountNumber: accountNumber.replace(/\D/g, ''),
        idDocumentType,
        idDocumentRef,
      });
      await onRegistered();
      setSubmitted(true);
    } catch {
      setError('Unable to submit vendor application. Please check all fields and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-display text-3xl font-bold text-[#142018]">Register as a vendor</h1>
      <p className="text-sm text-[#526056] mt-1 mb-8">
        Your bank account and ID verification details are stored privately and visible only to you and marketplace administrators.
      </p>

      <form onSubmit={handleSubmit} className="bg-white border border-[#E4E7E2] rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#526056] mb-1">Owner full name</label>
            <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#526056] mb-1">Store / business name</label>
            <input required value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="e.g. Surulere Agro Foods" className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#526056] mb-1">About your store</label>
          <textarea required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What foodstuff staples do you supply and where do you source them?" className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#526056] mb-1">Business email</label>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#526056] mb-1">Phone number</label>
            <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0803 000 0000" className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#526056] mb-1">Physical shop or warehouse address</label>
          <input required value={businessAddress} onChange={(e) => setBusinessAddress(e.target.value)} className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#526056] mb-1">State</label>
            <select value={state} onChange={(e) => setState(e.target.value)} className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg">
              {NIGERIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#526056] mb-1">City / Market area</label>
            {state === 'Lagos' ? (
              <select value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg">
                {LAGOS_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            ) : (
              <input required value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-[#526056] mb-1">Flat delivery fee (₦)</label>
            <input required type="number" min={0} value={deliveryFee} onChange={(e) => setDeliveryFee(e.target.value)} className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg tabular-nums" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#526056] mb-1">Delivery policy</label>
          <input value={deliveryPolicy} onChange={(e) => setDeliveryPolicy(e.target.value)} className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
        </div>

        <div className="pt-5 border-t border-[#ECEFE9] space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#142018]">Payout bank details (Private)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">Bank</label>
              <select value={bankName} onChange={(e) => setBankName(e.target.value)} className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg">
                {NIGERIAN_BANKS.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">Account name</label>
              <input required value={accountName} onChange={(e) => setAccountName(e.target.value)} className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">Account number</label>
              <input required maxLength={10} value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} placeholder="0123456789" className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg font-mono tabular-nums" />
            </div>
          </div>
        </div>

        <div className="pt-5 border-t border-[#ECEFE9] space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#142018]">Identity verification (Private)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">Document type</label>
              <select value={idDocumentType} onChange={(e) => setIdDocumentType(e.target.value)} className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg">
                <option value="NIN Slip / Card">NIN Slip / Card</option>
                <option value="International Passport">International Passport</option>
                <option value="Driver's Licence">Driver's Licence</option>
                <option value="Voter's Card">Voter's Card</option>
                <option value="CAC Business Certificate">CAC Business Certificate</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">Document reference number</label>
              <input required value={idDocumentRef} onChange={(e) => setIdDocumentRef(e.target.value)} placeholder="Last 6 digits or CAC RC number" className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg font-mono" />
            </div>
          </div>
        </div>

        {error && <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] p-3 rounded-lg">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3.5 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] disabled:opacity-60"
        >
          {submitting ? 'Submitting application...' : 'Submit seller application for approval'}
        </button>
      </form>
    </div>
  );
}
