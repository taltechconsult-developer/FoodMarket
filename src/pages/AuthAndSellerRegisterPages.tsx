import React, { useState } from 'react';
import { CheckCircle2, ShieldCheck, Store } from 'lucide-react';
import { LAGOS_CITIES, NIGERIAN_BANKS, NIGERIAN_STATES } from '../lib/constants.ts';
import { registerSellerApplication } from '../lib/marketplaceService.ts';
import type { AppRoute, SellerProfile, UserProfile } from '../types/marketplace.ts';

export function AuthPage({
  brandName,
  userProfile,
  onGoogleSignIn,
  onNavigate,
}: {
  brandName: string;
  userProfile: UserProfile | null;
  onGoogleSignIn: () => Promise<void>;
  onNavigate: (route: AppRoute) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await onGoogleSignIn();
    } catch {
      setError('Sign-in was cancelled or blocked. Please allow popups and try again.');
    } finally {
      setLoading(false);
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
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532D]"
            >
              Customer dashboard
            </button>
            {userProfile.role === 'admin' && (
              <button
                type="button"
                onClick={() => onNavigate({ page: 'admin-dashboard' })}
                className="px-5 py-2.5 text-sm font-medium text-[#142018] bg-[#F2F4F0] rounded-lg hover:bg-[#E4E7E2]"
              >
                Admin console
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white border border-[#E4E7E2] rounded-2xl p-8">
        <p className="text-xs font-medium text-[#166534] mb-2">{brandName} account</p>
        <h1 className="font-display text-2xl font-bold text-[#142018] mb-2">
          Sign in or create account
        </h1>
        <p className="text-sm text-[#526056] leading-relaxed mb-6">
          Access your orders, saved Lagos delivery addresses, verified reviews, seller storefront, or admin panel.
        </p>

        <button
          type="button"
          disabled={loading}
          onClick={handleLogin}
          className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] transition-colors disabled:opacity-60"
        >
          {loading ? 'Signing in...' : 'Continue with Google'}
        </button>

        {error && <p className="text-xs text-[#B91C1C] mt-4">{error}</p>}

        <p className="text-xs text-[#6B776F] mt-6 leading-relaxed flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-[#166534] shrink-0 mt-0.5" />
          Authentication uses verified Google sign-in. To also enable email/password sign-in, activate Email/Password under Authentication in your Firebase Console.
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
  onGoogleSignIn,
  onRegistered,
  onNavigate,
}: {
  brandName: string;
  userProfile: UserProfile | null;
  existingSeller: SellerProfile | null;
  commissionRate: number;
  onGoogleSignIn: () => Promise<void>;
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
            Keep {100 - commissionRate}% of every completed product sale. Sign in first to submit your vendor store application and bank payout details.
          </p>
          <button
            type="button"
            onClick={() => void onGoogleSignIn()}
            className="px-6 py-3 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D]"
          >
            Sign in to apply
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
