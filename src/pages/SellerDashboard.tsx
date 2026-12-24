import React, { useEffect, useState } from 'react';
import { Download, Plus, Trash2, X } from 'lucide-react';
import {
  IMAGES,
  LAGOS_CITIES,
  NIGERIAN_STATES,
  PRODUCT_UNITS,
  formatDate,
  formatNaira,
} from '../lib/constants.ts';
import {
  createSellerProduct,
  deleteProductDoc,
  downloadTransactionsCsv,
  listOrderMessages,
  listSellerPayouts,
  listSellerProducts,
  listSellerSubOrders,
  listSellerTransactions,
  listUserNotifications,
  markNotificationRead,
  requestSellerPayout,
  sendOrderMessage,
  updateSellerProduct,
  updateSellerStorefront,
  updateSellerSubOrderStatus,
} from '../lib/marketplaceService.ts';
import type {
  AppNotification,
  AppRoute,
  Category,
  OrderMessage,
  PayoutRequest,
  PlatformSettings,
  Product,
  SellerPrivate,
  SellerProfile,
  SubOrder,
  TransactionRecord,
  UserProfile,
} from '../types/marketplace.ts';
import { KpiMetric, StatusLabel } from '../components/UiPrimitives.tsx';

const PRESET_IMAGES = [
  { label: 'Ofada Rice', url: IMAGES.rice },
  { label: 'Foreign Rice', url: IMAGES.foreignRice },
  { label: 'Local Rice', url: IMAGES.localRice },
  { label: 'Garri Ijebu', url: IMAGES.garriBeans },
  { label: 'Honey Beans', url: IMAGES.honeyBeans },
  { label: 'White Beans', url: IMAGES.whiteBeans },
  { label: 'Red Palm Oil', url: IMAGES.oils },
  { label: 'Groundnut Oil', url: IMAGES.groundnutOil },
  { label: 'Egusi Seeds', url: IMAGES.egusiSeeds },
  { label: 'Smoked Crayfish', url: IMAGES.seafoodSpices },
  { label: 'Dried Mangala Fish', url: IMAGES.driedFish },
  { label: 'Yam Flour (Elubo)', url: IMAGES.yamFlour },
  { label: 'Semovita', url: IMAGES.semovitaFlour },
  { label: 'Cassava Flour (Lafun)', url: IMAGES.cassavaFlour },
  { label: 'Puna Yam Tuber', url: IMAGES.yamProduce },
  { label: 'Instant Noodles', url: IMAGES.instantNoodles },
  { label: 'Spaghetti Pasta', url: IMAGES.spaghettiPasta },
  { label: 'Evaporated Milk', url: IMAGES.evaporatedMilk },
  { label: 'Cocoa Beverage', url: IMAGES.cocoaBeverage },
  { label: 'Corn Flakes Cereal', url: IMAGES.breakfastCereal },
  { label: 'Canned Goods Pack', url: IMAGES.cannedGoods },
  { label: 'Seasoning & Spices', url: IMAGES.seasoningSpices },
  { label: 'Household Care Pack', url: IMAGES.householdConsumables },
];

