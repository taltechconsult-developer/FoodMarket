import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { CheckCircle2, Database, Download, Eye, MessageCircle, Pencil, Plus, Printer, Search, Trash2, X } from 'lucide-react';
import { IMAGES, NIGERIAN_BANKS, formatDate, formatNaira } from '../lib/constants.ts';
import {
  adminConfirmPaymentAndRecordCommission,
  adminRejectPaymentProof,
  adminSaveProduct,
  adminSaveSeller,
  adminUpdateBulkQuote,
  adminUpdatePayoutStatus,
  adminUpdateProduct,
  adminUpdateRefundStatus,
  adminUpdateSellerStatus,
  deleteProductDoc,
  deletePromoCode,
  downloadTransactionsCsv,
  getPaymentProof,
  listBulkQuotes,
  listMarketPrices,
  listOrderMessages,
  listPromoCodes,
  loadAdminWorkspaceData,
  removeCategory,
  saveCategory,
  savePlatformSettings,
  savePromoCode,
  seedDemoMarketplaceData,
  sendOrderMessage,
} from '../lib/marketplaceService.ts';
import { MarketPricesEditor } from '../components/MarketPricesEditor.tsx';
import { AdminProductEditModal } from '../components/AdminProductEditModal.tsx';
import { AdminSellerEditModal } from '../components/AdminSellerEditModal.tsx';
import { OrderReceiptModal } from '../components/OrderReceiptModal.tsx';
import type {
  AuditLog,
  BulkQuote,
  BulkQuoteStatus,
  Category,
  MarketPriceItem,
  Order,
  OrderMessage,
  PaymentProof,
  PayoutRequest,
  PlatformSettings,
  Product,
  PromoCode,
  RefundRequest,
  Review,
  SellerPrivate,
  SellerProfile,
  SubOrder,
  TransactionRecord,
  UserProfile,
} from '../types/marketplace.ts';
import { KpiMetric, SafeImage, StatusLabel } from '../components/UiPrimitives.tsx';

