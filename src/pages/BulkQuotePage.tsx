import React, { useState } from 'react';
import { Building2, CheckCircle2, MessageCircle, PackageCheck, Phone, Plus } from 'lucide-react';
import {
  LAGOS_CITIES,
  ORDER_PHONE_PRIMARY,
  ORDER_PHONE_SECONDARY,
  WHATSAPP_ORDER_NUMBER,
} from '../lib/constants.ts';
import { submitBulkQuote } from '../lib/marketplaceService.ts';
import type { AppRoute, BulkQuote, PlatformSettings, UserProfile } from '../types/marketplace.ts';

const QUICK_BULK_ITEMS = [
  '50kg Foreign Parboiled Rice',
  '50kg Local/Ofada Rice',
  '25L Pure Palm Oil',
  '25L Vegetable/Groundnut Oil',
  '100kg Honey Beans (Oloyin)',
  'White Beans Bag',
  'Ijebu Garri (50kg sack)',
  'Carton of Instant Noodles',
  'Carton of Spaghetti',
  'Carton of Evaporated Milk',
  'Bag of Egusi (Melon seeds)',
  'Smoked Crayfish / Dried Fish',
];

const BUYER_TYPES: { value: BulkQuote['buyerType']; label: string; desc: string }[] = [
  { value: 'household', label: 'Large household', desc: 'Bulk monthly/quarterly pantry' },
  { value: 'restaurant', label: 'Restaurant / Caterer', desc: 'Weekly kitchen restocking' },
  { value: 'corporate', label: 'Office / Corporate', desc: 'Staff welfare & hampers' },
  { value: 'event', label: 'Event / Owambe', desc: 'Weddings, burials, parties' },
  { value: 'reseller', label: 'Reseller / Mini-mart', desc: 'Wholesale carton pricing' },
];