export function SellerDashboard({
  userProfile,
  seller,
  sellerPrivate,
  categories,
  settings,
  onSellerUpdated,
  onNavigate,
}: {
  userProfile: UserProfile;
  seller: SellerProfile | null;
  sellerPrivate: SellerPrivate | null;
  categories: Category[];
  settings: PlatformSettings;
  onSellerUpdated: () => Promise<void>;
  onNavigate: (route: AppRoute) => void;
}) {
  const [tab, setTab] = useState<'overview' | 'products' | 'orders' | 'financials' | 'payouts' | 'notifications' | 'settings'>('overview');
  const [products, setProducts] = useState<Product[]>([]);
  const [subOrders, setSubOrders] = useState<SubOrder[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [payouts, setPayouts] = useState<PayoutRequest[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [pinInputs, setPinInputs] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState('');

  // Product modal
  const [editing, setEditing] = useState<Product | null>(null);
  const [showProdForm, setShowProdForm] = useState(false);
  const [pName, setPName] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pCat, setPCat] = useState(categories[0]?.id || 'rice-grains');
  const [pPrice, setPPrice] = useState('');
  const [pCompare, setPCompare] = useState('');
  const [pUnit, setPUnit] = useState(PRODUCT_UNITS[2]);
  const [pMinQty, setPMinQty] = useState('1');
  const [pStock, setPStock] = useState('20');
  const [pBulkQty, setPBulkQty] = useState('');
  const [pBulkPrice, setPBulkPrice] = useState('');
  const [pLocation, setPLocation] = useState(seller ? `${seller.city}, ${seller.state}` : 'Ikeja, Lagos');
  const [pImage, setPImage] = useState<string>(IMAGES.rice);

  // Payout form
  const [payoutAmount, setPayoutAmount] = useState('');

  // Store settings
  const [bizName, setBizName] = useState(seller?.businessName || '');
  const [bizDesc, setBizDesc] = useState(seller?.description || '');
  const [bizCity, setBizCity] = useState(seller?.city || 'Ikeja');
  const [bizState, setBizState] = useState(seller?.state || 'Lagos');
  const [bizFee, setBizFee] = useState(String(seller?.deliveryFee ?? 2500));
  const [bizPolicy, setBizPolicy] = useState(seller?.deliveryPolicy || '');

  // Chat drawer
  const [chatOrder, setChatOrder] = useState<SubOrder | null>(null);
  const [messages, setMessages] = useState<OrderMessage[]>([]);
  const [msgText, setMsgText] = useState('');

  const loadAll = async () => {
    if (!seller) return;
    const [p, s, t, py, n] = await Promise.all([
      listSellerProducts(seller.ownerId),
      listSellerSubOrders(seller.ownerId),
      listSellerTransactions(seller.ownerId),
      listSellerPayouts(seller.ownerId),
      listUserNotifications(seller.ownerId),
    ]);
    setProducts(p);
    setSubOrders(s);
    setTransactions(t);
    setPayouts(py);
    setNotifications(n);
  };

  useEffect(() => {
    void loadAll();
  }, [seller?.ownerId]);

  useEffect(() => {
    if (!chatOrder || !seller) return;
    let active = true;
    void listOrderMessages(chatOrder.id, { sellerId: seller.ownerId })
      .then((msgs) => {
        if (active) setMessages(msgs);
      })
      .catch(() => {
        if (active) setMessages([]);
      });
    return () => {
      active = false;
    };
  }, [chatOrder, seller?.ownerId]);

  if (!seller) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#142018] mb-2">No seller store found</h1>
        <p className="text-sm text-[#526056] mb-6">
          Submit your vendor application to upload Nigerian foodstuff products and manage orders.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'seller-register' })}
          className="px-6 py-3 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D]"
        >
          Apply as a seller
        </button>
      </div>
    );
  }

  const paidOrders = subOrders.filter((s) => s.paymentStatus === 'paid' && s.status !== 'refunded');
  const grossSales = paidOrders.reduce((sum, s) => sum + s.subtotal, 0);
  const totalCommission = paidOrders.reduce((sum, s) => sum + s.commissionAmount, 0);
  const netEarnings = paidOrders.reduce((sum, s) => sum + s.netSellerAmount, 0);
  const paidOut = payouts
    .filter((p) => p.status === 'completed' || p.status === 'approved' || p.status === 'pending')
    .reduce((sum, p) => sum + p.amount, 0);
  const availableBalance = Math.max(0, netEarnings - paidOut);

  const openNewProduct = () => {
    setEditing(null);
    setPName('');
    setPDesc('');
    setPCat(categories[0]?.id || 'rice-grains');
    setPPrice('');
    setPCompare('');
    setPUnit('5kg');
    setPMinQty('1');
    setPStock('25');
    setPBulkQty('');
    setPBulkPrice('');
    setPLocation(`${seller.city}, ${seller.state}`);
    setPImage(IMAGES.rice);
    setShowProdForm(true);
  };

  const openEditProduct = (prod: Product) => {
    setEditing(prod);
    setPName(prod.name);
    setPDesc(prod.description);
    setPCat(prod.categoryId);
    setPPrice(String(prod.price));
    setPCompare(prod.compareAtPrice ? String(prod.compareAtPrice) : '');
    setPUnit(prod.unit);
    setPMinQty(String(prod.minOrderQty));
    setPStock(String(prod.stock));
    setPBulkQty(prod.bulkMinQty ? String(prod.bulkMinQty) : '');
    setPBulkPrice(prod.bulkPrice ? String(prod.bulkPrice) : '');
    setPLocation(prod.location);
    setPImage(prod.imageUrl);
    setShowProdForm(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const cat = categories.find((c) => c.id === pCat);
    const payload = {
      name: pName,
      description: pDesc,
      categoryId: pCat,
      categoryName: cat?.name || 'Foodstuff',
      price: Number(pPrice),
      compareAtPrice: pCompare ? Number(pCompare) : undefined,
      unit: pUnit,
      minOrderQty: Number(pMinQty) || 1,
      stock: Number(pStock) || 0,
      bulkMinQty: pBulkQty ? Number(pBulkQty) : undefined,
      bulkPrice: pBulkPrice ? Number(pBulkPrice) : undefined,
      imageUrl: pImage,
      location: pLocation,
    };
    if (editing) {
      await updateSellerProduct(editing.id, { ...payload, status: 'pending' });
      setFeedback('Product updated and sent for admin approval.');
    } else {
      await createSellerProduct(seller, payload);
      setFeedback('Product created and submitted for admin approval.');
    }
    setShowProdForm(false);
    await loadAll();
  };

  const handleRequestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(payoutAmount);
    if (!sellerPrivate || amt < 100 || amt > availableBalance) return;
    await requestSellerPayout({
      sellerId: seller.ownerId,
      sellerName: seller.businessName,
      amount: amt,
      bankName: sellerPrivate.bankName,
      accountName: sellerPrivate.accountName,
      accountNumber: sellerPrivate.accountNumber,
    });
    setPayoutAmount('');
    setFeedback('Payout request submitted for settlement.');
    await loadAll();
  };

  const handleSaveStore = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSellerStorefront(seller.ownerId, {
      businessName: bizName,
      description: bizDesc,
      city: bizCity,
      state: bizState,
      deliveryFee: Number(bizFee) || 0,
      deliveryPolicy: bizPolicy,
    });
    setFeedback('Storefront settings saved.');
    await onSellerUpdated();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E4E7E2]">
        <div>
          <p className="text-xs font-medium text-[#166534] mb-1">
            Seller Dashboard · <StatusLabel status={seller.status} />
          </p>
          <h1 className="font-display text-3xl font-bold text-[#142018]">{seller.businessName}</h1>
        </div>
        <button
          type="button"
          onClick={openNewProduct}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532D] whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add product
        </button>
      </div>

      {seller.status !== 'approved' && (
        <div className="mt-5 p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-sm text-[#92400E]">
          Your store status is currently <strong>{seller.status}</strong>. You can prepare product listings now, and they will go live once an administrator approves your store and products.
        </div>
      )}

      <div className="mt-6 flex items-center gap-1 p-1 bg-[#ECEFE9] rounded-lg w-fit max-w-full overflow-x-auto">
        {(
          [
            ['overview', 'Overview'],
            ['products', `Products (${products.length})`],
            ['orders', `Orders (${subOrders.length})`],
            ['financials', 'Commission & Ledger'],
            ['payouts', 'Payouts'],
            ['notifications', `Alerts (${notifications.filter((n) => !n.read).length})`],
            ['settings', 'Store settings'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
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
          <button type="button" onClick={() => setFeedback('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      {tab === 'overview' && (
        <div className="mt-8 space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiMetric label="Gross sales" value={formatNaira(grossSales)} />
            <KpiMetric label={`${settings.commissionRate}% commission deducted`} value={formatNaira(totalCommission)} accent="orange" />
            <KpiMetric label="Net seller earnings" value={formatNaira(netEarnings)} accent="green" />
            <KpiMetric label="Available balance" value={formatNaira(availableBalance)} />
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiMetric label="Total orders" value={String(subOrders.length)} />
            <KpiMetric label="Pending orders" value={String(subOrders.filter((s) => s.status === 'pending').length)} />
            <KpiMetric label="Delivered orders" value={String(subOrders.filter((s) => s.status === 'delivered').length)} />
            <KpiMetric label="Active listings" value={String(products.filter((p) => p.status === 'approved').length)} />
          </div>

          {products.some((p) => p.stock <= 10) && (
            <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-5">
              <p className="text-sm font-semibold text-[#92400E] mb-1">Low-stock alert</p>
              <p className="text-xs text-[#92400E]">
                Restock soon:{' '}
                {products
                  .filter((p) => p.stock <= 10)
                  .map((p) => `${p.name} (${p.stock} left)`)
                  .join(' · ')}
              </p>
            </div>
          )}
        </div>
      )}

      {tab === 'products' && (
        <div className="mt-8 bg-white border border-[#E4E7E2] rounded-xl overflow-hidden">
          {products.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm text-[#526056] mb-4">You have not added any products yet.</p>
              <button type="button" onClick={openNewProduct} className="px-4 py-2 text-sm font-medium text-white bg-[#166534] rounded-lg">
                Add your first product
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F8F9F7] text-xs text-[#526056] text-left">
                  <tr>
                    <th className="px-5 py-3 font-medium">Product</th>
                    <th className="px-5 py-3 font-medium">Unit</th>
                    <th className="px-5 py-3 font-medium">Price</th>
                    <th className="px-5 py-3 font-medium">Stock</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEFE9]">
                  {products.map((prod) => (
                    <tr key={prod.id}>
                      <td className="px-5 py-3.5 font-medium text-[#142018]">{prod.name}</td>
                      <td className="px-5 py-3.5 text-[#526056]">{prod.unit}</td>
                      <td className="px-5 py-3.5 font-mono tabular-nums">{formatNaira(prod.price)}</td>
                      <td className="px-5 py-3.5 tabular-nums">{prod.stock}</td>
                      <td className="px-5 py-3.5"><StatusLabel status={prod.status} /></td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-3">
                        <button type="button" onClick={() => openEditProduct(prod)} className="text-xs font-medium text-[#166534] hover:underline">
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteProductDoc(prod.id);
                            setFeedback('Product deleted.');
                            await loadAll();
                          }}
                          className="text-xs font-medium text-[#B91C1C] hover:underline"
                        >
                          <Trash2 className="w-3.5 h-3.5 inline" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'orders' && (
        <div className="mt-8 space-y-4">
          {subOrders.length === 0 ? (
            <p className="bg-white border border-[#E4E7E2] rounded-xl p-10 text-center text-sm text-[#526056]">
              Incoming vendor sub-orders will appear here once customers check out your products.
            </p>
          ) : (
            subOrders.map((sub) => (
              <article key={sub.id} className="bg-white border border-[#E4E7E2] rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap justify-between gap-3 items-start">
                  <div>
                    <p className="font-mono text-sm font-semibold text-[#142018]">{sub.orderNumber}</p>
                    <p className="text-xs text-[#526056] mt-0.5">
                      {sub.customerName} · {sub.customerPhone} · {sub.deliveryAddress}, {sub.city}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusLabel status={sub.paymentStatus} />
                    <StatusLabel status={sub.status} />
                  </div>
                </div>

                <ul className="text-xs text-[#3F4D43] space-y-1 border-y border-[#ECEFE9] py-3">
                  {sub.items.map((item, idx) => (
                    <li key={idx} className="flex justify-between">
                      <span>{item.quantity}× {item.name} ({item.unit})</span>
                      <span className="font-mono tabular-nums">{formatNaira(item.lineTotal)}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
                  <div className="text-[#526056] tabular-nums">
                    Gross {formatNaira(sub.grossAmount)} · Commission ({sub.commissionRate}%) {formatNaira(sub.commissionAmount)} ·{' '}
                    <strong className="text-[#166534]">Your net: {formatNaira(sub.netSellerAmount)}</strong>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setChatOrder(sub)}
                      className="px-3 py-1.5 text-xs font-medium bg-[#F2F4F0] text-[#142018] rounded-md"
                    >
                      Message customer
                    </button>
                    {!['delivered', 'cancelled', 'refunded'].includes(sub.status) && (
                      <>
                        {(['accepted', 'preparing', 'ready', 'dispatched'] as const).map((next) => (
                          <button
                            key={next}
                            type="button"
                            onClick={async () => {
                              await updateSellerSubOrderStatus(sub.id, next, {
                                deliveryNote: `Updated to ${next} by ${seller.businessName}.`,
                                customerId: sub.customerId,
                                orderNumber: sub.orderNumber,
                              });
                              setFeedback(`Order ${sub.orderNumber} marked ${next}.`);
                              await loadAll();
                            }}
                            className={`px-2.5 py-1.5 text-xs font-medium rounded-md capitalize ${
                              sub.status === next
                                ? 'bg-[#166534] text-white'
                                : 'border border-[#D4DAD0] text-[#142018] hover:border-[#166534]'
                            }`}
                          >
                            {next}
                          </button>
                        ))}
                        {sub.deliveryPin && (
                          <div className="inline-flex items-center gap-1.5">
                            <input
                              maxLength={4}
                              placeholder="Buyer PIN"
                              value={pinInputs[sub.id] || ''}
                              onChange={(e) => setPinInputs((prev) => ({ ...prev, [sub.id]: e.target.value }))}
                              className="w-24 px-2 py-1 text-xs font-mono border border-[#D4DAD0] rounded-md"
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                const entered = (pinInputs[sub.id] || '').trim();
                                if (entered !== sub.deliveryPin) {
                                  setFeedback('Incorrect 4-digit buyer delivery PIN.');
                                  return;
                                }
                                await updateSellerSubOrderStatus(sub.id, 'delivered', {
                                  deliveryNote: `Delivered & PIN verified by ${seller.businessName}.`,
                                  pinVerified: true,
                                  customerId: sub.customerId,
                                  orderNumber: sub.orderNumber,
                                });
                                setFeedback(`Order ${sub.orderNumber} verified delivered.`);
                                await loadAll();
                              }}
                              className="px-2.5 py-1.5 text-xs font-medium text-white bg-[#166534] rounded-md"
                            >
                              Verify PIN
                            </button>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            await updateSellerSubOrderStatus(sub.id, 'rejected', {
                              rejectionReason: 'Stock temporarily unavailable.',
                            });
                            setFeedback(`Order ${sub.orderNumber} rejected.`);
                            await loadAll();
                          }}
                          className="px-2.5 py-1.5 text-xs font-medium text-[#B91C1C] border border-[#FECACA] rounded-md"
                        >
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {tab === 'financials' && (
        <div className="mt-8 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[#142018]">Transparent commission ledger</h2>
            <button
              type="button"
              onClick={() =>
                void downloadTransactionsCsv(
                  transactions.map((t) => ({
                    reference: t.reference,
                    type: t.type,
                    sellerName: t.sellerName || seller.businessName,
                    amount: t.amount,
                    commissionAmount: t.commissionAmount || 0,
                    netAmount: t.netAmount || 0,
                    status: t.status,
                    date: formatDate(t.createdAt),
                  })),
                )
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-[#D4DAD0] bg-white rounded-lg hover:bg-[#F8F9F7]"
            >
              <Download className="w-3.5 h-3.5" />
              Download CSV
            </button>
          </div>
          <div className="bg-white border border-[#E4E7E2] rounded-xl overflow-hidden overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8F9F7] text-xs text-[#526056] text-left">
                <tr>
                  <th className="px-5 py-3 font-medium">Reference</th>
                  <th className="px-5 py-3 font-medium">Type</th>
                  <th className="px-5 py-3 font-medium">Gross</th>
                  <th className="px-5 py-3 font-medium">Commission</th>
                  <th className="px-5 py-3 font-medium">Net</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEFE9]">
                {transactions.length === 0 ? (
                  <tr><td colSpan={6} className="px-5 py-8 text-center text-[#526056]">No settled transactions yet.</td></tr>
                ) : (
                  transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="px-5 py-3 font-mono text-xs">{tx.reference}</td>
                      <td className="px-5 py-3 capitalize">{tx.type.replace('_', ' ')}</td>
                      <td className="px-5 py-3 font-mono tabular-nums">{formatNaira(tx.amount)}</td>
                      <td className="px-5 py-3 font-mono tabular-nums text-[#B45309]">{formatNaira(tx.commissionAmount || 0)}</td>
                      <td className="px-5 py-3 font-mono tabular-nums text-[#166534]">{formatNaira(tx.netAmount || 0)}</td>
                      <td className="px-5 py-3"><StatusLabel status={tx.status} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'payouts' && (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 bg-white border border-[#E4E7E2] rounded-xl overflow-hidden overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8F9F7] text-xs text-[#526056] text-left">
                <tr>
                  <th className="px-5 py-3 font-medium">Reference</th>
                  <th className="px-5 py-3 font-medium">Amount</th>
                  <th className="px-5 py-3 font-medium">Bank</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEFE9]">
                {payouts.length === 0 ? (
                  <tr><td colSpan={4} className="px-5 py-8 text-center text-[#526056]">No payout requests yet.</td></tr>
                ) : (
                  payouts.map((py) => (
                    <tr key={py.id}>
                      <td className="px-5 py-3 font-mono text-xs">{py.reference}</td>
                      <td className="px-5 py-3 font-mono tabular-nums">{formatNaira(py.amount)}</td>
                      <td className="px-5 py-3 text-xs text-[#526056]">{py.bankName}</td>
                      <td className="px-5 py-3"><StatusLabel status={py.status} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <form onSubmit={handleRequestPayout} className="lg:col-span-5 bg-white border border-[#E4E7E2] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#142018]">Request payout</h2>
            <p className="text-xs text-[#526056]">
              Available to withdraw: <strong className="font-mono text-[#166534]">{formatNaira(availableBalance)}</strong>
            </p>
            {sellerPrivate && (
              <p className="text-xs text-[#526056] bg-[#F8F9F7] p-3 rounded-lg">
                Settlement account: {sellerPrivate.bankName} · {sellerPrivate.accountNumber} ({sellerPrivate.accountName})
              </p>
            )}
            <input
              type="number"
              min={100}
              max={availableBalance}
              value={payoutAmount}
              onChange={(e) => setPayoutAmount(e.target.value)}
              placeholder="Amount in Naira (₦)"
              className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg tabular-nums"
            />
            <button
              type="submit"
              disabled={availableBalance < 100 || !sellerPrivate}
              className="w-full py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532D] disabled:bg-[#E4E7E2] disabled:text-[#7B877E]"
            >
              Submit payout request
            </button>
          </form>
        </div>
      )}

      {tab === 'notifications' && (
        <div className="mt-8 space-y-3">
          {notifications.length === 0 ? (
            <p className="bg-white border border-[#E4E7E2] rounded-xl p-8 text-sm text-[#526056]">
              No seller alerts yet. Verified paid orders and payouts appear here.
            </p>
          ) : (
            notifications.map((n) => (
              <div key={n.id} className="bg-white border border-[#E4E7E2] rounded-xl p-5 flex items-start justify-between gap-4">
                <div>
                  <p className={`text-sm ${n.read ? 'font-medium text-[#526056]' : 'font-semibold text-[#142018]'}`}>{n.title}</p>
                  <p className="text-xs text-[#526056] mt-1">{n.body}</p>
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

      {tab === 'settings' && (
        <form onSubmit={handleSaveStore} className="mt-8 max-w-2xl bg-white border border-[#E4E7E2] rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#142018]">Store settings</h2>
          <input required value={bizName} onChange={(e) => setBizName(e.target.value)} className="w-full px-3 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
          <textarea rows={3} value={bizDesc} onChange={(e) => setBizDesc(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select value={bizState} onChange={(e) => setBizState(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg">
              {NIGERIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            {bizState === 'Lagos' ? (
              <select value={bizCity} onChange={(e) => setBizCity(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg">
                {LAGOS_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            ) : (
              <input value={bizCity} onChange={(e) => setBizCity(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
            )}
            <input type="number" min={0} value={bizFee} onChange={(e) => setBizFee(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg tabular-nums" />
          </div>
          <textarea rows={2} value={bizPolicy} onChange={(e) => setBizPolicy(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
          <button type="submit" className="px-5 py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532D]">
            Save storefront settings
          </button>
        </form>
      )}

      {/* Product Add/Edit Modal */}
      {showProdForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSaveProduct} className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 my-8">
            <div className="flex justify-between items-center">
              <h3 className="font-display text-lg font-semibold text-[#142018]">
                {editing ? 'Edit product' : 'Add new foodstuff product'}
              </h3>
              <button type="button" onClick={() => setShowProdForm(false)}><X className="w-5 h-5" /></button>
            </div>
            <input required value={pName} onChange={(e) => setPName(e.target.value)} placeholder="Product name (e.g. Stone-Free Ofada Rice)" className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">
                Product description & contents
              </label>
              <textarea required rows={3} value={pDesc} onChange={(e) => setPDesc(e.target.value)} placeholder="Describe what this product contains, ingredients, exact weight, origin, and packaging details" className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select value={pCat} onChange={(e) => setPCat(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg">
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select value={pUnit} onChange={(e) => setPUnit(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg">
                {PRODUCT_UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <input required type="number" min={1} value={pPrice} onChange={(e) => setPPrice(e.target.value)} placeholder="Price (₦)" className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg tabular-nums" />
              <input type="number" min={0} value={pCompare} onChange={(e) => setPCompare(e.target.value)} placeholder="Old price" className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg tabular-nums" />
              <input required type="number" min={0} value={pStock} onChange={(e) => setPStock(e.target.value)} placeholder="Stock" className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg tabular-nums" />
              <input required type="number" min={1} value={pMinQty} onChange={(e) => setPMinQty(e.target.value)} placeholder="Min qty" className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg tabular-nums" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input type="number" min={2} value={pBulkQty} onChange={(e) => setPBulkQty(e.target.value)} placeholder="Bulk min qty (e.g. 5)" className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg tabular-nums" />
              <input type="number" min={1} value={pBulkPrice} onChange={(e) => setPBulkPrice(e.target.value)} placeholder="Bulk unit price (₦)" className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg tabular-nums" />
            </div>
            <input required value={pLocation} onChange={(e) => setPLocation(e.target.value)} placeholder="Location (e.g. Ikeja, Lagos)" className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1.5">Product photo</label>
              <div className="flex flex-wrap gap-2 mb-2">
                {PRESET_IMAGES.map((img) => (
                  <button
                    key={img.label}
                    type="button"
                    onClick={() => setPImage(img.url)}
                    className={`px-2.5 py-1 text-xs rounded-md border ${
                      pImage === img.url ? 'border-[#166534] bg-[#ECFDF3] text-[#14532D]' : 'border-[#D4DAD0] text-[#526056]'
                    }`}
                  >
                    {img.label}
                  </button>
                ))}
              </div>
              <input value={pImage} onChange={(e) => setPImage(e.target.value)} placeholder="Or paste image URL" className="w-full px-3 py-2 text-xs bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
            </div>
            <button type="submit" className="w-full py-2.5 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D]">
              {editing ? 'Save & resubmit for review' : 'Submit product for approval'}
            </button>
          </form>
        </div>
      )}

      {/* Message Drawer */}
      {chatOrder && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col">
            <div className="px-5 py-4 border-b border-[#E4E7E2] flex justify-between items-center">
              <div>
                <p className="text-sm font-semibold text-[#142018]">{chatOrder.customerName}</p>
                <p className="text-xs text-[#526056] font-mono">{chatOrder.orderNumber}</p>
              </div>
              <button type="button" onClick={() => setChatOrder(null)}><X className="w-5 h-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`p-3 rounded-xl text-sm max-w-[85%] ${
                    m.senderId === userProfile.uid ? 'ml-auto bg-[#166534] text-white' : 'bg-[#F2F4F0] text-[#142018]'
                  }`}
                >
                  <p className="text-[11px] opacity-80 mb-0.5">{m.senderName}</p>
                  <p>{m.body}</p>
                </div>
              ))}
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!msgText.trim()) return;
                await sendOrderMessage({
                  subOrderId: chatOrder.id,
                  customerId: chatOrder.customerId,
                  sellerId: seller.ownerId,
                  senderId: userProfile.uid,
                  senderName: seller.businessName,
                  senderRole: 'seller',
                  body: msgText,
                });
                setMsgText('');
                setMessages(await listOrderMessages(chatOrder.id, { sellerId: seller.ownerId }));
              }}
              className="p-4 border-t border-[#E4E7E2] flex gap-2"
            >
              <input value={msgText} onChange={(e) => setMsgText(e.target.value)} placeholder="Reply to customer..." className="flex-1 px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
              <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-[#166534] rounded-lg">Send</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