export function AdminDashboard({
  adminUser,
  settings,
  onSettingsUpdated,
  onCatalogUpdated,
}: {
  adminUser: UserProfile;
  settings: PlatformSettings;
  onSettingsUpdated: (next: PlatformSettings) => void;
  onCatalogUpdated: () => Promise<void>;
}) {
  const [tab, setTab] = useState<'overview' | 'sellers' | 'products' | 'categories' | 'market-prices' | 'promos' | 'orders' | 'quotes' | 'financials' | 'payouts' | 'refunds' | 'settings' | 'audit'>('overview');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [sellers, setSellers] = useState<SellerProfile[]>([]);
  const [sellerPrivateMap, setSellerPrivateMap] = useState<Record<string, SellerPrivate>>({});
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [subOrders, setSubOrders] = useState<SubOrder[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [payouts, setPayouts] = useState<PayoutRequest[]>([]);
  const [refunds, setRefunds] = useState<RefundRequest[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [marketPrices, setMarketPrices] = useState<MarketPriceItem[]>([]);
  const [bulkQuotes, setBulkQuotes] = useState<BulkQuote[]>([]);
  const [quoteDrafts, setQuoteDrafts] = useState<Record<string, { status: BulkQuoteStatus; quotedAmount: string; adminNote: string }>>({});
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [proofModal, setProofModal] = useState<{ order: Order; proof: PaymentProof | null; loading: boolean; rejectReason: string } | null>(null);
  const [paystackInfo, setPaystackInfo] = useState<{ paystackConfigured: boolean; paystackMode: string } | null>(null);

  // Category form
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catOrder, setCatOrder] = useState('13');

  // Promo form
  const [promoCode, setPromoCode] = useState('');
  const [promoType, setPromoType] = useState<'percent' | 'fixed'>('percent');
  const [promoValue, setPromoValue] = useState('5');
  const [promoMin, setPromoMin] = useState('15000');
  const [promoDesc, setPromoDesc] = useState('');

  // Admin dispute chat drawer
  const [chatSub, setChatSub] = useState<SubOrder | null>(null);
  const [chatMessages, setChatMessages] = useState<OrderMessage[]>([]);
  const [chatBody, setChatBody] = useState('');

  // Admin product & seller editors
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editingSeller, setEditingSeller] = useState<SellerProfile | null>(null);
  const [creatingSeller, setCreatingSeller] = useState(false);
  const [bulkApproving, setBulkApproving] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('all');

  // Platform settings form
  const [formSettings, setFormSettings] = useState<PlatformSettings>(settings);

  useEffect(() => {
    setFormSettings(settings);
  }, [settings]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (productCategoryFilter !== 'all' && p.categoryId !== productCategoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sellerName.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.unit.toLowerCase().includes(q)
      );
    });
  }, [products, productSearch, productCategoryFilter]);

  const openProofModal = async (order: Order) => {
    setProofModal({ order, proof: null, loading: true, rejectReason: '' });
    try {
      const proof = await getPaymentProof(order.id);
      setProofModal({ order, proof, loading: false, rejectReason: '' });
    } catch {
      setProofModal({ order, proof: null, loading: false, rejectReason: '' });
    }
  };

  const loadWorkspace = async () => {
    setLoading(true);
    try {
      const [data, promoList, priceList, quotesList] = await Promise.all([
        loadAdminWorkspaceData(),
        listPromoCodes(),
        listMarketPrices(),
        listBulkQuotes().catch(() => []),
      ]);
      setUsers(data.users);
      setSellers(data.sellers);
      setSellerPrivateMap(data.sellerPrivateMap);
      setProducts(data.products);
      setCategories(data.categories);
      setOrders(data.orders);
      setSubOrders(data.subOrders);
      setTransactions(data.transactions);
      setPayouts(data.payouts);
      setRefunds(data.refunds);
      setReviews(data.reviews);
      setAuditLogs(data.auditLogs);
      setPromos(promoList);
      setMarketPrices(priceList);
      setBulkQuotes(quotesList);
      setQuoteDrafts(
        Object.fromEntries(
          quotesList.map((q) => [
            q.id,
            {
              status: q.status,
              quotedAmount: q.quotedAmount !== undefined ? String(q.quotedAmount) : '',
              adminNote: q.adminNote || '',
            },
          ]),
        ),
      );
      const h = await fetch('/api/health').then((r) => r.json()).catch(() => null);
      if (h) setPaystackInfo(h);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadWorkspace();
  }, []);

  useEffect(() => {
    if (!chatSub) return;
    void listOrderMessages(chatSub.id).then(setChatMessages);
  }, [chatSub]);

  const paidVolume = useMemo(
    () => orders.filter((o) => o.paymentStatus === 'paid').reduce((s, o) => s + o.total, 0),
    [orders],
  );
  const totalCommission = useMemo(
    () => transactions.filter((t) => t.type === 'commission').reduce((s, t) => s + (t.commissionAmount || 0), 0),
    [transactions],
  );

  const chartData = useMemo(() => {
    const grouped = new Map<string, { label: string; volume: number; commission: number }>();
    for (const o of orders) {
      const key = formatDate(o.createdAt);
      const entry = grouped.get(key) || { label: key, volume: 0, commission: 0 };
      entry.volume += o.total;
      entry.commission += o.paymentStatus === 'paid' ? o.commissionTotal : 0;
      grouped.set(key, entry);
    }
    if (grouped.size === 0) {
      return [
        { label: 'No orders yet', volume: 0, commission: 0 },
      ];
    }
    return Array.from(grouped.values()).slice(-7);
  }, [orders]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E4E7E2]">
        <div>
          <p className="text-xs font-medium text-[#166534] mb-1">Administration Console</p>
          <h1 className="font-display text-3xl font-bold text-[#142018]">
            {settings.brandName} Operations
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={async () => {
              const result = await seedDemoMarketplaceData();
              const totalAdded =
                (result.addedSettings ? 1 : 0) +
                result.addedCategories +
                result.addedSellers +
                result.addedProducts +
                result.addedPromos;
              setFeedback(
                totalAdded === 0
                  ? 'All starter items already exist. Your edited sellers, products, and settings were left untouched.'
                  : `Added ${result.addedProducts} products, ${result.addedSellers} sellers, ${result.addedCategories} categories, and ${result.addedPromos} promos without overwriting your saved edits.`,
              );
              await loadWorkspace();
              await onCatalogUpdated();
            }}
            title="Only adds missing starter items — never overwrites your saved edits"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-[#D4DAD0] bg-white rounded-lg hover:bg-[#F8F9F7] whitespace-nowrap"
          >
            <Database className="w-3.5 h-3.5 text-[#166534]" />
            Add missing starter items
          </button>
          <button
            type="button"
            onClick={() => void loadWorkspace()}
            className="px-4 py-2 text-xs font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532D] whitespace-nowrap"
          >
            Refresh data
          </button>
        </div>
      </div>

      <div className="mt-6 flex items-center gap-1 p-1 bg-[#ECEFE9] rounded-lg w-full overflow-x-auto">
        {(
          [
            ['overview', 'Overview'],
            ['sellers', `Sellers (${sellers.length})`],
            ['products', `Products (${products.length})`],
            ['categories', `Categories (${categories.length})`],
            ['market-prices', 'Market prices'],
            ['promos', `Promos (${promos.length})`],
            ['orders', `Orders (${orders.length})`],
            ['quotes', `Bulk quotes (${bulkQuotes.length})`],
            ['financials', 'Ledger'],
            ['payouts', `Payouts (${payouts.length})`],
            ['refunds', `Refunds (${refunds.length})`],
            ['settings', 'Settings'],
            ['audit', 'Audit log'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3 py-2 text-xs font-medium rounded-md whitespace-nowrap transition-colors shrink-0 ${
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

      {loading ? (
        <p className="py-12 text-sm text-[#526056]">Loading marketplace operations...</p>
      ) : (
        <>
          {tab === 'overview' && (
            <div className="mt-8 space-y-8">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiMetric label="Customers" value={String(users.length)} />
                <KpiMetric label="Sellers" value={String(sellers.length)} subtext={`${sellers.filter((s) => s.status === 'pending').length} pending approval`} />
                <KpiMetric label="Paid sales volume" value={formatNaira(paidVolume)} accent="green" />
                <KpiMetric label="Platform commission" value={formatNaira(totalCommission)} subtext={`Rate: ${settings.commissionRate}%`} accent="orange" />
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiMetric label="Products" value={String(products.length)} subtext={`${products.filter((p) => p.status === 'pending').length} pending review`} />
                <KpiMetric label="Pending payouts" value={String(payouts.filter((p) => p.status === 'pending').length)} />
                <KpiMetric label="Refund requests" value={String(refunds.filter((r) => r.status === 'pending').length)} />
                <KpiMetric label="Reviews" value={String(reviews.length)} />
              </div>

              <div className="bg-white border border-[#E4E7E2] rounded-xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                  <h2 className="font-display text-lg font-semibold text-[#142018]">Order volume & commission</h2>
                  <p className="text-xs text-[#526056]">
                    Paystack status:{' '}
                    <strong className={paystackInfo?.paystackConfigured ? 'text-[#166534]' : 'text-[#B45309]'}>
                      {paystackInfo?.paystackConfigured ? `Configured (${paystackInfo.paystackMode})` : 'Awaiting PAYSTACK_SECRET_KEY'}
                    </strong>
                  </p>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ECEFE9" />
                      <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#526056' }} />
                      <YAxis tick={{ fontSize: 12, fill: '#526056' }} />
                      <Tooltip formatter={(val) => formatNaira(Number(val))} />
                      <Bar dataKey="volume" name="Order volume" fill="#166534" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="commission" name="Commission" fill="#D97706" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {tab === 'sellers' && (() => {
            const pendingSellers = sellers.filter((s) => s.status === 'pending');
            return (
              <div className="mt-8 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-[#E4E7E2] rounded-xl p-4">
                  <div>
                    <h2 className="font-display text-base font-semibold text-[#142018]">
                      Marketplace sellers ({sellers.length})
                    </h2>
                    <p className="text-xs text-[#526056] mt-0.5">
                      Add new verified Lagos vendors, edit existing storefronts, or approve seller applications. Approved vendors sync live to the Home page.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {pendingSellers.length > 0 && (
                      <button
                        type="button"
                        disabled={bulkApproving}
                        onClick={async () => {
                          setBulkApproving(true);
                          try {
                            await Promise.all(
                              pendingSellers.map((ps) => adminUpdateSellerStatus(ps.id, 'approved')),
                            );
                            setFeedback(`Approved ${pendingSellers.length} pending vendor${pendingSellers.length === 1 ? '' : 's'}. Now live on Home page.`);
                            await loadWorkspace();
                            await onCatalogUpdated();
                          } finally {
                            setBulkApproving(false);
                          }
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#14532D] bg-[#ECFDF3] border border-[#BBF7D0] rounded-lg hover:bg-[#DCFCE7] disabled:opacity-60 transition-colors whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {bulkApproving
                          ? 'Approving...'
                          : `Approve all pending (${pendingSellers.length})`}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSeller(null);
                        setCreatingSeller(true);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] transition-colors whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add vendor
                    </button>
                  </div>
                </div>

                {sellers.length === 0 ? (
                  <p className="bg-white border border-[#E4E7E2] rounded-xl p-8 text-sm text-[#526056]">
                    No seller records yet. Click “Add vendor” above or “Add missing starter items” to load sample Nigerian vendors.
                  </p>
                ) : (
                  sellers.map((s) => {
                    const priv = sellerPrivateMap[s.id];
                    return (
                      <article key={s.id} className="bg-white border border-[#E4E7E2] rounded-xl p-6 space-y-3">
                        <div className="flex flex-wrap justify-between gap-4 items-start">
                          <div>
                            <p className="text-base font-semibold text-[#142018]">
                              {s.businessName} {s.isDemo ? '· Demo' : ''}
                            </p>
                            <p className="text-xs text-[#526056]">
                              {s.city}, {s.state} · Delivery {formatNaira(s.deliveryFee)} · <StatusLabel status={s.status} />
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingSeller(s)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#166534] rounded-md hover:bg-[#14532D] transition-colors"
                            >
                              <Pencil className="w-3 h-3" />
                              Edit
                            </button>
                            {(['approved', 'rejected', 'suspended'] as const).map((status) => {
                              const isActive = s.status === status;
                              const activeStyle =
                                status === 'approved'
                                  ? 'bg-[#ECFDF3] border-[#86EFAC] text-[#14532D] font-semibold'
                                  : status === 'rejected'
                                    ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C] font-semibold'
                                    : 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309] font-semibold';
                              return (
                                <button
                                  key={status}
                                  type="button"
                                  disabled={isActive}
                                  onClick={async () => {
                                    await adminUpdateSellerStatus(s.id, status);
                                    setFeedback(`${s.businessName} set to ${status}.`);
                                    await loadWorkspace();
                                    await onCatalogUpdated();
                                  }}
                                  className={`px-3 py-1.5 text-xs rounded-md border transition-colors capitalize ${
                                    isActive
                                      ? `${activeStyle} cursor-default`
                                      : 'font-medium border-[#D4DAD0] hover:border-[#166534]'
                                  }`}
                                >
                                  {status === 'approved'
                                    ? isActive
                                      ? 'Approved'
                                      : 'Approve'
                                    : status === 'rejected'
                                      ? isActive
                                        ? 'Rejected'
                                        : 'Reject'
                                      : isActive
                                        ? 'Suspended'
                                        : 'Suspend'}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      {priv && (
                        <div className="pt-3 border-t border-[#ECEFE9] text-xs text-[#526056] grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <span>Contact: {priv.fullName} · {priv.phone}</span>
                          <span>Bank: {priv.bankName} · {priv.accountNumber}</span>
                          <span>ID: {priv.idDocumentType} ({priv.idDocumentRef})</span>
                        </div>
                      )}
                    </article>
                  );
                })
              )}
              </div>
            );
          })()}

          {tab === 'products' && (
            <div className="mt-8 space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white border border-[#E4E7E2] rounded-xl p-4">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-[#6B776F] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search products by name, seller, or unit..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <select
                    value={productCategoryFilter}
                    onChange={(e) => setProductCategoryFilter(e.target.value)}
                    className="px-3 py-2 text-xs bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
                  >
                    <option value="all">All categories ({products.length})</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <span className="text-xs text-[#6B776F] whitespace-nowrap tabular-nums">
                    Showing {filteredProducts.length}
                  </span>
                </div>
              </div>

              <div className="bg-white border border-[#E4E7E2] rounded-xl overflow-hidden overflow-x-auto">
                <table className="w-full text-sm min-w-[780px]">
                  <thead className="bg-[#F8F9F7] text-xs text-[#526056] text-left">
                    <tr>
                      <th className="px-5 py-3 font-medium">Product</th>
                      <th className="px-4 py-3 font-medium">Category</th>
                      <th className="px-4 py-3 font-medium">Price</th>
                      <th className="px-4 py-3 font-medium">Stock</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEFE9]">
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-[#F8F9F7]/60">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg overflow-hidden bg-[#F2F4F0] shrink-0">
                              <SafeImage src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-[#142018] truncate max-w-[260px]">
                                {p.name}
                              </p>
                              <p className="text-[11px] text-[#6B776F]">
                                {p.unit} · {p.sellerName}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#526056] whitespace-nowrap">
                          {p.categoryName}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs tabular-nums whitespace-nowrap">
                          <p className="font-semibold text-[#142018]">{formatNaira(p.price)}</p>
                          {p.compareAtPrice && p.compareAtPrice > p.price && (
                            <p className="text-[11px] text-[#6B776F] line-through">
                              {formatNaira(p.compareAtPrice)}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-[#142018] tabular-nums whitespace-nowrap">
                          {p.stock}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <StatusLabel status={p.status} />
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap space-x-3">
                          <button
                            type="button"
                            onClick={() => setEditingProduct(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#166534] rounded-md hover:bg-[#14532D] transition-colors"
                          >
                            <Pencil className="w-3 h-3" />
                            Edit
                          </button>
                          {p.status !== 'approved' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await adminUpdateProduct(p.id, { status: 'approved' }, p);
                                setFeedback(`Approved ${p.name}.`);
                                await loadWorkspace();
                                await onCatalogUpdated();
                              }}
                              className="text-xs font-medium text-[#166534] hover:underline"
                            >
                              Approve
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={async () => {
                              await adminUpdateProduct(p.id, { featured: !p.featured }, p);
                              setFeedback(`${p.featured ? 'Removed from' : 'Added to'} featured.`);
                              await loadWorkspace();
                              await onCatalogUpdated();
                            }}
                            className="text-xs font-medium text-[#B45309] hover:underline"
                          >
                            {p.featured ? 'Unfeature' : 'Feature'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteProductDoc(p.id);
                              setFeedback(`Removed ${p.name}.`);
                              await loadWorkspace();
                              await onCatalogUpdated();
                            }}
                            aria-label={`Delete ${p.name}`}
                            className="text-xs text-[#B91C1C] hover:opacity-80"
                          >
                            <Trash2 className="w-3.5 h-3.5 inline" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredProducts.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-5 py-10 text-center text-xs text-[#526056]">
                          No products match your search or category filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'categories' && (
            <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 bg-white border border-[#E4E7E2] rounded-xl divide-y divide-[#ECEFE9]">
                {categories.map((c) => (
                  <div key={c.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-[#142018]">{c.name}</p>
                      <p className="text-xs text-[#526056]">{c.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await removeCategory(c.id);
                        await loadWorkspace();
                        await onCatalogUpdated();
                      }}
                      className="text-xs text-[#B91C1C] hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await saveCategory({
                    name: catName,
                    slug: catName,
                    description: catDesc,
                    imageUrl: IMAGES.rice,
                    sortOrder: Number(catOrder) || 13,
                  });
                  setCatName('');
                  setCatDesc('');
                  setFeedback('Category saved.');
                  await loadWorkspace();
                  await onCatalogUpdated();
                }}
                className="lg:col-span-5 bg-white border border-[#E4E7E2] rounded-xl p-6 space-y-4"
              >
                <h2 className="font-display text-lg font-semibold text-[#142018]">Add category</h2>
                <input required value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="Category name" className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
                <input required value={catDesc} onChange={(e) => setCatDesc(e.target.value)} placeholder="Short description" className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
                <input type="number" value={catOrder} onChange={(e) => setCatOrder(e.target.value)} placeholder="Sort order" className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
                <button type="submit" className="w-full py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg">Save category</button>
              </form>
            </div>
          )}

          {tab === 'promos' && (
            <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 bg-white border border-[#E4E7E2] rounded-xl divide-y divide-[#ECEFE9]">
                {promos.map((p) => (
                  <div key={p.id} className="px-5 py-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-mono text-sm font-semibold text-[#142018]">
                        {p.code} · {p.discountType === 'percent' ? `${p.value}% off` : `${formatNaira(p.value)} off`}
                      </p>
                      <p className="text-xs text-[#526056]">
                        Min {formatNaira(p.minOrderAmount)} · {p.active ? 'Active' : 'Paused'} · {p.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await deletePromoCode(p.code);
                        setFeedback(`Deleted promo ${p.code}.`);
                        await loadWorkspace();
                        await onCatalogUpdated();
                      }}
                      className="text-xs text-[#B91C1C] hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await savePromoCode({
                    code: promoCode,
                    discountType: promoType,
                    value: Number(promoValue),
                    minOrderAmount: Number(promoMin),
                    active: true,
                    description: promoDesc || 'Marketplace promotional voucher.',
                  });
                  setPromoCode('');
                  setPromoDesc('');
                  setFeedback('Promo voucher saved.');
                  await loadWorkspace();
                  await onCatalogUpdated();
                }}
                className="lg:col-span-5 bg-white border border-[#E4E7E2] rounded-xl p-6 space-y-4"
              >
                <h2 className="font-display text-lg font-semibold text-[#142018]">Create promo code</h2>
                <input required value={promoCode} onChange={(e) => setPromoCode(e.target.value)} placeholder="Code (e.g. RAMADAN10)" className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg uppercase font-mono" />
                <div className="grid grid-cols-2 gap-3">
                  <select value={promoType} onChange={(e) => setPromoType(e.target.value as 'percent' | 'fixed')} className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg">
                    <option value="percent">Percent (%)</option>
                    <option value="fixed">Fixed Naira (₦)</option>
                  </select>
                  <input required type="number" min={1} value={promoValue} onChange={(e) => setPromoValue(e.target.value)} placeholder="Value" className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg tabular-nums" />
                </div>
                <input required type="number" min={0} value={promoMin} onChange={(e) => setPromoMin(e.target.value)} placeholder="Minimum order subtotal (₦)" className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg tabular-nums" />
                <input value={promoDesc} onChange={(e) => setPromoDesc(e.target.value)} placeholder="Short description" className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
                <button type="submit" className="w-full py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg">Save promo voucher</button>
              </form>
            </div>
          )}

          {tab === 'orders' && (
            <div className="mt-8 space-y-4">
              {orders.length === 0 ? (
                <p className="bg-white border border-[#E4E7E2] rounded-xl p-8 text-sm text-[#526056]">No customer orders yet.</p>
              ) : (
                orders.map((o) => {
                  const subs = subOrders.filter((s) => s.orderId === o.id);
                  return (
                    <article key={o.id} className="bg-white border border-[#E4E7E2] rounded-xl p-6 space-y-3">
                      <div className="flex flex-wrap justify-between items-center gap-3">
                        <div>
                          <p className="font-mono text-sm font-semibold text-[#142018]">
                            {o.orderNumber} {o.isDemo ? '· Demo' : ''}
                          </p>
                          <p className="text-xs text-[#526056]">
                            {o.customerName} ({o.customerEmail}) · Ref: {o.paymentReference} · {formatNaira(o.total)}
                          </p>
                          {(o.deliveryDate || o.hasPaymentProof) && (
                            <p className="text-[11px] text-[#14532D] mt-0.5">
                              {o.deliveryDate ? `Scheduled: ${o.deliveryDate}${o.deliverySlot ? ` (${o.deliverySlot})` : ''}` : ''}
                              {o.deliveryDate && o.hasPaymentProof ? ' · ' : ''}
                              {o.hasPaymentProof ? `Receipt: ${o.paymentProofStatus || 'submitted'}` : ''}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <StatusLabel status={o.paymentStatus} />
                          <StatusLabel status={o.status} />
                          <button
                            type="button"
                            onClick={() => setReceiptOrder(o)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#142018] bg-[#F2F4F0] rounded-md hover:bg-[#E4E7E2]"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            Receipt
                          </button>
                          {o.hasPaymentProof && (
                            <button
                              type="button"
                              onClick={() => void openProofModal(o)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#14532D] bg-[#ECFDF3] border border-[#BBF7D0] rounded-md hover:bg-[#DCFCE7]"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              View receipt
                            </button>
                          )}
                          {o.paymentStatus !== 'paid' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await adminConfirmPaymentAndRecordCommission(o, subs);
                                setFeedback(`Confirmed payment & recorded ${o.commissionRate}% commission for ${o.orderNumber}.`);
                                await loadWorkspace();
                              }}
                              className="px-3 py-1.5 text-xs font-medium text-white bg-[#166534] rounded-md"
                            >
                              Verify & record commission
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="text-xs text-[#526056] space-y-1 pt-2 border-t border-[#ECEFE9]">
                        {subs.map((s) => (
                          <div key={s.id} className="flex flex-wrap justify-between items-center gap-2">
                            <span>Sub-order: {s.sellerName} ({s.status}{s.pinVerified ? ' · PIN verified' : ''})</span>
                            <div className="flex items-center gap-3">
                              <span className="font-mono tabular-nums">
                                Gross {formatNaira(s.grossAmount)} · Fee {formatNaira(s.commissionAmount)} · Net {formatNaira(s.netSellerAmount)}
                              </span>
                              <button
                                type="button"
                                onClick={() => setChatSub(s)}
                                className="text-[#166534] font-medium hover:underline"
                              >
                                Dispute chat
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          )}

          {tab === 'quotes' && (
            <div className="mt-8 space-y-4">
              {bulkQuotes.length === 0 ? (
                <p className="bg-white border border-[#E4E7E2] rounded-xl p-8 text-sm text-[#526056]">
                  No bulk, corporate, or event quote requests yet.
                </p>
              ) : (
                bulkQuotes.map((q) => {
                  const draft = quoteDrafts[q.id] || {
                    status: q.status,
                    quotedAmount: q.quotedAmount !== undefined ? String(q.quotedAmount) : '',
                    adminNote: q.adminNote || '',
                  };
                  const cleanDigits = q.phone.replace(/\D/g, '');
                  const waPhone = cleanDigits.startsWith('0') ? `234${cleanDigits.slice(1)}` : cleanDigits;
                  return (
                    <article key={q.id} className="bg-white border border-[#E4E7E2] rounded-xl p-6 space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-mono text-sm font-semibold text-[#142018]">
                            {q.quoteNumber} · {q.contactName}
                            {q.organization ? ` (${q.organization})` : ''}
                          </p>
                          <p className="text-xs text-[#526056] mt-0.5 capitalize">
                            {q.buyerType} · {q.deliveryArea}
                            {q.preferredDate ? ` · Target: ${q.preferredDate}` : ''} · {q.phone} · {q.email}
                          </p>
                        </div>
                        <span className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide rounded-md bg-[#ECFDF3] text-[#14532D]">
                          {q.status}
                        </span>
                      </div>

                      <div className="bg-[#F8F9F7] border border-[#E4E7E2] rounded-lg p-3.5 text-xs text-[#142018] whitespace-pre-line">
                        {q.itemsSummary}
                        {q.notes ? <p className="mt-2 pt-2 border-t border-[#E4E7E2] text-[#526056]">Note: {q.notes}</p> : null}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-medium text-[#526056] mb-1">Status</label>
                          <select
                            value={draft.status}
                            onChange={(e) =>
                              setQuoteDrafts((prev) => ({
                                ...prev,
                                [q.id]: { ...draft, status: e.target.value as BulkQuoteStatus },
                              }))
                            }
                            className="w-full px-3 py-2 text-xs bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
                          >
                            <option value="new">New</option>
                            <option value="reviewing">Reviewing</option>
                            <option value="quoted">Quoted</option>
                            <option value="closed">Closed</option>
                          </select>
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-medium text-[#526056] mb-1">Quoted total (₦)</label>
                          <input
                            type="number"
                            min={0}
                            value={draft.quotedAmount}
                            onChange={(e) =>
                              setQuoteDrafts((prev) => ({
                                ...prev,
                                [q.id]: { ...draft, quotedAmount: e.target.value },
                              }))
                            }
                            placeholder="Optional"
                            className="w-full px-3 py-2 text-xs bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg tabular-nums"
                          />
                        </div>
                        <div className="sm:col-span-6">
                          <label className="block text-[11px] font-medium text-[#526056] mb-1">Internal / reply note</label>
                          <input
                            value={draft.adminNote}
                            onChange={(e) =>
                              setQuoteDrafts((prev) => ({
                                ...prev,
                                [q.id]: { ...draft, adminNote: e.target.value },
                              }))
                            }
                            placeholder="Pricing summary, delivery van fee, availability..."
                            className="w-full px-3 py-2 text-xs bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={async () => {
                            await adminUpdateBulkQuote(q.id, {
                              status: draft.status,
                              ...(draft.quotedAmount !== '' ? { quotedAmount: Number(draft.quotedAmount) } : {}),
                              adminNote: draft.adminNote,
                            });
                            setFeedback(`Updated quote ${q.quoteNumber}.`);
                            await loadWorkspace();
                          }}
                          className="px-4 py-2 text-xs font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D]"
                        >
                          Save quote update
                        </button>
                        {waPhone && (
                          <a
                            href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                              `Hello ${q.contactName}, regarding your ${settings.brandName} bulk quote (${q.quoteNumber})${draft.quotedAmount ? ` — our total quote is ${formatNaira(Number(draft.quotedAmount))}` : ''}. ${draft.adminNote}`,
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#14532D] bg-[#ECFDF3] border border-[#BBF7D0] rounded-lg hover:bg-[#DCFCE7]"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            Reply on WhatsApp
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          )}

          {tab === 'financials' && (
            <div className="mt-8 space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="font-display text-lg font-semibold text-[#142018]">Commission & transaction ledger</h2>
                <button
                  type="button"
                  onClick={() =>
                    void downloadTransactionsCsv(
                      transactions.map((t) => ({
                        reference: t.reference,
                        type: t.type,
                        sellerName: t.sellerName || t.sellerId,
                        amount: t.amount,
                        commissionAmount: t.commissionAmount || 0,
                        netAmount: t.netAmount || 0,
                        status: t.status,
                        date: formatDate(t.createdAt),
                      })),
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-white border border-[#D4DAD0] rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export CSV
                </button>
              </div>
              <div className="bg-white border border-[#E4E7E2] rounded-xl overflow-hidden overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F8F9F7] text-xs text-[#526056] text-left">
                    <tr>
                      <th className="px-5 py-3 font-medium">Reference</th>
                      <th className="px-5 py-3 font-medium">Type</th>
                      <th className="px-5 py-3 font-medium">Seller</th>
                      <th className="px-5 py-3 font-medium">Gross</th>
                      <th className="px-5 py-3 font-medium">Commission</th>
                      <th className="px-5 py-3 font-medium">Net</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEFE9]">
                    {transactions.length === 0 ? (
                      <tr><td colSpan={6} className="px-5 py-8 text-center text-[#526056]">No ledger entries recorded yet.</td></tr>
                    ) : (
                      transactions.map((tx) => (
                        <tr key={tx.id}>
                          <td className="px-5 py-3 font-mono text-xs">{tx.reference}</td>
                          <td className="px-5 py-3 capitalize">{tx.type}</td>
                          <td className="px-5 py-3 text-xs">{tx.sellerName || tx.sellerId}</td>
                          <td className="px-5 py-3 font-mono tabular-nums">{formatNaira(tx.amount)}</td>
                          <td className="px-5 py-3 font-mono tabular-nums text-[#B45309]">{formatNaira(tx.commissionAmount || 0)}</td>
                          <td className="px-5 py-3 font-mono tabular-nums text-[#166534]">{formatNaira(tx.netAmount || 0)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'payouts' && (
            <div className="mt-8 bg-white border border-[#E4E7E2] rounded-xl overflow-hidden overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F8F9F7] text-xs text-[#526056] text-left">
                  <tr>
                    <th className="px-5 py-3 font-medium">Seller</th>
                    <th className="px-5 py-3 font-medium">Amount</th>
                    <th className="px-5 py-3 font-medium">Account</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEFE9]">
                  {payouts.length === 0 ? (
                    <tr><td colSpan={5} className="px-5 py-8 text-center text-[#526056]">No seller payout requests yet.</td></tr>
                  ) : (
                    payouts.map((py) => (
                      <tr key={py.id}>
                        <td className="px-5 py-3 font-medium">{py.sellerName}</td>
                        <td className="px-5 py-3 font-mono tabular-nums">{formatNaira(py.amount)}</td>
                        <td className="px-5 py-3 text-xs text-[#526056]">{py.bankName} · {py.accountNumber}</td>
                        <td className="px-5 py-3"><StatusLabel status={py.status} /></td>
                        <td className="px-5 py-3 text-right space-x-2">
                          <button type="button" onClick={async () => { await adminUpdatePayoutStatus(py, 'completed', 'Settled via bank transfer'); await loadWorkspace(); }} className="text-xs font-medium text-[#166534] hover:underline">Mark paid</button>
                          <button type="button" onClick={async () => { await adminUpdatePayoutStatus(py, 'rejected', 'Declined after review'); await loadWorkspace(); }} className="text-xs font-medium text-[#B91C1C] hover:underline">Reject</button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'refunds' && (
            <div className="mt-8 space-y-3">
              {refunds.length === 0 ? (
                <p className="bg-white border border-[#E4E7E2] rounded-xl p-8 text-sm text-[#526056]">No refund requests.</p>
              ) : (
                refunds.map((r) => (
                  <div key={r.id} className="bg-white border border-[#E4E7E2] rounded-xl p-5 flex flex-wrap justify-between items-center gap-4">
                    <div>
                      <p className="font-mono text-sm font-semibold">{r.orderNumber} · {formatNaira(r.amount)}</p>
                      <p className="text-xs text-[#526056] mt-0.5">{r.reason}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusLabel status={r.status} />
                      <button type="button" onClick={async () => { await adminUpdateRefundStatus(r, 'processed', 'Refund processed by admin.'); await loadWorkspace(); }} className="text-xs font-medium text-[#166534] hover:underline">Approve & process</button>
                      <button type="button" onClick={async () => { await adminUpdateRefundStatus(r, 'rejected', 'Did not meet refund criteria.'); await loadWorkspace(); }} className="text-xs font-medium text-[#B91C1C] hover:underline">Reject</button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'settings' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const cleanedSettings: PlatformSettings = {
                  ...formSettings,
                  brandName: formSettings.brandName.trim(),
                  ...(formSettings.logoUrl?.trim() ? { logoUrl: formSettings.logoUrl.trim() } : {}),
                  tagline: formSettings.tagline.trim(),
                  supportEmail: formSettings.supportEmail.trim(),
                  supportPhone: formSettings.supportPhone.trim(),
                  commissionRate: Number(formSettings.commissionRate),
                  defaultDeliveryFee: Number(formSettings.defaultDeliveryFee),
                  freeDeliveryThreshold: Number(formSettings.freeDeliveryThreshold),
                  deliveryPolicy: formSettings.deliveryPolicy.trim(),
                  paystackMode: formSettings.paystackMode,
                  bankName: (formSettings.bankName || '').trim(),
                  accountName: (formSettings.accountName || '').trim(),
                  accountNumber: (formSettings.accountNumber || '').replace(/\s+/g, '').trim(),
                };
                try {
                  await savePlatformSettings({
                    brandName: cleanedSettings.brandName,
                    ...(cleanedSettings.logoUrl ? { logoUrl: cleanedSettings.logoUrl } : {}),
                    tagline: cleanedSettings.tagline,
                    supportEmail: cleanedSettings.supportEmail,
                    supportPhone: cleanedSettings.supportPhone,
                    commissionRate: cleanedSettings.commissionRate,
                    defaultDeliveryFee: cleanedSettings.defaultDeliveryFee,
                    freeDeliveryThreshold: cleanedSettings.freeDeliveryThreshold,
                    deliveryPolicy: cleanedSettings.deliveryPolicy,
                    paystackMode: cleanedSettings.paystackMode,
                    bankName: cleanedSettings.bankName,
                    accountName: cleanedSettings.accountName,
                    accountNumber: cleanedSettings.accountNumber,
                  });
                  onSettingsUpdated(cleanedSettings);
                  setFeedback('Platform settings, commission, and official bank details updated.');
                } catch {
                  setFeedback('Could not save settings. Please check your entries and try again.');
                }
              }}
              className="mt-8 max-w-2xl bg-white border border-[#E4E7E2] rounded-xl p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-semibold text-[#142018]">Marketplace & commission settings</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#526056] mb-1">Brand name</label>
                  <input value={formSettings.brandName} onChange={(e) => setFormSettings({ ...formSettings, brandName: e.target.value })} className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526056] mb-1">Commission percentage (%)</label>
                  <input type="number" min={0} max={50} step={0.5} value={formSettings.commissionRate} onChange={(e) => setFormSettings({ ...formSettings, commissionRate: Number(e.target.value) })} className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg tabular-nums" />
                </div>
              </div>
              <div className="space-y-3">
                <label className="block text-xs font-medium text-[#526056]">Brand logo URL</label>
                <div className="flex flex-wrap items-center gap-3">
                  {formSettings.logoUrl && (
                    <span className="w-10 h-10 rounded-lg overflow-hidden bg-[#14532D] border border-[#E4E7E2] shrink-0 block">
                      <img
                        src={formSettings.logoUrl}
                        alt="Brand logo preview"
                        referrerPolicy="no-referrer"
                        className={`w-full h-full ${formSettings.logoUrl.includes('foodmarket_logo_') ? 'object-cover scale-[1.24]' : 'object-contain'}`}
                      />
                    </span>
                  )}
                  <input
                    value={formSettings.logoUrl || ''}
                    onChange={(e) => setFormSettings({ ...formSettings, logoUrl: e.target.value })}
                    placeholder="/src/assets/images/foodmarket_logo_1797931956289.jpg"
                    className="flex-1 min-w-[200px] px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-[#F8F9F7] border border-[#E4E7E2] rounded-xl p-4">
                  <img
                    src="/foodmarkets-logo.png"
                    alt="FoodMarkets green basket logo (720×720 PNG)"
                    className="w-32 h-32 rounded-xl border border-[#D4DAD0] bg-[#0C4E28] shrink-0"
                  />
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-[#142018]">Google Business Profile Logo (720×720 PNG)</p>
                    <p className="text-xs text-[#526056] leading-relaxed">
                      Tap the button below to save it. If your browser blocks downloads inside the preview, simply <strong>long-press (phone)</strong> or <strong>right-click (computer)</strong> the green basket image and choose <strong>Save image</strong>.
                    </p>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const res = await fetch('/foodmarkets-logo.png');
                          if (!res.ok) throw new Error('Missing logo file');
                          const blob = await res.blob();
                          const blobUrl = URL.createObjectURL(blob);
                          const link = document.createElement('a');
                          link.href = blobUrl;
                          link.download = 'foodmarkets-logo.png';
                          document.body.appendChild(link);
                          link.click();
                          link.remove();
                          window.setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
                          setFeedback('Logo downloaded! If it did not start, right-click or long-press the green basket image to save it.');
                        } catch {
                          setFeedback('Could not auto-download here — please right-click or long-press the green basket image and choose Save image.');
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#166534] transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download logo (720×720 PNG)
                    </button>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#526056] mb-1">Default delivery fee (₦)</label>
                  <input type="number" min={0} value={formSettings.defaultDeliveryFee} onChange={(e) => setFormSettings({ ...formSettings, defaultDeliveryFee: Number(e.target.value) })} className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526056] mb-1">Free delivery threshold (₦)</label>
                  <input type="number" min={0} value={formSettings.freeDeliveryThreshold} onChange={(e) => setFormSettings({ ...formSettings, freeDeliveryThreshold: Number(e.target.value) })} className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg tabular-nums" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#526056] mb-1">Delivery policy</label>
                <textarea rows={3} value={formSettings.deliveryPolicy} onChange={(e) => setFormSettings({ ...formSettings, deliveryPolicy: e.target.value })} className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
              </div>

              <div className="pt-4 border-t border-[#ECEFE9] space-y-3">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#142018]">Official Bank Transfer Account</h3>
                  <p className="text-xs text-[#526056] mt-0.5">
                    Displayed to customers at checkout and on their order confirmation screen with one-tap copy buttons. Leave blank to ask customers to confirm on WhatsApp first.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#526056] mb-1">Bank name</label>
                    <input
                      list="fm-ng-banks"
                      maxLength={100}
                      value={formSettings.bankName || ''}
                      onChange={(e) => setFormSettings({ ...formSettings, bankName: e.target.value })}
                      placeholder="Select or type bank name"
                      className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
                    />
                    <datalist id="fm-ng-banks">
                      {NIGERIAN_BANKS.map((bank) => (
                        <option key={bank} value={bank} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#526056] mb-1">Account number</label>
                    <input
                      inputMode="numeric"
                      maxLength={20}
                      value={formSettings.accountNumber || ''}
                      onChange={(e) => setFormSettings({ ...formSettings, accountNumber: e.target.value.replace(/[^\d]/g, '') })}
                      placeholder="10-digit NUBAN account number"
                      className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg font-mono tabular-nums"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#526056] mb-1">Account name</label>
                    <input
                      maxLength={120}
                      value={formSettings.accountName || ''}
                      onChange={(e) => setFormSettings({ ...formSettings, accountName: e.target.value })}
                      placeholder="Official business account holder name"
                      className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
                    />
                  </div>
                </div>
              </div>

              <div className="p-4 bg-[#F8F9F7] rounded-lg text-xs text-[#526056] leading-relaxed">
                <strong>Paystack Server Credentials:</strong> Set <code className="font-mono">PAYSTACK_SECRET_KEY</code> and <code className="font-mono">PAYSTACK_WEBHOOK_SECRET</code> in your server environment Secrets panel. Webhook endpoint: <code className="font-mono">/api/webhooks/paystack</code>.
              </div>
              <button type="submit" className="px-5 py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532D]">
                Save settings
              </button>
            </form>
          )}

          {tab === 'market-prices' && (
            <MarketPricesEditor
              marketPrices={marketPrices}
              onFeedback={setFeedback}
              onPricesUpdated={async () => {
                const updated = await listMarketPrices();
                setMarketPrices(updated);
                await onCatalogUpdated();
              }}
            />
          )}

          {tab === 'audit' && (
            <div className="mt-8 bg-white border border-[#E4E7E2] rounded-xl divide-y divide-[#ECEFE9]">
              {auditLogs.length === 0 ? (
                <p className="p-8 text-sm text-[#526056]">No audit events logged yet.</p>
              ) : (
                auditLogs.map((log) => (
                  <div key={log.id} className="px-5 py-3.5 flex flex-wrap justify-between gap-2 text-xs">
                    <div>
                      <span className="font-mono font-semibold text-[#142018]">{log.action}</span>
                      <span className="text-[#526056]"> · {log.summary}</span>
                    </div>
                    <span className="text-[#6B776F]">{log.actorEmail} · {formatDate(log.createdAt)}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}
      {chatSub && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col">
            <div className="px-5 py-4 border-b border-[#E4E7E2] flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-[#142018]">Dispute thread · {chatSub.sellerName}</p>
                <p className="text-xs text-[#526056] font-mono">{chatSub.orderNumber}</p>
              </div>
              <button type="button" onClick={() => setChatSub(null)}><X className="w-5 h-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {chatMessages.length === 0 ? (
                <p className="text-xs text-[#526056] text-center py-8">No messages yet between buyer and vendor.</p>
              ) : (
                chatMessages.map((m) => (
                  <div
                    key={m.id}
                    className={`p-3 rounded-xl text-sm max-w-[85%] ${
                      m.senderRole === 'admin' ? 'ml-auto bg-[#166534] text-white' : 'bg-[#F2F4F0] text-[#142018]'
                    }`}
                  >
                    <p className="text-[11px] opacity-80 mb-0.5">{m.senderName} ({m.senderRole})</p>
                    <p>{m.body}</p>
                  </div>
                ))
              )}
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!chatBody.trim()) return;
                await sendOrderMessage({
                  subOrderId: chatSub.id,
                  customerId: chatSub.customerId,
                  sellerId: chatSub.sellerId,
                  senderId: adminUser.uid,
                  senderName: 'FoodMarkets Support',
                  senderRole: 'admin',
                  body: chatBody,
                });
                setChatBody('');
                setChatMessages(await listOrderMessages(chatSub.id));
              }}
              className="p-4 border-t border-[#E4E7E2] flex gap-2"
            >
              <input value={chatBody} onChange={(e) => setChatBody(e.target.value)} placeholder="Reply as administrator..." className="flex-1 px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg" />
              <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-[#166534] rounded-lg">Send</button>
            </form>
          </div>
        </div>
      )}
      {editingProduct && (
        <AdminProductEditModal
          product={editingProduct}
          categories={categories}
          onClose={() => setEditingProduct(null)}
          onSave={async (updated) => {
            await adminSaveProduct(updated);
            setFeedback(`Saved changes to ${updated.name} (${formatNaira(updated.price)}).`);
            await loadWorkspace();
            await onCatalogUpdated();
          }}
        />
      )}
      {(editingSeller || creatingSeller) && (
        <AdminSellerEditModal
          seller={editingSeller}
          adminOwnerId={adminUser.uid}
          onClose={() => {
            setEditingSeller(null);
            setCreatingSeller(false);
          }}
          onSave={async (updated, syncProductNames, isCreate) => {
            await adminSaveSeller(updated, syncProductNames);
            setFeedback(
              isCreate
                ? `Added new vendor ${updated.businessName} (${updated.status}).`
                : `Saved changes to ${updated.businessName}${syncProductNames ? ' and synced product vendor names.' : '.'}`,
            );
            await loadWorkspace();
            await onCatalogUpdated();
          }}
        />
      )}
      {proofModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={`Transfer receipt for ${proofModal.order.orderNumber}`}
        >
          <div className="w-full max-w-lg bg-white rounded-2xl border border-[#E4E7E2] shadow-xl overflow-hidden my-auto">
            <div className="flex items-center justify-between px-6 py-4 bg-[#F8F9F7] border-b border-[#E4E7E2]">
              <div>
                <h3 className="font-display text-base font-bold text-[#142018]">
                  Transfer Receipt · {proofModal.order.orderNumber}
                </h3>
                <p className="text-xs text-[#526056] tabular-nums">
                  Expected amount: {formatNaira(proofModal.order.total)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProofModal(null)}
                aria-label="Close receipt review"
                className="p-1.5 text-[#526056] hover:text-[#142018]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {proofModal.loading ? (
                <p className="text-sm text-[#526056] py-8 text-center">Loading receipt image...</p>
              ) : !proofModal.proof ? (
                <p className="text-sm text-[#526056] py-6 text-center">
                  No receipt image found for this order.
                </p>
              ) : (
                <>
                  <div className="bg-[#F8F9F7] border border-[#E4E7E2] rounded-xl p-2 max-h-[380px] overflow-auto">
                    <img
                      src={proofModal.proof.imageDataUrl}
                      alt={`Transfer receipt uploaded for ${proofModal.order.orderNumber}`}
                      className="w-full h-auto rounded-lg object-contain"
                    />
                  </div>
                  <dl className="grid grid-cols-2 gap-2 text-xs bg-[#F8F9F7] border border-[#E4E7E2] rounded-lg p-3">
                    <div>
                      <dt className="text-[#6B776F]">Sender</dt>
                      <dd className="font-medium text-[#142018]">{proofModal.proof.senderName || proofModal.order.senderName || 'Not provided'}</dd>
                    </div>
                    <div>
                      <dt className="text-[#6B776F]">Bank</dt>
                      <dd className="font-medium text-[#142018]">{proofModal.proof.senderBank || proofModal.order.senderBank || 'Not provided'}</dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[#6B776F]">Transfer ref</dt>
                      <dd className="font-mono font-medium text-[#142018]">{proofModal.proof.transferRef || proofModal.order.transferRef || proofModal.order.paymentReference}</dd>
                    </div>
                  </dl>

                  {proofModal.order.paymentStatus !== 'paid' && (
                    <div className="space-y-3 pt-2 border-t border-[#ECEFE9]">
                      <input
                        value={proofModal.rejectReason}
                        onChange={(e) =>
                          setProofModal((prev) => (prev ? { ...prev, rejectReason: e.target.value } : null))
                        }
                        placeholder="Optional reason if rejecting (e.g. amount mismatch, blurry screenshot)..."
                        className="w-full px-3 py-2 text-xs bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
                      />
                      <div className="flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          onClick={async () => {
                            const subs = subOrders.filter((s) => s.orderId === proofModal.order.id);
                            await adminConfirmPaymentAndRecordCommission(proofModal.order, subs);
                            setFeedback(`Approved receipt and confirmed payment for ${proofModal.order.orderNumber}.`);
                            setProofModal(null);
                            await loadWorkspace();
                          }}
                          className="flex-1 py-2.5 px-4 text-xs font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D]"
                        >
                          Approve &amp; mark paid
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminRejectPaymentProof(proofModal.order, proofModal.rejectReason);
                            setFeedback(`Rejected receipt for ${proofModal.order.orderNumber} and notified customer.`);
                            setProofModal(null);
                            await loadWorkspace();
                          }}
                          className="py-2.5 px-4 text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg hover:bg-[#FEE2E2]"
                        >
                          Reject &amp; request re-upload
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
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