export function BulkQuotePage({
  settings,
  userProfile,
  onNavigate,
}: {
  settings: PlatformSettings;
  userProfile: UserProfile | null;
  onNavigate: (route: AppRoute) => void;
}) {
  const [contactName, setContactName] = useState(userProfile?.fullName || '');
  const [organization, setOrganization] = useState('');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [email, setEmail] = useState(userProfile?.email || '');
  const [buyerType, setBuyerType] = useState<BulkQuote['buyerType']>('event');
  const [preferredDate, setPreferredDate] = useState('');
  const [deliveryArea, setDeliveryArea] = useState('Ikeja, Lagos');
  const [itemsSummary, setItemsSummary] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedQuote, setSubmittedQuote] = useState<{ quoteNumber: string } | null>(null);

  const appendQuickItem = (item: string) => {
    setItemsSummary((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return `- 1× ${item}`;
      return `${trimmed}\n- 1× ${item}`;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (itemsSummary.trim().length < 5) {
      setError('Please list the bulk items and approximate quantities you need.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await submitBulkQuote({
        contactName,
        organization,
        phone,
        email,
        buyerType,
        preferredDate,
        deliveryArea,
        itemsSummary,
        notes,
      });
      setSubmittedQuote({ quoteNumber: res.quoteNumber });
    } catch {
      setError('Could not submit quote request right now. Please try again or reach us on WhatsApp.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappText = submittedQuote
    ? [
        `Hello ${settings.brandName}, I just submitted a bulk quote request.`,
        `Quote Ref: ${submittedQuote.quoteNumber}`,
        `Name: ${contactName}${organization ? ` (${organization})` : ''}`,
        `Category: ${buyerType}`,
        `Delivery area: ${deliveryArea}`,
        preferredDate ? `Target date: ${preferredDate}` : '',
        '',
        `Items needed:`,
        itemsSummary.trim(),
      ]
        .filter((l) => l !== '')
        .join('\n')
    : '';

  if (submittedQuote) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="bg-white border border-[#E4E7E2] rounded-2xl p-8 space-y-5">
          <div className="w-12 h-12 rounded-full bg-[#ECFDF3] text-[#166534] flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-[#142018]">
              Bulk quote request received
            </h1>
            <p className="text-sm text-[#526056] mt-1.5 leading-relaxed">
              Your quote reference is{' '}
              <strong className="font-mono text-[#142018]">{submittedQuote.quoteNumber}</strong>.
              Our wholesale desk reviews bulk, catering, and event lists and responds with best market pricing.
            </p>
          </div>
          <div className="bg-[#F8F9F7] border border-[#E4E7E2] rounded-xl p-4 text-xs text-[#3F4D43] whitespace-pre-line">
            {itemsSummary.trim()}
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href={`https://wa.me/${WHATSAPP_ORDER_NUMBER}?text=${encodeURIComponent(whatsappText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D]"
            >
              <MessageCircle className="w-4 h-4" />
              Follow up on WhatsApp
            </a>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'shop' })}
              className="px-5 py-2.5 text-sm font-medium text-[#142018] bg-[#F2F4F0] rounded-lg hover:bg-[#E4E7E2]"
            >
              Browse marketplace
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="max-w-2xl mb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#166534] mb-2">
          Wholesale · Catering · Corporate · Events
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#142018] tracking-tight">
          Request a custom bulk quote
        </h1>
        <p className="text-sm text-[#526056] mt-2 leading-relaxed">
          Ordering 50kg bags, 25L oil kegs, full cartons, staff welfare hampers, or supplies for an event in Lagos?
          Send us your list and get consolidated wholesale pricing from verified vendors.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 bg-white border border-[#E4E7E2] rounded-2xl p-6 sm:p-8 space-y-6"
        >
          <div>
            <p className="text-xs font-medium text-[#526056] mb-2">Who are you buying for?</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {BUYER_TYPES.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setBuyerType(opt.value)}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    buyerType === opt.value
                      ? 'border-[#166534] bg-[#ECFDF3]/70'
                      : 'border-[#E4E7E2] hover:border-[#CFD6CB]'
                  }`}
                >
                  <p className="text-xs font-semibold text-[#142018]">{opt.label}</p>
                  <p className="text-[11px] text-[#526056] mt-0.5">{opt.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">Full name *</label>
              <input
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Your name"
                className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">Company / Event name (optional)</label>
              <input
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="e.g. Bella Kitchen, Adewale Wedding"
                className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">Phone / WhatsApp *</label>
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0803 000 0000"
                className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">Email address *</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">Delivery area *</label>
              <input
                required
                list="fm-bulk-areas"
                value={deliveryArea}
                onChange={(e) => setDeliveryArea(e.target.value)}
                placeholder="e.g. Lekki Phase 1, Lagos"
                className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
              />
              <datalist id="fm-bulk-areas">
                {LAGOS_CITIES.map((c) => (
                  <option key={c} value={`${c}, Lagos`} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">Preferred delivery date</label>
              <input
                type="date"
                value={preferredDate}
                min={new Date().toISOString().split('T')[0]}
                onChange={(e) => setPreferredDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <label className="block text-xs font-medium text-[#526056]">
              Items &amp; quantities needed *
            </label>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_BULK_ITEMS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => appendQuickItem(item)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#14532D] bg-[#ECFDF3] border border-[#BBF7D0] rounded-md hover:bg-[#DCFCE7] transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  {item}
                </button>
              ))}
            </div>
            <textarea
              required
              rows={5}
              value={itemsSummary}
              onChange={(e) => setItemsSummary(e.target.value)}
              placeholder={'Example:\n- 4× 50kg Foreign Parboiled Rice\n- 2× 25L Pure Palm Oil\n- 10× Cartons of Spaghetti'}
              className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#526056] mb-1">
              Additional notes (packaging, hampers, recurring schedule, invoice name)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional delivery or packaging instructions..."
              className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
            />
          </div>

          {error && (
            <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 rounded-lg">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto px-7 py-3 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] disabled:opacity-60"
          >
            {submitting ? 'Submitting quote request...' : 'Submit bulk quote request'}
          </button>
        </form>

        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-[#E4E7E2] rounded-2xl p-6 space-y-4">
            <div className="w-10 h-10 rounded-lg bg-[#ECFDF3] text-[#166534] flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
            <h2 className="font-display text-lg font-semibold text-[#142018]">
              Why order wholesale with us?
            </h2>
            <ul className="space-y-3 text-xs text-[#526056] leading-relaxed">
              <li className="flex items-start gap-2">
                <PackageCheck className="w-4 h-4 text-[#166534] shrink-0 mt-0.5" />
                <span>Consolidated multi-vendor sourcing with one invoice and scheduled van delivery.</span>
              </li>
              <li className="flex items-start gap-2">
                <PackageCheck className="w-4 h-4 text-[#166534] shrink-0 mt-0.5" />
                <span>Accurate market weights — verified bags, kegs, paint buckets, and cartons.</span>
              </li>
              <li className="flex items-start gap-2">
                <PackageCheck className="w-4 h-4 text-[#166534] shrink-0 mt-0.5" />
                <span>Direct Bank Transfer invoicing and flexible weekly/monthly restock pricing.</span>
              </li>
            </ul>
          </div>

          <div className="bg-[#14532D] text-white rounded-2xl p-6 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#86EFAC]">
              Urgent event or restaurant order?
            </p>
            <p className="text-sm text-white/90 leading-relaxed">
              Call our wholesale desk directly for same-day stock availability.
            </p>
            <div className="space-y-1 font-mono text-sm tabular-nums pt-1">
              <a href={`tel:${ORDER_PHONE_PRIMARY}`} className="flex items-center gap-2 hover:text-[#86EFAC]">
                <Phone className="w-3.5 h-3.5" />
                {ORDER_PHONE_PRIMARY}
              </a>
              <a href={`tel:${ORDER_PHONE_SECONDARY}`} className="flex items-center gap-2 hover:text-[#86EFAC]">
                <Phone className="w-3.5 h-3.5" />
                {ORDER_PHONE_SECONDARY}
              </a>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
