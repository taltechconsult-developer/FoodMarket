import React, { useState } from 'react';
import { CheckCircle2, Clock, MessageCircle, Package, Search, ShieldCheck, Truck } from 'lucide-react';
import {
  ORDER_PHONE_PRIMARY,
  ORDER_PHONE_SECONDARY,
  WHATSAPP_ORDER_NUMBER,
  formatNaira,
} from '../lib/constants.ts';
import { lookupOrderTracking } from '../lib/marketplaceService.ts';
import type { AppRoute, OrderTrackingSnapshot, PlatformSettings } from '../types/marketplace.ts';
import { StatusLabel } from '../components/UiPrimitives.tsx';

const ORDER_STEPS = [
  { key: 'pending', label: 'Order received', desc: 'Awaiting payment verification' },
  { key: 'confirmed', label: 'Payment confirmed', desc: 'Sent to vendor(s) for packing' },
  { key: 'processing', label: 'Preparing & dispatch', desc: 'Being packed or en route' },
  { key: 'completed', label: 'Delivered', desc: 'Handed over and completed' },
] as const;

function getStepIndex(status: OrderTrackingSnapshot['orderStatus'], paymentStatus: OrderTrackingSnapshot['paymentStatus']): number {
  if (status === 'completed') return 3;
  if (status === 'processing') return 2;
  if (status === 'confirmed' || paymentStatus === 'paid') return 1;
  return 0;
}

