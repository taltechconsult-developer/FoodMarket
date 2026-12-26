import React, { useEffect, useState } from 'react';
import { Calendar, LogOut, MessageSquare, Printer, Trash2, Upload, X } from 'lucide-react';
import { LAGOS_CITIES, NIGERIAN_STATES, formatDate, formatNaira } from '../lib/constants.ts';
import { compressReceiptImage } from '../lib/imageCompress.ts';
import {
  addUserAddress,
  cancelCustomerOrder,
  createRefundRequest,
  deleteUserAddress,
  listCustomerOrders,
  listCustomerSubOrders,
  listOrderMessages,
  listUserNotifications,
  markNotificationRead,
  sendOrderMessage,
  updateUserProfile,
  uploadPaymentProof,
} from '../lib/marketplaceService.ts';
import type {
  AppNotification,
  AppRoute,
  Order,
  OrderMessage,
  PlatformSettings,
  Product,
  SavedAddress,
  SellerProfile,
  SubOrder,
  UserProfile,
} from '../types/marketplace.ts';
import { OrderReceiptModal } from '../components/OrderReceiptModal.tsx';
import { KpiMetric, ProductCard, StatusLabel } from '../components/UiPrimitives.tsx';

export function CustomerDashboard({
  userProfile,
  settings,
  existingSeller,
  savedAddresses,
  products,
  wishlistIds,
  initialTab,
  onAddressesChanged,
  onProfileUpdated,
  onAddToCart,
  onToggleSave,
  onBuyAgain,
  onSignOut,
  onNavigate,
}: {
  userProfile: UserProfile;
  settings: PlatformSettings;
  existingSeller: SellerProfile | null;
  savedAddresses: SavedAddress[];
  products: Product[];
  wishlistIds: string[];
  initialTab?: 'overview' | 'orders' | 'saved' | 'addresses' | 'notifications' | 'profile';
  onAddressesChanged: () => Promise<void>;
  onProfileUpdated: (name: string, phone: string) => void;
  onAddToCart: (product: Product) => void;
  onToggleSave: (productId: string) => void;
  onBuyAgain: (items: { productId: string; quantity: number }[]) => void;
  onSignOut: () => Promise<void>;
  onNavigate: (route: AppRoute) => void;
}) {
  const [tab, setTab] = useState<'overview' | 'orders' | 'saved' | 'addresses' | 'notifications' | 'profile'>(
    initialTab || 'overview',
  );
  const [orders, setOrders] = useState<Order[]>([]);
  const [subOrders, setSubOrders] = useState<SubOrder[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [uploadingOrderId, setUploadingOrderId] = useState<string | null>(null);

  // Address form
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState(userProfile.fullName);
  const [addrPhone, setAddrPhone] = useState(userProfile.phone);
  const [addrStreet, setAddrStreet] = useState('');
  const [addrState, setAddrState] = useState('Lagos');
  const [addrCity, setAddrCity] = useState('Ikeja');

  // Profile form
  const [fullName, setFullName] = useState(userProfile.fullName);
  const [phone, setPhone] = useState(userProfile.phone);

  // Refund modal
  const [refundTarget, setRefundTarget] = useState<SubOrder | null>(null);
  const [refundReason, setRefundReason] = useState('');

  // Order message drawer
  const [chatTarget, setChatTarget] = useState<SubOrder | null>(null);
  const [messages, setMessages] = useState<OrderMessage[]>([]);
  const [msgBody, setMsgBody] = useState('');

  const loadOrders = async () => {
    setLoading(true);
    try {
      const [o, s, n] = await Promise.all([
        listCustomerOrders(userProfile.uid),
        listCustomerSubOrders(userProfile.uid),
        listUserNotifications(userProfile.uid),
      ]);
      setOrders(o);
      setSubOrders(s);
      setNotifications(n);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders();
  }, [userProfile.uid]);

  useEffect(() => {
    if (!chatTarget) return;
    let active = true;
    void listOrderMessages(chatTarget.id, { customerId: userProfile.uid })
      .then((msgs) => {
        if (active) setMessages(msgs);
      })
      .catch(() => {
        if (active) setMessages([]);
      });
    return () => {
      active = false;
    };
  }, [chatTarget, userProfile.uid]);

  const totalSpent = orders
    .filter((o) => o.paymentStatus === 'paid')
    .reduce((sum, o) => sum + o.total, 0);

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    await addUserAddress(userProfile.uid, {
      label: addrLabel,
      recipientName: addrName,
      phone: addrPhone,
      street: addrStreet,
      city: addrCity,
      state: addrState,
      isDefault: savedAddresses.length === 0,
    });
    setAddrStreet('');
    setFeedback('Saved new delivery address.');
    await onAddressesChanged();
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateUserProfile(userProfile.uid, fullName, phone);
    onProfileUpdated(fullName, phone);
    setFeedback('Profile updated.');
  };

  const handleRefundSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTarget || refundReason.trim().length < 5) return;
    await createRefundRequest({
      orderId: refundTarget.orderId,
      subOrderId: refundTarget.id,
      orderNumber: refundTarget.orderNumber,
      customerId: userProfile.uid,
      sellerId: refundTarget.sellerId,
      amount: refundTarget.grossAmount,
      reason: refundReason,
    });
    setRefundTarget(null);
    setRefundReason('');
    setFeedback('Refund / complaint submitted for admin review.');
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatTarget || !msgBody.trim()) return;
    await sendOrderMessage({
      subOrderId: chatTarget.id,
      customerId: userProfile.uid,
      sellerId: chatTarget.sellerId,
      senderId: userProfile.uid,
      senderName: userProfile.fullName,
      senderRole: 'customer',
      body: msgBody,
    });
    setMsgBody('');
    setMessages(await listOrderMessages(chatTarget.id, { customerId: userProfile.uid }));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E4E7E2]">
        <div>
          <p className="text-xs font-medium text-[#166534] mb-1">Customer Account</p>
          <h1 className="font-display text-3xl font-bold text-[#142018]">{userProfile.fullName}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {existingSeller ? (
            <button
              type="button"
              onClick={() => onNavigate({ page: 'seller-dashboard' })}
              className="px-4 py-2 text-sm font-medium text-[#14532D] bg-[#ECFDF3] rounded-lg hover:bg-[#DCFCE7] whitespace-nowrap"
            >
              Seller dashboard
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate({ page: 'seller-register' })}
              className="px-4 py-2 text-sm font-medium text-[#142018] bg-[#F2F4F0] rounded-lg hover:bg-[#E4E7E2] whitespace-nowrap"
            >
              Become a seller
            </button>
          )}
          {userProfile.role === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigate({ page: 'admin-dashboard' })}
              className="px-4 py-2 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532D] whitespace-nowrap"
            >
              Admin console
            </button>
          )}
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#526056] hover:text-[#B91C1C] whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex items-center gap-1 p-1 bg-[#ECEFE9] rounded-lg w-fit max-w-full overflow-x-auto">
        {(
          [
            ['overview', 'Overview'],
            ['orders', `Orders (${orders.length})`],
            ['saved', `Saved (${wishlistIds.length})`],
            ['addresses', `Addresses (${savedAddresses.length})`],
            ['notifications', `Alerts (${notifications.filter((n) => !n.read).length})`],
            ['profile', 'Profile'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-4 py-2 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
              tab === id ? 'bg-white text-[#142018] shadow-sm' : 'text-[#526056] hover:text-[#142018]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {feedback && (
        <div className="mt-5 px-4 py-3 text-sm bg-[#ECFDF3] text-[#14532D] rounded-lg flex justify-between items-center">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback('')} aria-label="Dismiss">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {tab === 'overview' && (
        <div className="mt-8 space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiMetric label="Total orders" value={String(orders.length)} />
            <KpiMetric label="Vendor packages" value={String(subOrders.length)} />
            <KpiMetric label="Paid spend" value={formatNaira(totalSpent)} accent="green" />
            <KpiMetric label="Saved addresses" value={String(savedAddresses.length)} />
          </div>

          <section className="bg-white border border-[#E4E7E2] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#ECEFE9] flex justify-between items-center">
              <h2 className="font-display text-lg font-semibold text-[#142018]">Recent orders</h2>
              <button
                type="button"
                onClick={() => setTab('orders')}
                className="text-xs font-medium text-[#166534] hover:underline"
              >
                View all
              </button>
            </div>
            {loading ? (
              <p className="p-6 text-sm text-[#526056]">Loading your orders...</p>
            ) : orders.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm text-[#526056] mb-4">You have not placed any orders yet.</p>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'shop' })}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#166534] rounded-lg"
                >
                  Browse market
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F8F9F7] text-xs text-[#526056] text-left">
                    <tr>
                      <th className="px-6 py-3 font-medium">Order</th>
                      <th className="px-6 py-3 font-medium">Date</th>
                      <th className="px-6 py-3 font-medium">Total</th>
                      <th className="px-6 py-3 font-medium">Payment</th>
                      <th className="px-6 py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEFE9]">
                    {orders.slice(0, 5).map((o) => (
                      <tr key={o.id}>
                        <td className="px-6 py-3.5 font-mono font-medium text-[#142018]">{o.orderNumber}</td>
                        <td className="px-6 py-3.5 text-[#526056]">{formatDate(o.createdAt)}</td>
                        <td className="px-6 py-3.5 font-mono tabular-nums">{formatNaira(o.total)}</td>
                        <td className="px-6 py-3.5"><StatusLabel status={o.paymentStatus} /></td>
                        <td className="px-6 py-3.5"><StatusLabel status={o.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'orders' && (
        <div className="mt-8 space-y-6">
          {orders.length === 0 ? (
            <p className="bg-white border border-[#E4E7E2] rounded-xl p-10 text-center text-sm text-[#526056]">
              No orders placed yet.
            </p>
          ) : (
            orders.map((order) => {
              const related = subOrders.filter((s) => s.orderId === order.id);
              return (
                <article key={order.id} className="bg-white border border-[#E4E7E2] rounded-xl overflow-hidden">
                  <div className="px-6 py-4 bg-[#F8F9F7] border-b border-[#E4E7E2] flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="font-mono text-sm font-semibold text-[#142018]">
                        {order.orderNumber} {order.isDemo ? '· Demo' : ''}
                      </p>
                      <p className="text-xs text-[#526056] mt-0.5">
                        {formatDate(order.createdAt)} · {order.city}, {order.state} · Ref: {order.paymentReference}
                      </p>
                      {order.deliveryDate && (
                        <p className="text-[11px] text-[#14532D] font-medium mt-1 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          Scheduled: {order.deliveryDate}{order.deliverySlot ? ` · ${order.deliverySlot}` : ''}
                        </p>
                      )}
                      {order.paymentProofStatus === 'rejected' && order.paymentProofNote && (
                        <p className="text-[11px] text-[#B91C1C] mt-1">
                          Receipt note: {order.paymentProofNote}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <StatusLabel status={order.paymentStatus} />
                      <StatusLabel status={order.status} />
                      <span className="font-mono text-sm font-semibold tabular-nums">{formatNaira(order.total)}</span>
                      <button
                        type="button"
                        onClick={() => setReceiptOrder(order)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#14532D] bg-[#ECFDF3] border border-[#BBF7D0] rounded-md hover:bg-[#DCFCE7]"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Receipt
                      </button>
                      {order.paymentStatus === 'pending' && order.paymentMethod === 'bank_transfer' && order.status !== 'cancelled' && (
                        <label className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#166534] bg-white border border-[#BBF7D0] rounded-md hover:bg-[#ECFDF3] cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          {uploadingOrderId === order.id
                            ? 'Uploading...'
                            : order.paymentProofStatus === 'submitted'
                              ? 'Receipt sent'
                              : order.paymentProofStatus === 'rejected'
                                ? 'Re-upload receipt'
                                : 'Upload receipt'}
                          <input
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            disabled={uploadingOrderId === order.id}
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              if (!file) return;
                              setUploadingOrderId(order.id);
                              try {
                                const compressed = await compressReceiptImage(file);
                                await uploadPaymentProof({
                                  orderId: order.id,
                                  orderNumber: order.orderNumber,
                                  customerId: userProfile.uid,
                                  customerPhone: order.customerPhone,
                                  imageDataUrl: compressed.dataUrl,
                                  fileName: compressed.fileName,
                                  senderName: order.senderName,
                                  senderBank: order.senderBank,
                                  transferRef: order.transferRef,
                                });
                                setFeedback(`Transfer receipt uploaded for ${order.orderNumber}.`);
                                await loadOrders();
                              } catch (err) {
                                setFeedback(err instanceof Error ? err.message : 'Could not upload receipt.');
                              } finally {
                                setUploadingOrderId(null);
                              }
                            }}
                          />
                        </label>
                      )}
                      {order.status === 'pending' && order.paymentStatus === 'pending' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await cancelCustomerOrder(order.id);
                            setFeedback(`Order ${order.orderNumber} cancelled.`);
                            await loadOrders();
                          }}
                          className="text-xs font-medium text-[#B91C1C] hover:underline"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="divide-y divide-[#ECEFE9]">
                    {related.map((sub) => (
                      <div key={sub.id} className="p-6">
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                          <div>
                            <p className="text-sm font-semibold text-[#142018]">{sub.sellerName}</p>
                            <p className="text-xs text-[#526056] tabular-nums">
                              Package total: {formatNaira(sub.grossAmount)}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-3">
                            <StatusLabel status={sub.status} />
                            <button
                              type="button"
                              onClick={() =>
                                onBuyAgain(
                                  sub.items.map((it) => ({
                                    productId: it.productId,
                                    quantity: it.quantity,
                                  })),
                                )
                              }
                              className="text-xs font-medium text-[#14532D] hover:underline"
                            >
                              Buy again
                            </button>
                            <button
                              type="button"
                              onClick={() => setChatTarget(sub)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#166534] hover:underline"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              Message seller
                            </button>
                            <button
                              type="button"
                              onClick={() => setRefundTarget(sub)}
                              className="text-xs font-medium text-[#B45309] hover:underline"
                            >
                              Request refund
                            </button>
                          </div>
                        </div>
                        {sub.deliveryPin && sub.status !== 'delivered' && (
                          <div className="mb-3 px-3.5 py-2.5 bg-[#ECFDF3] rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="text-[#14532D]">
                              Share this drop-off PIN with the rider only after inspecting your foodstuff:
                            </span>
                            <span className="font-mono text-sm font-bold text-[#14532D] tracking-widest">
                              {sub.deliveryPin}
                            </span>
                          </div>
                        )}
                        {sub.pinVerified && (
                          <p className="mb-3 text-xs text-[#166534] font-medium">
                            Delivery verified with buyer PIN.
                          </p>
                        )}
                        <ul className="space-y-1 text-xs text-[#3F4D43]">
                          {sub.items.map((item, idx) => (
                            <li key={idx} className="flex justify-between">
                              <span>{item.quantity}× {item.name} ({item.unit})</span>
                              <span className="font-mono tabular-nums">{formatNaira(item.lineTotal)}</span>
                            </li>
                          ))}
                        </ul>
                        {sub.deliveryNote && (
                          <p className="mt-3 text-xs text-[#14532D] bg-[#ECFDF3] px-3 py-2 rounded-lg">
                            Delivery update: {sub.deliveryNote}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {tab === 'saved' && (
        <div className="mt-8">
          {wishlistIds.length === 0 ? (
            <div className="bg-white border border-[#E4E7E2] rounded-xl p-10 text-center">
              <p className="text-sm text-[#526056] mb-4">Tap the heart icon on any staple to save it for quick monthly restocks.</p>
              <button type="button" onClick={() => onNavigate({ page: 'shop' })} className="px-4 py-2 text-sm font-medium text-white bg-[#166534] rounded-lg">
                Explore shop
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products
                .filter((p) => wishlistIds.includes(p.id))
                .map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    onOpen={(productId) => onNavigate({ page: 'product', productId })}
                    onAddToCart={onAddToCart}
                    isSaved
                    onToggleSave={onToggleSave}
                  />
                ))}
            </div>
          )}
        </div>
      )}

      {tab === 'notifications' && (
        <div className="mt-8 space-y-3">
          {notifications.length === 0 ? (
            <p className="bg-white border border-[#E4E7E2] rounded-xl p-8 text-sm text-[#526056]">
              No notifications yet. Order confirmations and delivery updates appear here.
            </p>
          ) : (
            notifications.map((n) => (
              <div key={n.id} className="bg-white border border-[#E4E7E2] rounded-xl p-5 flex items-start justify-between gap-4">
                <div>
                  <p className={`text-sm ${n.read ? 'font-medium text-[#526056]' : 'font-semibold text-[#142018]'}`}>{n.title}</p>
                  <p className="text-xs text-[#526056] mt-1">{n.body}</p>
                  <p className="text-[11px] text-[#7B877E] mt-1">{formatDate(n.createdAt)}</p>
                </div>
                {!n.read && (
                  <button
                    type="button"
                    onClick={async () => {
                      await markNotificationRead(n.id);
                      setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
                    }}
                    className="text-xs font-medium text-[#166534] whitespace-nowrap hover:underline"
                  >
                    Mark read
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'addresses' && (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            {savedAddresses.length === 0 ? (
              <p className="bg-white border border-[#E4E7E2] rounded-xl p-8 text-sm text-[#526056]">
                No saved addresses yet. Add one to speed up checkout.
              </p>
            ) : (
              savedAddresses.map((addr) => (
                <div key={addr.id} className="bg-white border border-[#E4E7E2] rounded-xl p-5 flex justify-between items-start gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#142018]">
                      {addr.label} {addr.isDefault ? '· Default' : ''}
                    </p>
                    <p className="text-sm text-[#3F4D43] mt-1">{addr.recipientName} · {addr.phone}</p>
                    <p className="text-xs text-[#526056] mt-0.5">{addr.street}, {addr.city}, {addr.state}</p>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete address"
                    onClick={async () => {
                      await deleteUserAddress(userProfile.uid, addr.id);
                      await onAddressesChanged();
                    }}
                    className="p-2 text-[#7B877E] hover:text-[#B91C1C]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAddAddress} className="lg:col-span-5 bg-white border border-[#E4E7E2] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#142018]">Add delivery address</h2>
            <input required value={addrLabel} onChange={(e) => setAddrLabel(e.target.value)} placeholder="Label (e.g. Home, Office)" className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
            <input required value={addrName} onChange={(e) => setAddrName(e.target.value)} placeholder="Recipient name" className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
            <input required value={addrPhone} onChange={(e) => setAddrPhone(e.target.value)} placeholder="Phone number" className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
            <input required value={addrStreet} onChange={(e) => setAddrStreet(e.target.value)} placeholder="Street address & landmark" className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
            <div className="grid grid-cols-2 gap-3">
              <select value={addrState} onChange={(e) => setAddrState(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg">
                {NIGERIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              {addrState === 'Lagos' ? (
                <select value={addrCity} onChange={(e) => setAddrCity(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg">
                  {LAGOS_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              ) : (
                <input required value={addrCity} onChange={(e) => setAddrCity(e.target.value)} placeholder="City" className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
              )}
            </div>
            <button type="submit" className="w-full py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532D]">
              Save address
            </button>
          </form>
        </div>
      )}

      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="mt-8 max-w-lg bg-white border border-[#E4E7E2] rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#142018]">Profile details</h2>
          <div>
            <label className="block text-xs font-medium text-[#526056] mb-1">Full name</label>
            <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#526056] mb-1">Email</label>
            <input disabled value={userProfile.email} className="w-full px-3 py-2.5 text-sm bg-[#ECEFE9] border border-[#D4DAD0] rounded-lg text-[#526056]" />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#526056] mb-1">Phone number</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
          </div>
          <button type="submit" className="px-5 py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532D]">
            Save changes
          </button>
        </form>
      )}

      {/* Refund Request Modal */}
      {refundTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={handleRefundSubmit} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-display text-lg font-semibold text-[#142018]">Request refund or complaint</h3>
              <button type="button" onClick={() => setRefundTarget(null)}><X className="w-5 h-5" /></button>
            </div>
            <p className="text-xs text-[#526056]">
              Order {refundTarget.orderNumber} · {refundTarget.sellerName} · {formatNaira(refundTarget.grossAmount)}
            </p>
            <textarea
              required
              rows={4}
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              placeholder="Describe the issue (e.g. damaged packaging, wrong weight, missing item)..."
              className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
            />
            <button type="submit" className="w-full py-2.5 text-sm font-medium text-white bg-[#166534] hover:bg-[#14532D] transition-colors rounded-lg">
              Submit request
            </button>
          </form>
        </div>
      )}

      {/* Order Message Drawer */}
      {chatTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col">
            <div className="px-5 py-4 border-b border-[#E4E7E2] flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-[#142018]">{chatTarget.sellerName}</p>
                <p className="text-xs text-[#526056] font-mono">{chatTarget.orderNumber}</p>
              </div>
              <button type="button" onClick={() => setChatTarget(null)}><X className="w-5 h-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {messages.length === 0 ? (
                <p className="text-xs text-[#526056] text-center py-8">
                  Start a conversation with this seller about delivery timing or item details.
                </p>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`p-3 rounded-xl text-sm max-w-[85%] ${
                      m.senderId === userProfile.uid
                        ? 'ml-auto bg-[#166534] text-white'
                        : 'bg-[#F2F4F0] text-[#142018]'
                    }`}
                  >
                    <p className="text-[11px] opacity-80 mb-0.5">{m.senderName}</p>
                    <p>{m.body}</p>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleSendMessage} className="p-4 border-t border-[#E4E7E2] flex gap-2">
              <input
                value={msgBody}
                onChange={(e) => setMsgBody(e.target.value)}
                placeholder="Write a message..."
                className="flex-1 px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
              />
              <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-[#166534] rounded-lg">
                Send
              </button>
            </form>
          </div>
        </div>
      )}
      {receiptOrder && (
        <OrderReceiptModal
          order={receiptOrder}
          subOrders={subOrders.filter((s) => s.orderId === receiptOrder.id)}
          settings={settings}
          onClose={() => setReceiptOrder(null)}
        />
      )}
    </div>
  );
}
