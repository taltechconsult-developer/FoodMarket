import React, { useMemo, useState } from 'react';
import { ArrowLeft, Building2, Check, CheckCircle2, Copy, MessageCircle, Minus, Phone, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import {
  LAGOS_CITIES,
  NIGERIAN_BANKS,
  NIGERIAN_STATES,
  ORDER_PHONE_PRIMARY,
  ORDER_PHONE_SECONDARY,
  WHATSAPP_ORDER_NUMBER,
  formatNaira,
  getDeliveryZone,
  getEffectiveUnitPrice,
} from '../lib/constants.ts';
import { createMultiVendorOrder } from '../lib/marketplaceService.ts';
import type {
  AppRoute,
  CartItem,
  PaymentMethod,
  PlatformSettings,
  PromoCode,
  SavedAddress,
  SellerProfile,
  UserProfile,
} from '../types/marketplace.ts';
import { SafeImage } from '../components/UiPrimitives.tsx';

function groupCartByVendor(
  cart: CartItem[],
  sellers: SellerProfile[],
  settings: PlatformSettings,
  zoneDeliveryFee?: number,
  appliedPromo?: PromoCode | null,
) {
  const map = new Map<
    string,
    {
      sellerId: string;
      sellerName: string;
      deliveryFee: number;
      subtotal: number;
      commissionAmount: number;
      netSellerAmount: number;
      items: CartItem[];
    }
  >();

  const rate = settings.commissionRate / 100;

  for (const item of cart) {
    const unitPrice = getEffectiveUnitPrice(item.product, item.quantity);
    const lineTotal = unitPrice * item.quantity;
    const comm = Math.round(lineTotal * rate);
    const net = lineTotal - comm;
    const seller = sellers.find((s) => s.id === item.product.sellerId);
    const existing = map.get(item.product.sellerId);
    if (existing) {
      existing.subtotal += lineTotal;
      existing.commissionAmount += comm;
      existing.netSellerAmount += net;
      existing.items.push(item);
    } else {
      map.set(item.product.sellerId, {
        sellerId: item.product.sellerId,
        sellerName: item.product.sellerName,
        deliveryFee: zoneDeliveryFee ?? seller?.deliveryFee ?? settings.defaultDeliveryFee,
        subtotal: lineTotal,
        commissionAmount: comm,
        netSellerAmount: net,
        items: [item],
      });
    }
  }

  const groups = Array.from(map.values());
  const subtotal = groups.reduce((s, g) => s + g.subtotal, 0);
  const qualifiesFree =
    settings.freeDeliveryThreshold > 0 && subtotal >= settings.freeDeliveryThreshold;

  const adjusted = groups.map((g) => ({
    ...g,
    deliveryFee: qualifiesFree ? 0 : g.deliveryFee,
  }));

  const deliveryFee = adjusted.reduce((s, g) => s + g.deliveryFee, 0);
  let discountAmount = 0;
  if (appliedPromo && appliedPromo.active && subtotal >= appliedPromo.minOrderAmount) {
    discountAmount =
      appliedPromo.discountType === 'percent'
        ? Math.min(subtotal, Math.round((subtotal * appliedPromo.value) / 100))
        : Math.min(subtotal, Math.round(appliedPromo.value));
  }
  const commissionTotal = adjusted.reduce((s, g) => s + g.commissionAmount, 0);
  return {
    groups: adjusted,
    subtotal,
    deliveryFee,
    discountAmount,
    total: Math.max(0, subtotal + deliveryFee - discountAmount),
    commissionTotal,
    qualifiesFree,
  };
}

export function CartPage({
  cart,
  sellers,
  settings,
  onUpdateQty,
  onRemove,
  onNavigate,
}: {
  cart: CartItem[];
  sellers: SellerProfile[];
  settings: PlatformSettings;
  onUpdateQty: (productId: string, qty: number) => void;
  onRemove: (productId: string) => void;
  onNavigate: (route: AppRoute) => void;
}) {
  const summary = useMemo(
    () => groupCartByVendor(cart, sellers, settings),
    [cart, sellers, settings],
  );

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-[#142018] mb-3">Your cart is empty</h1>
        <p className="text-sm text-[#526056] mb-8">
          Explore rice, beans, Ijebu garri, palm oil, and fresh tubers from approved Nigerian vendors.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'shop' })}
          className="px-6 py-3 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532D]"
        >
          Start shopping
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-end justify-between gap-4 pb-6 border-b border-[#E4E7E2]">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#142018]">Shopping cart</h1>
          <p className="text-sm text-[#526056] mt-1 tabular-nums">
            {summary.groups.length} {summary.groups.length === 1 ? 'vendor' : 'vendors'} in this checkout
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'shop' })}
          className="text-sm font-medium text-[#166534] hover:underline whitespace-nowrap"
        >
          Continue shopping
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-8 space-y-6">
          {summary.groups.map((group) => (
            <section
              key={group.sellerId}
              className="bg-white border border-[#E4E7E2] rounded-xl overflow-hidden"
            >
              <div className="px-5 py-3.5 bg-[#F8F9F7] border-b border-[#E4E7E2] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'vendor', sellerId: group.sellerId })}
                  className="text-sm font-semibold text-[#142018] hover:text-[#166534]"
                >
                  {group.sellerName}
                </button>
                <span className="text-xs text-[#526056] tabular-nums">
                  Delivery: {group.deliveryFee === 0 ? 'Free' : formatNaira(group.deliveryFee)}
                </span>
              </div>

              <div className="divide-y divide-[#ECEFE9]">
                {group.items.map(({ product, quantity }) => {
                  const unitPrice = getEffectiveUnitPrice(product, quantity);
                  const isBulkApplied = unitPrice < product.price;
                  return (
                  <div key={product.id} className="p-5 flex gap-4 items-start">
                    <div className="w-20 h-16 rounded-lg overflow-hidden bg-[#F1F3EF] shrink-0">
                      <SafeImage
                        src={product.imageUrl}
                        alt={product.name}
                        fallbackTitle={product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => onNavigate({ page: 'product', productId: product.id })}
                        className="text-sm font-semibold text-[#142018] hover:text-[#166534] text-left line-clamp-1"
                      >
                        {product.name}
                      </button>
                      <p className="text-xs text-[#526056] mt-0.5 tabular-nums">
                        {product.unit} · {formatNaira(unitPrice)} each
                        {isBulkApplied && (
                          <span className="text-[#166534] font-medium"> (wholesale rate applied)</span>
                        )}
                      </p>
                      {product.description && (
                        <p className="text-xs text-[#6B776F] leading-relaxed mt-1.5 max-w-xl">
                          {product.description}
                        </p>
                      )}
                      <div className="mt-3 flex items-center gap-3">
                        <div className="inline-flex items-center border border-[#D4DAD0] rounded-lg">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() => onUpdateQty(product.id, quantity - 1)}
                            className="p-1.5 hover:bg-[#F2F4F0] rounded-l-lg"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-3 text-xs font-semibold tabular-nums">{quantity}</span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() => onUpdateQty(product.id, Math.min(product.stock, quantity + 1))}
                            className="p-1.5 hover:bg-[#F2F4F0] rounded-r-lg"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemove(product.id)}
                          aria-label={`Remove ${product.name}`}
                          className="p-1.5 text-[#7B877E] hover:text-[#B91C1C]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-sm font-semibold text-[#142018] tabular-nums">
                        {formatNaira(unitPrice * quantity)}
                      </div>
                      {isBulkApplied && (
                        <div className="font-mono text-xs text-[#7B877E] line-through tabular-nums">
                          {formatNaira(product.price * quantity)}
                        </div>
                      )}
                    </div>
                  </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        <aside className="lg:col-span-4 bg-white border border-[#E4E7E2] rounded-xl p-6 lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-semibold text-[#142018] mb-5">Order summary</h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-[#526056]">Items subtotal</dt>
              <dd className="font-mono font-medium tabular-nums">{formatNaira(summary.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#526056]">Delivery ({summary.groups.length} vendor{summary.groups.length > 1 ? 's' : ''})</dt>
              <dd className="font-mono font-medium tabular-nums">
                {summary.deliveryFee === 0 ? 'Free' : formatNaira(summary.deliveryFee)}
              </dd>
            </div>
            <div className="pt-3 border-t border-[#ECEFE9] flex justify-between text-base font-semibold text-[#142018]">
              <dt>Total</dt>
              <dd className="font-mono tabular-nums">{formatNaira(summary.total)}</dd>
            </div>
          </dl>

          {settings.freeDeliveryThreshold > 0 && (
            <div className="mt-5 pt-4 border-t border-[#ECEFE9]">
              <p className="text-xs text-[#142018] mb-2 tabular-nums">
                {summary.qualifiesFree ? (
                  <span className="font-medium text-[#166534]">Free Lagos delivery unlocked!</span>
                ) : (
                  <>
                    Add <strong className="font-mono">{formatNaira(settings.freeDeliveryThreshold - summary.subtotal)}</strong> more for free Lagos delivery.
                  </>
                )}
              </p>
              <div className="h-1.5 w-full bg-[#E4E7E2] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#166534] transition-transform duration-300 origin-left"
                  style={{
                    transform: `scaleX(${Math.min(1, summary.subtotal / settings.freeDeliveryThreshold)})`,
                  }}
                />
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => onNavigate({ page: 'checkout' })}
            className="w-full mt-6 py-3 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] transition-colors"
          >
            Proceed to checkout
          </button>

          <div className="mt-5 pt-4 border-t border-[#ECEFE9] text-xs text-[#526056]">
            <p className="mb-1.5 inline-flex items-center gap-1.5 font-medium text-[#142018]">
              <Phone className="w-3.5 h-3.5 text-[#166534]" />
              Prefer to order by phone?
            </p>
            <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono tabular-nums">
              <a href={`tel:${ORDER_PHONE_PRIMARY}`} className="text-[#166534] hover:underline">
                {ORDER_PHONE_PRIMARY}
              </a>
              <a href={`tel:${ORDER_PHONE_SECONDARY}`} className="text-[#166534] hover:underline">
                {ORDER_PHONE_SECONDARY}
              </a>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export function CheckoutPage({
  cart,
  sellers,
  settings,
  promoCodes,
  userProfile,
  savedAddresses,
  onOrderCreated,
  onNavigate,
}: {
  cart: CartItem[];
  sellers: SellerProfile[];
  settings: PlatformSettings;
  promoCodes: PromoCode[];
  userProfile: UserProfile | null;
  savedAddresses: SavedAddress[];
  onOrderCreated: () => void;
  onNavigate: (route: AppRoute) => void;
}) {
  const defaultAddr = savedAddresses.find((a) => a.isDefault) || savedAddresses[0];
  const [customerName, setCustomerName] = useState(defaultAddr?.recipientName || userProfile?.fullName || '');
  const [email, setEmail] = useState(userProfile?.email || '');
  const [phone, setPhone] = useState(defaultAddr?.phone || userProfile?.phone || '');
  const [address, setAddress] = useState(defaultAddr?.street || '');
  const [state, setState] = useState(defaultAddr?.state || 'Lagos');
  const [city, setCity] = useState(defaultAddr?.city || 'Ikeja');
  const [instructions, setInstructions] = useState(defaultAddr?.instructions || '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bank_transfer');
  const [senderName, setSenderName] = useState('');
  const [senderBank, setSenderBank] = useState('');
  const [transferRef, setTransferRef] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null);
  const [promoMessage, setPromoMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [copiedField, setCopiedField] = useState<'order' | 'ref' | null>(null);
  const [confirmation, setConfirmation] = useState<{
    orderNumber: string;
    reference: string;
    mode: string;
    authorizationUrl?: string;
    message?: string;
    total: number;
    vendorCount: number;
    customerName?: string;
    city?: string;
    state?: string;
    senderName?: string;
    senderBank?: string;
    enteredTransferRef?: string;
  } | null>(null);

  const copyText = (text: string, field: 'order' | 'ref') => {
    void navigator.clipboard?.writeText(text).then(() => {
      setCopiedField(field);
      window.setTimeout(() => setCopiedField((prev) => (prev === field ? null : prev)), 1800);
    });
  };

  const zone = getDeliveryZone(state, city);
  const summary = useMemo(
    () => groupCartByVendor(cart, sellers, settings, zone.fee, appliedPromo),
    [cart, sellers, settings, zone.fee, appliedPromo],
  );

  const handleApplyPromo = () => {
    const clean = promoInput.trim().toUpperCase();
    if (!clean) {
      setAppliedPromo(null);
      setPromoMessage('');
      return;
    }
    const found = promoCodes.find((p) => p.code.toUpperCase() === clean && p.active);
    if (!found) {
      setAppliedPromo(null);
      setPromoMessage('Promo code not found or inactive.');
      return;
    }
    if (summary.subtotal < found.minOrderAmount) {
      setAppliedPromo(null);
      setPromoMessage(`Requires minimum subtotal of ${formatNaira(found.minOrderAmount)}.`);
      return;
    }
    setAppliedPromo(found);
    setPromoMessage(`Applied ${found.code} (${found.discountType === 'percent' ? `${found.value}% off` : `${formatNaira(found.value)} off`}).`);
  };

  if (confirmation) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="bg-white border border-[#E4E7E2] rounded-2xl p-8">
          <div className="w-12 h-12 rounded-full bg-[#ECFDF3] text-[#166534] flex items-center justify-center mb-5">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#142018] mb-2">
            Order {confirmation.orderNumber} created
          </h1>
          <p className="text-sm text-[#526056] leading-relaxed mb-5">
            Your multi-vendor order has been split into {confirmation.vendorCount}{' '}
            {confirmation.vendorCount === 1 ? 'vendor sub-order' : 'vendor sub-orders'} totaling{' '}
            <strong className="font-mono text-[#142018] tabular-nums">{formatNaira(confirmation.total)}</strong>.
          </p>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6 p-4 bg-[#F8F9F7] border border-[#E4E7E2] rounded-xl text-xs">
            <div className="flex items-center justify-between gap-2">
              <div>
                <dt className="text-[#6B776F]">Order number</dt>
                <dd className="font-mono font-semibold text-[#142018] mt-0.5">{confirmation.orderNumber}</dd>
              </div>
              <button
                type="button"
                onClick={() => copyText(confirmation.orderNumber, 'order')}
                className="p-1.5 text-[#526056] hover:text-[#166534] rounded-md"
                aria-label="Copy order number"
              >
                {copiedField === 'order' ? <Check className="w-4 h-4 text-[#166534]" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <dt className="text-[#6B776F]">Payment reference</dt>
                <dd className="font-mono font-semibold text-[#142018] mt-0.5 truncate">{confirmation.reference}</dd>
              </div>
              <button
                type="button"
                onClick={() => copyText(confirmation.reference, 'ref')}
                className="p-1.5 text-[#526056] hover:text-[#166534] rounded-md shrink-0"
                aria-label="Copy payment reference"
              >
                {copiedField === 'ref' ? <Check className="w-4 h-4 text-[#166534]" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </dl>

          {confirmation.mode === 'bank_transfer' ? (
            <div className="bg-[#ECFDF3] border border-[#BBF7D0] rounded-xl p-5 mb-6 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-white border border-[#BBF7D0] text-[#166534] flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#14532D]">
                    Complete payment by Direct Bank Transfer
                  </p>
                  <p className="text-xs text-[#14532D]/90 leading-relaxed mt-1">
                    No Paystack card required. Tap the WhatsApp button below to confirm our official bank account details before transferring, or to let our team verify a transfer you have already sent.
                  </p>
                </div>
              </div>

              <ol className="text-xs text-[#142018] space-y-1.5 pl-4 list-decimal">
                <li>Confirm our verified FoodMarket account details on WhatsApp or by calling our order lines.</li>
                <li>Transfer the exact amount of <strong className="font-mono tabular-nums">{formatNaira(confirmation.total)}</strong> using reference <strong className="font-mono">{confirmation.reference}</strong>.</li>
                <li>Send your transfer receipt or sender name so our team marks your order paid and dispatches your vendor sub-orders.</li>
              </ol>

              {(confirmation.senderName || confirmation.senderBank || confirmation.enteredTransferRef) && (
                <div className="bg-white/90 border border-[#BBF7D0] rounded-lg p-3 text-xs text-[#142018] space-y-1">
                  <p className="font-semibold text-[#14532D]">Transfer details attached to order</p>
                  {confirmation.senderName && <p>Sender name: <strong>{confirmation.senderName}</strong></p>}
                  {confirmation.senderBank && <p>Bank: <strong>{confirmation.senderBank}</strong></p>}
                  {confirmation.enteredTransferRef && <p>Transfer ref: <strong className="font-mono">{confirmation.enteredTransferRef}</strong></p>}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={`https://wa.me/${WHATSAPP_ORDER_NUMBER}?text=${encodeURIComponent(
                    [
                      `Hello FoodMarket, I've placed a Direct Bank Transfer order and would like to confirm payment.`,
                      ``,
                      `Order number: ${confirmation.orderNumber}`,
                      `Payment reference: ${confirmation.reference}`,
                      `Amount: ${formatNaira(confirmation.total)}`,
                      confirmation.customerName ? `Customer: ${confirmation.customerName}` : '',
                      confirmation.city && confirmation.state ? `Delivery area: ${confirmation.city}, ${confirmation.state}` : '',
                      confirmation.senderName ? `Sender name: ${confirmation.senderName}` : '',
                      confirmation.senderBank ? `Sender bank: ${confirmation.senderBank}` : '',
                      confirmation.enteredTransferRef ? `Transfer reference: ${confirmation.enteredTransferRef}` : '',
                      ``,
                      `Please confirm your official bank account details / verify my transfer.`,
                    ]
                      .filter((line) => line !== undefined)
                      .join('\n')
                      .replace(/\n{3,}/g, '\n\n'),
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] transition-colors"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  I’ve sent payment — Confirm on WhatsApp
                </a>
                <div className="text-xs text-[#14532D]">
                  Or call{' '}
                  <a href={`tel:${ORDER_PHONE_PRIMARY}`} className="font-mono font-semibold hover:underline tabular-nums">
                    {ORDER_PHONE_PRIMARY}
                  </a>{' '}
                  /{' '}
                  <a href={`tel:${ORDER_PHONE_SECONDARY}`} className="font-mono font-semibold hover:underline tabular-nums">
                    {ORDER_PHONE_SECONDARY}
                  </a>
                </div>
              </div>

              <p className="text-[11px] text-[#526056]">
                This order stays saved as awaiting verification until our team confirms receipt of your transfer.
              </p>
            </div>
          ) : confirmation.authorizationUrl ? (
            <div className="bg-[#ECFDF3] border border-[#BBF7D0] rounded-xl p-5 mb-6">
              <p className="text-sm text-[#14532D] font-medium mb-3">
                Continue on Paystack to complete your payment securely. Your order will only be marked paid after server verification.
              </p>
              <a
                href={confirmation.authorizationUrl}
                className="inline-block px-5 py-2.5 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D]"
              >
                Pay {formatNaira(confirmation.total)} with Paystack
              </a>
            </div>
          ) : (
            <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-5 mb-6">
              <p className="text-sm font-semibold text-[#92400E] mb-1">
                Awaiting payment confirmation
              </p>
              <p className="text-xs text-[#92400E] leading-relaxed">
                {confirmation.message ||
                  'Online Paystack checkout is not yet enabled on this server. You can complete this order via Direct Bank Transfer on WhatsApp or call our order desk.'}
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'customer-dashboard', tab: 'orders' })}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532D]"
            >
              View my orders
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'shop' })}
              className="px-5 py-2.5 text-sm font-medium text-[#142018] bg-[#F2F4F0] rounded-lg hover:bg-[#E4E7E2]"
            >
              Continue shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!userProfile) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#142018] mb-2">Sign in to complete checkout</h1>
        <p className="text-sm text-[#526056] mb-6">
          Your cart is saved. Sign in so we can split your order across vendors and attach delivery tracking to your account.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'auth' })}
          className="px-6 py-3 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532D]"
        >
          Sign in or create account
        </button>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#142018] mb-2">Nothing to check out</h1>
        <p className="text-sm text-[#526056] mb-6">Add foodstuff items to your cart first.</p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'shop' })}
          className="px-6 py-3 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532D]"
        >
          Browse shop
        </button>
      </div>
    );
  }

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const splitRes = await fetch('/api/orders/calculate-split', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commissionRate: settings.commissionRate,
          defaultDeliveryFee: settings.defaultDeliveryFee,
          freeDeliveryThreshold: settings.freeDeliveryThreshold,
          zoneDeliveryFee: zone.fee,
          ...(appliedPromo
            ? {
                promo: {
                  code: appliedPromo.code,
                  discountType: appliedPromo.discountType,
                  value: appliedPromo.value,
                  minOrderAmount: appliedPromo.minOrderAmount,
                },
              }
            : {}),
          items: cart.map(({ product, quantity }) => ({
            productId: product.id,
            sellerId: product.sellerId,
            sellerName: product.sellerName,
            name: product.name,
            unit: product.unit,
            imageUrl: product.imageUrl,
            price: product.price,
            ...(product.bulkMinQty ? { bulkMinQty: product.bulkMinQty } : {}),
            ...(product.bulkPrice ? { bulkPrice: product.bulkPrice } : {}),
            quantity,
            deliveryFee: sellers.find((s) => s.id === product.sellerId)?.deliveryFee,
          })),
        }),
      });
      if (!splitRes.ok) {
        throw new Error('Could not calculate multi-vendor order split.');
      }
      const split = (await splitRes.json()) as {
        commissionRate: number;
        subtotal: number;
        deliveryFee: number;
        total: number;
        commissionTotal: number;
        vendorSubOrders: {
          sellerId: string;
          sellerName: string;
          subtotal: number;
          deliveryFee: number;
          grossAmount: number;
          commissionRate: number;
          commissionAmount: number;
          netSellerAmount: number;
          items: {
            productId: string;
            name: string;
            unit: string;
            imageUrl: string;
            price: number;
            quantity: number;
            lineTotal: number;
            commissionAmount: number;
            netSellerAmount: number;
          }[];
        }[];
      };

      const cleanSenderName = senderName.trim().slice(0, 80);
      const cleanSenderBank = senderBank.trim().slice(0, 60);
      const cleanTransferRef = transferRef.trim().replace(/\s+/g, ' ').slice(0, 100);

      let paymentReference = '';
      let initMode = 'configuration_required';
      let authorizationUrl: string | undefined;
      let initMessage: string | undefined;

      if (paymentMethod === 'bank_transfer') {
        const fallbackRef = `FM-BT-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
        paymentReference = cleanTransferRef.length >= 3 ? cleanTransferRef : fallbackRef;
        initMode = 'bank_transfer';
      } else {
        const initRes = await fetch('/api/payments/paystack/initialize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email,
            amountNaira: split.total,
            orderNumber: 'PENDING',
            customerName,
            paymentMethod,
            callbackUrl: window.location.origin,
            metadata: { vendorCount: split.vendorSubOrders.length },
          }),
        });
        const initData = (await initRes.json()) as {
          mode?: string;
          reference?: string;
          authorizationUrl?: string;
          message?: string;
          error?: string;
        };
        if (!initRes.ok || !initData.reference) {
          throw new Error(initData.error || 'Could not initialize payment reference.');
        }
        paymentReference = initData.reference;
        initMode = initData.mode || 'configuration_required';
        authorizationUrl = initData.authorizationUrl;
        initMessage = initData.message;
      }

      const bankNoteParts: string[] = [];
      if (paymentMethod === 'bank_transfer') {
        if (cleanSenderName) bankNoteParts.push(`Sender: ${cleanSenderName}`);
        if (cleanSenderBank) bankNoteParts.push(`Bank: ${cleanSenderBank}`);
        if (cleanTransferRef) bankNoteParts.push(`Ref: ${cleanTransferRef}`);
      }
      const baseInstructions = instructions.trim();
      const combinedInstructions =
        bankNoteParts.length > 0
          ? `${baseInstructions ? `${baseInstructions} | ` : ''}Bank Transfer — ${bankNoteParts.join(', ')}`.slice(0, 400)
          : baseInstructions.slice(0, 400);

      const created = await createMultiVendorOrder({
        customerId: userProfile.uid,
        customerName,
        customerEmail: email,
        customerPhone: phone,
        deliveryAddress: address,
        city,
        state,
        deliveryInstructions: combinedInstructions,
        paymentMethod,
        paymentReference,
        commissionRate: split.commissionRate,
        subtotal: split.subtotal,
        deliveryFee: split.deliveryFee,
        deliveryZone: zone.label,
        promoCode: summary.discountAmount > 0 ? appliedPromo?.code : undefined,
        discountAmount: summary.discountAmount,
        total: split.total,
        commissionTotal: split.commissionTotal,
        vendorSubOrders: split.vendorSubOrders,
        isDemo: cart.some((c) => c.product.isDemo),
      });

      onOrderCreated();
      setConfirmation({
        orderNumber: created.orderNumber,
        reference: paymentReference,
        mode: initMode,
        authorizationUrl,
        message: initMessage,
        total: split.total,
        vendorCount: split.vendorSubOrders.length,
        customerName,
        city,
        state,
        senderName: cleanSenderName || undefined,
        senderBank: cleanSenderBank || undefined,
        enteredTransferRef: cleanTransferRef || undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order. Please review your details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <button
        type="button"
        onClick={() => onNavigate({ page: 'cart' })}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#526056] hover:text-[#166534] mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to cart
      </button>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#142018]">Checkout</h1>
          <p className="text-xs text-[#526056] mt-1">
            01. Delivery & Payment · 02. Server verification & vendor dispatch
          </p>
        </div>
        <p className="text-xs text-[#166534] font-medium tabular-nums">
          Zone: {zone.label} · Delivery {summary.qualifiesFree ? 'Free' : formatNaira(zone.fee)}
        </p>
      </div>

      <form onSubmit={handleCheckout} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-[#E4E7E2] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#142018]">Delivery details</h2>

            {savedAddresses.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-[#526056] mb-1">Use saved address</label>
                <select
                  onChange={(e) => {
                    const found = savedAddresses.find((a) => a.id === e.target.value);
                    if (found) {
                      setCustomerName(found.recipientName);
                      setPhone(found.phone);
                      setAddress(found.street);
                      setCity(found.city);
                      setState(found.state);
                      setInstructions(found.instructions || '');
                    }
                  }}
                  className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
                >
                  <option value="">Choose a saved address...</option>
                  {savedAddresses.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label} — {a.street}, {a.city}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#526056] mb-1">Full name</label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#526056] mb-1">Phone number</label>
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0803 000 0000"
                  className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">Email address</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">Street delivery address</label>
              <input
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House number, street, estate or landmark"
                className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#526056] mb-1">State</label>
                <select
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
                >
                  {NIGERIAN_STATES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#526056] mb-1">City / Area</label>
                {state === 'Lagos' ? (
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
                  >
                    {LAGOS_CITIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
                  />
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">Delivery instructions (optional)</label>
              <textarea
                rows={2}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Estate gate code, preferred delivery window, or landmark..."
                className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
              />
            </div>
          </section>

          <section className="bg-white border border-[#E4E7E2] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#142018]">Payment method</h2>
            <div className="space-y-2.5">
              {(
                [
                  {
                    id: 'bank_transfer',
                    title: 'Direct Bank Transfer (No card needed)',
                    desc: 'Pay from your bank app and confirm receipt on WhatsApp',
                  },
                  {
                    id: 'paystack',
                    title: 'Paystack Checkout',
                    desc: 'Debit card, bank transfer, USSD, or QR',
                  },
                  {
                    id: 'card',
                    title: 'Debit Card (Paystack)',
                    desc: 'Verve, Mastercard, and Visa issued in Nigeria',
                  },
                ] as const
              ).map((m) => (
                <label
                  key={m.id}
                  className={`flex items-start gap-3 p-4 border rounded-xl cursor-pointer transition-colors ${
                    paymentMethod === m.id
                      ? 'border-[#166534] bg-[#ECFDF3]/50'
                      : 'border-[#E4E7E2] hover:border-[#CFD6CB]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === m.id}
                    onChange={() => setPaymentMethod(m.id)}
                    className="mt-0.5 text-[#166534]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#142018]">{m.title}</p>
                    <p className="text-xs text-[#526056] mt-0.5">{m.desc}</p>
                  </div>
                </label>
              ))}
            </div>

            {paymentMethod === 'bank_transfer' && (
              <div className="bg-[#F8F9F7] border border-[#E4E7E2] rounded-xl p-4 space-y-4">
                <div className="flex items-start gap-2.5">
                  <Building2 className="w-4 h-4 text-[#166534] shrink-0 mt-0.5" />
                  <div className="text-xs text-[#526056] leading-relaxed">
                    <p className="font-semibold text-[#142018] mb-0.5">How Direct Bank Transfer works</p>
                    <p>
                      Place your order first to get an order number and payment reference. Our order desk confirms our official bank account details on WhatsApp or via{' '}
                      <a href={`tel:${ORDER_PHONE_PRIMARY}`} className="font-mono text-[#166534] hover:underline tabular-nums">
                        {ORDER_PHONE_PRIMARY}
                      </a>{' '}
                      /{' '}
                      <a href={`tel:${ORDER_PHONE_SECONDARY}`} className="font-mono text-[#166534] hover:underline tabular-nums">
                        {ORDER_PHONE_SECONDARY}
                      </a>{' '}
                      before you transfer.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-[#E4E7E2]">
                  <div className="sm:col-span-2">
                    <p className="text-[11px] font-medium text-[#526056]">
                      Already sent a transfer? Add your sender details below (optional)
                    </p>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#526056] mb-1">Sender account name</label>
                    <input
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="Name on sending bank account"
                      className="w-full px-3 py-2 text-xs bg-white border border-[#D4DAD0] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#526056] mb-1">Sender bank</label>
                    <select
                      value={senderBank}
                      onChange={(e) => setSenderBank(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-[#D4DAD0] rounded-lg"
                    >
                      <option value="">Select bank (optional)</option>
                      {NIGERIAN_BANKS.map((bank) => (
                        <option key={bank} value={bank}>{bank}</option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-[#526056] mb-1">Transfer reference / session ID</label>
                    <input
                      value={transferRef}
                      onChange={(e) => setTransferRef(e.target.value)}
                      placeholder="Optional — leave blank to auto-generate a reference"
                      className="w-full px-3 py-2 text-xs bg-white border border-[#D4DAD0] rounded-lg font-mono"
                    />
                  </div>
                </div>
              </div>
            )}

            <p className="text-xs text-[#526056] flex items-center gap-1.5 pt-1">
              <ShieldCheck className="w-4 h-4 text-[#166534] shrink-0" />
              Bank transfers are verified by our order desk before dispatch. Paystack payments are confirmed strictly on the server.
            </p>
          </section>
        </div>

        <aside className="lg:col-span-5 bg-white border border-[#E4E7E2] rounded-xl p-6 lg:sticky lg:top-24 space-y-5">
          <h2 className="font-display text-lg font-semibold text-[#142018]">
            Multi-vendor breakdown
          </h2>
          <div className="divide-y divide-[#ECEFE9]">
            {summary.groups.map((g) => (
              <div key={g.sellerId} className="py-3.5 first:pt-0">
                <div className="flex justify-between text-sm font-semibold text-[#142018] mb-1.5">
                  <span>{g.sellerName}</span>
                  <span className="font-mono tabular-nums">{formatNaira(g.subtotal + g.deliveryFee)}</span>
                </div>
                <ul className="space-y-2.5 mb-2">
                  {g.items.map(({ product, quantity }) => {
                    const unitPrice = getEffectiveUnitPrice(product, quantity);
                    return (
                      <li key={product.id} className="text-xs">
                        <div className="flex justify-between text-[#142018] gap-3 font-medium">
                          <span className="truncate">{quantity} × {product.name} ({product.unit})</span>
                          <span className="font-mono tabular-nums shrink-0">{formatNaira(unitPrice * quantity)}</span>
                        </div>
                        {product.description && (
                          <p className="text-[11px] text-[#526056] leading-relaxed mt-0.5">
                            {product.description}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <p className="text-[11px] text-[#6B776F] tabular-nums">
                  Delivery: {g.deliveryFee === 0 ? 'Free' : formatNaira(g.deliveryFee)} · Protected vendor sub-order
                </p>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-[#ECEFE9]">
            <label className="block text-xs font-medium text-[#526056] mb-1.5">Promo voucher</label>
            <div className="flex gap-2">
              <input
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="Enter code"
                className="flex-1 px-3 py-2 text-xs bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg uppercase font-mono"
              />
              <button
                type="button"
                onClick={handleApplyPromo}
                className="px-3.5 py-2 text-xs font-medium text-[#142018] border border-[#D4DAD0] rounded-lg hover:border-[#166534]"
              >
                Apply
              </button>
            </div>
            {promoCodes.filter((p) => p.active).length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {promoCodes
                  .filter((p) => p.active)
                  .slice(0, 3)
                  .map((promo) => (
                    <button
                      key={promo.code}
                      type="button"
                      onClick={() => {
                        setPromoInput(promo.code);
                        if (summary.subtotal >= promo.minOrderAmount) {
                          setAppliedPromo(promo);
                          setPromoMessage(
                            `Applied ${promo.code} (${promo.discountType === 'percent' ? `${promo.value}% off` : `${formatNaira(promo.value)} off`}).`,
                          );
                        } else {
                          setAppliedPromo(null);
                          setPromoMessage(`Requires minimum subtotal of ${formatNaira(promo.minOrderAmount)}.`);
                        }
                      }}
                      className="text-[11px] font-mono px-2 py-1 border border-[#D4DAD0] rounded-md text-[#166534] bg-[#ECFDF3]/50 hover:border-[#166534] transition-colors"
                    >
                      {promo.code}
                    </button>
                  ))}
              </div>
            )}
            {promoMessage && (
              <p className={`text-[11px] mt-1.5 ${appliedPromo ? 'text-[#166534]' : 'text-[#B45309]'}`}>
                {promoMessage}
              </p>
            )}
          </div>

          <dl className="pt-4 border-t border-[#E4E7E2] space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-[#526056]">Subtotal</dt>
              <dd className="font-mono tabular-nums">{formatNaira(summary.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#526056]">Delivery ({zone.label})</dt>
              <dd className="font-mono tabular-nums">
                {summary.deliveryFee === 0 ? 'Free' : formatNaira(summary.deliveryFee)}
              </dd>
            </div>
            {summary.discountAmount > 0 && (
              <div className="flex justify-between text-[#166534]">
                <dt>Promo discount ({appliedPromo?.code})</dt>
                <dd className="font-mono tabular-nums">−{formatNaira(summary.discountAmount)}</dd>
              </div>
            )}
            <div className="flex justify-between text-base font-bold text-[#142018] pt-2 border-t border-[#ECEFE9]">
              <dt>Total payable</dt>
              <dd className="font-mono tabular-nums">{formatNaira(summary.total)}</dd>
            </div>
          </dl>

          {error && <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] p-3 rounded-lg">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] transition-colors disabled:opacity-60 tabular-nums"
          >
            {submitting
              ? 'Creating split order...'
              : paymentMethod === 'bank_transfer'
                ? `Place order (Bank Transfer) · ${formatNaira(summary.total)}`
                : `Place order · ${formatNaira(summary.total)}`}
          </button>

          <div className="pt-4 border-t border-[#ECEFE9] text-xs text-[#526056]">
            <p className="mb-1 inline-flex items-center gap-1.5 font-medium text-[#142018]">
              <Phone className="w-3.5 h-3.5 text-[#166534]" />
              Need help placing this order online?
            </p>
            <p className="leading-relaxed">
              Call{' '}
              <a href={`tel:${ORDER_PHONE_PRIMARY}`} className="font-mono font-medium text-[#166534] hover:underline tabular-nums">
                {ORDER_PHONE_PRIMARY}
              </a>{' '}
              or{' '}
              <a href={`tel:${ORDER_PHONE_SECONDARY}`} className="font-mono font-medium text-[#166534] hover:underline tabular-nums">
                {ORDER_PHONE_SECONDARY}
              </a>.
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