export function TrackOrderPage({
  settings,
  initialOrderNumber,
  onNavigate,
}: {
  settings: PlatformSettings;
  initialOrderNumber?: string;
  onNavigate: (route: AppRoute) => void;
}) {
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber || '');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<OrderTrackingSnapshot | null>(null);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSearched(false);
    const digits = phone.replace(/\D/g, '');
    if (orderNumber.trim().length < 4) {
      setError('Enter your full order number (for example, FM-2026-123456).');
      return;
    }
    if (digits.length < 4) {
      setError('Enter the last 4 digits (or full number) of the phone used at checkout.');
      return;
    }
    setLoading(true);
    try {
      const found = await lookupOrderTracking(orderNumber, phone);
      setResult(found);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  };

  const stepIndex = result ? getStepIndex(result.orderStatus, result.paymentStatus) : 0;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#166534] mb-2">
          Live Order Lookup
        </p>
        <h1 className="font-display text-3xl font-bold text-[#142018] tracking-tight">
          Track your {settings.brandName} order
        </h1>
        <p className="text-sm text-[#526056] mt-2 leading-relaxed">
          Enter your order number and the last 4 digits of your checkout phone number. For privacy, street addresses and personal emails are never displayed here.
        </p>
      </div>

      <form
        onSubmit={handleTrack}
        className="bg-white border border-[#E4E7E2] rounded-2xl p-6 space-y-4 shadow-sm"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#526056] mb-1">Order number</label>
            <input
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
              placeholder="FM-2026-123456"
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#526056] mb-1">Checkout phone (or last 4 digits)</label>
            <input
              required
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 0514 or 08070630514"
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
            />
          </div>
        </div>
        {error && <p className="text-xs text-[#B91C1C]">{error}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] disabled:opacity-60"
          >
            <Search className="w-4 h-4" />
            {loading ? 'Checking order...' : 'Track order'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'customer-dashboard', tab: 'orders' })}
            className="text-xs font-medium text-[#166534] hover:underline"
          >
            Signed in? View full order history &amp; PIN
          </button>
        </div>
      </form>

      {searched && !result && (
        <div className="mt-6 bg-[#FFFBEB] border border-[#FDE68A] rounded-2xl p-6 text-sm text-[#92400E] space-y-2">
          <p className="font-semibold">No matching order found</p>
          <p className="text-xs leading-relaxed">
            Double-check your order number and the last 4 digits of the phone number used at checkout. Older demo orders may only appear inside your signed-in account. Need help? Call{' '}
            <a href={`tel:${ORDER_PHONE_PRIMARY}`} className="font-mono font-semibold underline tabular-nums">{ORDER_PHONE_PRIMARY}</a>{' '}
            or{' '}
            <a href={`tel:${ORDER_PHONE_SECONDARY}`} className="font-mono font-semibold underline tabular-nums">{ORDER_PHONE_SECONDARY}</a>.
          </p>
        </div>
      )}

      {result && (
        <section className="mt-6 bg-white border border-[#E4E7E2] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#ECEFE9]">
            <div>
              <p className="font-mono text-lg font-bold text-[#142018]">{result.orderNumber}</p>
              <p className="text-xs text-[#526056] mt-0.5">
                {result.firstName ? `Recipient: ${result.firstName} · ` : ''}
                {result.city}, {result.state} · {result.itemCount} item{result.itemCount === 1 ? '' : 's'} ({result.vendorCount} vendor{result.vendorCount === 1 ? '' : 's'})
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <StatusLabel status={result.paymentStatus} />
              <StatusLabel status={result.orderStatus} />
            </div>
          </div>

          {result.orderStatus === 'cancelled' ? (
            <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
              This order has been cancelled. Contact support on WhatsApp if you have any questions about a transfer or refund.
            </div>
          ) : (
            <ol className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              {ORDER_STEPS.map((step, idx) => {
                const done = idx <= stepIndex;
                const Icon = idx === 0 ? Clock : idx === 1 ? ShieldCheck : idx === 2 ? Truck : CheckCircle2;
                return (
                  <li
                    key={step.key}
                    className={`p-3.5 rounded-xl border ${
                      done ? 'border-[#BBF7D0] bg-[#ECFDF3]/70' : 'border-[#E4E7E2] bg-[#F8F9F7]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 mb-2 ${done ? 'text-[#166534]' : 'text-[#8A968D]'}`} />
                    <p className={`text-xs font-semibold ${done ? 'text-[#14532D]' : 'text-[#526056]'}`}>
                      {step.label}
                    </p>
                    <p className="text-[11px] text-[#6B776F] mt-0.5 leading-snug">{step.desc}</p>
                  </li>
                );
              })}
            </ol>
          )}

          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-[#F8F9F7] border border-[#E4E7E2] rounded-xl p-4">
            <div>
              <dt className="text-[#6B776F]">Order total</dt>
              <dd className="font-mono text-sm font-semibold text-[#142018] mt-0.5 tabular-nums">
                {formatNaira(result.total)}
              </dd>
            </div>
            <div>
              <dt className="text-[#6B776F]">Scheduled delivery</dt>
              <dd className="font-medium text-[#142018] mt-0.5">
                {result.deliveryDate ? (
                  <>
                    {result.deliveryDate}
                    {result.deliverySlot ? <span className="block text-[11px] text-[#526056]">{result.deliverySlot}</span> : null}
                  </>
                ) : (
                  'Standard Lagos dispatch'
                )}
              </dd>
            </div>
            <div>
              <dt className="text-[#6B776F]">Transfer receipt</dt>
              <dd className="font-medium text-[#142018] mt-0.5 capitalize">
                {result.paymentProofStatus === 'submitted'
                  ? 'Uploaded (under review)'
                  : result.paymentProofStatus === 'approved'
                    ? 'Verified'
                    : result.paymentProofStatus === 'rejected'
                      ? 'Needs re-upload'
                      : result.paymentStatus === 'paid'
                        ? 'Confirmed'
                        : 'Not uploaded yet'}
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href={`https://wa.me/${WHATSAPP_ORDER_NUMBER}?text=${encodeURIComponent(
                `Hello ${settings.brandName}, I'd like an update on my order ${result.orderNumber}.`,
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D]"
            >
              <MessageCircle className="w-4 h-4" />
              Ask order desk on WhatsApp
            </a>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'customer-dashboard', tab: 'orders' })}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-[#142018] bg-[#F2F4F0] rounded-lg hover:bg-[#E4E7E2]"
            >
              <Package className="w-4 h-4" />
              Open full receipt &amp; PIN
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
