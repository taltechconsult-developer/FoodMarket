import React, { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Minus, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { LAGOS_CITIES, NIGERIAN_STATES, formatNaira } from '../lib/constants.ts';
import { createMultiVendorOrder } from '../lib/marketplaceService.ts';
import type {
  AppRoute,
  CartItem,
  PaymentMethod,
  PlatformSettings,
  SavedAddress,
  SellerProfile,
  UserProfile,
} from '../types/marketplace.ts';
import { SafeImage } from '../components/UiPrimitives.tsx';

function groupCartByVendor(
  cart: CartItem[],
  sellers: SellerProfile[],
  settings: PlatformSettings,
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
    const lineTotal = item.product.price * item.quantity;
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
        deliveryFee: seller?.deliveryFee ?? settings.defaultDeliveryFee,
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
  const commissionTotal = adjusted.reduce((s, g) => s + g.commissionAmount, 0);
  return {
    groups: adjusted,
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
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
                {group.items.map(({ product, quantity }) => (
                  <div key={product.id} className="p-5 flex gap-4 items-center">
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
                        {product.unit} · {formatNaira(product.price)} each
                      </p>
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
                    <div className="font-mono text-sm font-semibold text-[#142018] tabular-nums shrink-0">
                      {formatNaira(product.price * quantity)}
                    </div>
                  </div>
                ))}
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

          {!summary.qualifiesFree && settings.freeDeliveryThreshold > 0 && (
            <p className="text-xs text-[#166534] mt-4">
              Add {formatNaira(settings.freeDeliveryThreshold - summary.subtotal)} more for free Lagos delivery.
            </p>
          )}

          <button
            type="button"
            onClick={() => onNavigate({ page: 'checkout' })}
            className="w-full mt-6 py-3 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] transition-colors"
          >
            Proceed to checkout
          </button>
        </aside>
      </div>
    </div>
  );
}

export function CheckoutPage({
  cart,
  sellers,
  settings,
  userProfile,
  savedAddresses,
  onOrderCreated,
  onNavigate,
}: {
  cart: CartItem[];
  sellers: SellerProfile[];
  settings: PlatformSettings;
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
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('paystack');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState<{
    orderNumber: string;
    reference: string;
    mode: string;
    authorizationUrl?: string;
    message?: string;
    total: number;
    vendorCount: number;
  } | null>(null);

  const summary = useMemo(
    () => groupCartByVendor(cart, sellers, settings),
    [cart, sellers, settings],
  );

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
          <p className="text-sm text-[#526056] leading-relaxed mb-6">
            Your multi-vendor order has been split into {confirmation.vendorCount}{' '}
            {confirmation.vendorCount === 1 ? 'vendor sub-order' : 'vendor sub-orders'} totaling{' '}
            <strong className="font-mono text-[#142018]">{formatNaira(confirmation.total)}</strong>.
            Payment reference: <span className="font-mono text-[#142018]">{confirmation.reference}</span>.
          </p>

          {confirmation.authorizationUrl ? (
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
            <div className="bg-[#FFF4ED] border border-[#FED7AA] rounded-xl p-5 mb-6">
              <p className="text-sm font-semibold text-[#9A3412] mb-1">
                Awaiting payment confirmation
              </p>
              <p className="text-xs text-[#9A3412] leading-relaxed">
                {confirmation.message ||
                  'Add PAYSTACK_SECRET_KEY in your server environment secrets to launch live or test Paystack checkout. This order remains safely saved as unpaid until verified.'}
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
          Sign in with Google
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
          items: cart.map(({ product, quantity }) => ({
            productId: product.id,
            sellerId: product.sellerId,
            sellerName: product.sellerName,
            name: product.name,
            unit: product.unit,
            imageUrl: product.imageUrl,
            price: product.price,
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

      const created = await createMultiVendorOrder({
        customerId: userProfile.uid,
        customerName,
        customerEmail: email,
        customerPhone: phone,
        deliveryAddress: address,
        city,
        state,
        deliveryInstructions: instructions,
        paymentMethod,
        paymentReference: initData.reference,
        commissionRate: split.commissionRate,
        subtotal: split.subtotal,
        deliveryFee: split.deliveryFee,
        total: split.total,
        commissionTotal: split.commissionTotal,
        vendorSubOrders: split.vendorSubOrders,
        isDemo: cart.some((c) => c.product.isDemo),
      });

      onOrderCreated();
      setConfirmation({
        orderNumber: created.orderNumber,
        reference: initData.reference,
        mode: initData.mode || 'configuration_required',
        authorizationUrl: initData.authorizationUrl,
        message: initData.message,
        total: split.total,
        vendorCount: split.vendorSubOrders.length,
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

      <h1 className="font-display text-3xl font-bold text-[#142018] mb-8">Checkout</h1>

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
                  { id: 'paystack', title: 'Paystack Checkout', desc: 'Debit card, bank transfer, USSD, or QR' },
                  { id: 'card', title: 'Debit Card (Paystack)', desc: 'Verve, Mastercard, and Visa issued in Nigeria' },
                  { id: 'bank_transfer', title: 'Bank Transfer (Paystack)', desc: 'Instant virtual transfer confirmation' },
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
            <p className="text-xs text-[#526056] flex items-center gap-1.5 pt-1">
              <ShieldCheck className="w-4 h-4 text-[#166534] shrink-0" />
              Orders are confirmed only after backend Paystack verification. Secret keys never touch the browser.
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
                <div className="flex justify-between text-sm font-semibold text-[#142018] mb-1">
                  <span>{g.sellerName}</span>
                  <span className="font-mono tabular-nums">{formatNaira(g.subtotal + g.deliveryFee)}</span>
                </div>
                <p className="text-xs text-[#526056]">
                  {g.items.length} item{g.items.length > 1 ? 's' : ''} · Subtotal {formatNaira(g.subtotal)} · Delivery{' '}
                  {g.deliveryFee === 0 ? 'Free' : formatNaira(g.deliveryFee)}
                </p>
                <p className="text-[11px] text-[#6B776F] mt-0.5 tabular-nums">
                  Includes {settings.commissionRate}% platform fee ({formatNaira(g.commissionAmount)}) · Seller receives {formatNaira(g.netSellerAmount)}
                </p>
              </div>
            ))}
          </div>

          <dl className="pt-4 border-t border-[#E4E7E2] space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-[#526056]">Subtotal</dt>
              <dd className="font-mono tabular-nums">{formatNaira(summary.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#526056]">Delivery</dt>
              <dd className="font-mono tabular-nums">
                {summary.deliveryFee === 0 ? 'Free' : formatNaira(summary.deliveryFee)}
              </dd>
            </div>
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
            {submitting ? 'Creating split order...' : `Place order · ${formatNaira(summary.total)}`}
          </button>
        </aside>
      </form>
    </div>
  );
}
