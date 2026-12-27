import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronRight, Copy, Heart, MessageCircle, Minus, Plus, ShieldCheck, Star, Store, Truck } from 'lucide-react';
import { formatDate, formatNaira, getEffectiveUnitPrice } from '../lib/constants.ts';
import { listProductReviews, submitProductReview } from '../lib/marketplaceService.ts';
import type { AppRoute, Product, Review, SellerProfile, UserProfile } from '../types/marketplace.ts';
import { ProductCard, SafeImage } from '../components/UiPrimitives.tsx';

interface ProductDetailPageProps {
  product: Product;
  allProducts: Product[];
  seller?: SellerProfile;
  userProfile: UserProfile | null;
  customerOrderIds: string[];
  wishlistIds: string[];
  cartQtyMap: Record<string, number>;
  isSaved: boolean;
  onToggleSave: (productId: string) => void;
  onNavigate: (route: AppRoute) => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onUpdateQty: (productId: string, qty: number) => void;
}

export function ProductDetailPage({
  product,
  allProducts,
  seller,
  userProfile,
  customerOrderIds,
  wishlistIds,
  cartQtyMap,
  isSaved,
  onToggleSave,
  onNavigate,
  onAddToCart,
  onUpdateQty,
}: ProductDetailPageProps) {
  const [qty, setQty] = useState(Math.max(1, product.minOrderQty || 1));
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewOrderId, setReviewOrderId] = useState(customerOrderIds[0] || '');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewMessage, setReviewMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const shareUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/product/${encodeURIComponent(product.id)}`
    : '';
  const whatsappShareHref = `https://wa.me/?text=${encodeURIComponent(
    `${product.name} (${product.unit}) — ${formatNaira(product.price)} on FoodMarkets:\n${shareUrl}`,
  )}`;

  const handleCopyLink = () => {
    if (!shareUrl) return;
    void navigator.clipboard?.writeText(shareUrl).then(() => {
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 1800);
    });
  };

  // Reset selected quantity cleanly whenever navigating between products.
  useEffect(() => {
    setQty(Math.max(1, product.minOrderQty || 1));
    setComment('');
    setReviewMessage(null);
    void listProductReviews(product.id).then(setReviews);
  }, [product.id, product.minOrderQty]);

  useEffect(() => {
    if (!reviewOrderId && customerOrderIds.length > 0) {
      setReviewOrderId(customerOrderIds[0]);
    }
  }, [customerOrderIds, reviewOrderId]);

  const relatedProducts = useMemo(() => {
    return allProducts
      .filter((p) => p.id !== product.id && (p.categoryId === product.categoryId || p.sellerId === product.sellerId))
      .slice(0, 3);
  }, [allProducts, product.id, product.categoryId, product.sellerId]);

  const outOfStock = product.stock <= 0 || product.status === 'unavailable';
  const unitPrice = getEffectiveUnitPrice(product, qty);
  const bulkSavingsPct =
    product.bulkMinQty && product.bulkPrice && product.bulkPrice < product.price
      ? Math.round(((product.price - product.bulkPrice) / product.price) * 100)
      : 0;

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile || !reviewOrderId || comment.trim().length < 3) return;
    setSubmitting(true);
    setReviewMessage(null);
    try {
      await submitProductReview({
        productId: product.id,
        sellerId: product.sellerId,
        orderId: reviewOrderId,
        customerId: userProfile.uid,
        customerName: userProfile.fullName,
        rating,
        comment,
      });
      setComment('');
      setReviewMessage({ type: 'ok', text: 'Thank you. Your verified review has been published.' });
      const updated = await listProductReviews(product.id);
      setReviews(updated);
    } catch {
      setReviewMessage({ type: 'err', text: 'Could not save review right now. Confirm your order belongs to your account.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28 lg:pb-12">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#6B776F] mb-6 overflow-x-auto whitespace-nowrap">
        <button type="button" onClick={() => onNavigate({ page: 'home' })} className="hover:text-[#166534]">
          Home
        </button>
        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        <button
          type="button"
          onClick={() => onNavigate({ page: 'shop', category: product.categoryId })}
          className="hover:text-[#166534]"
        >
          {product.categoryName}
        </button>
        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        <span className="text-[#142018] font-medium truncate">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 lg:sticky lg:top-24">
          <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden bg-[#F1F3EF] border border-[#E4E7E2]">
            <SafeImage
              src={product.imageUrl}
              alt={product.name}
              fallbackTitle={product.name}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-[#E4E7E2] rounded-2xl p-6 sm:p-8">
          <p className="text-xs text-[#526056] mb-2">
            {product.categoryName} · {product.location}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#142018] leading-tight">
            {product.name}
          </h1>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-3 text-sm">
            <span className="inline-flex items-center gap-1 text-[#142018] font-medium tabular-nums">
              <Star className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B]" />
              {product.rating.toFixed(1)}
            </span>
            <span className="text-[#8A968D]" aria-hidden="true">·</span>
            <span className="text-[#526056] tabular-nums">
              {product.reviewCount + reviews.length} reviews
            </span>
            <span className="text-[#8A968D]" aria-hidden="true">·</span>
            <span className={outOfStock ? 'text-[#B91C1C] font-medium' : 'text-[#166534] font-medium'}>
              {outOfStock ? 'Out of stock' : `${product.stock} in stock`}
            </span>
          </div>

          <div className="mt-6 flex items-baseline gap-3">
            <span className="font-mono text-3xl font-semibold text-[#142018] tabular-nums">
              {formatNaira(unitPrice)}
            </span>
            {product.compareAtPrice && product.compareAtPrice > unitPrice && (
              <span className="font-mono text-sm text-[#7B877E] line-through tabular-nums">
                {formatNaira(product.compareAtPrice)}
              </span>
            )}
          </div>
          <p className="text-xs text-[#526056] mt-1">
            Unit weight / measure: <strong className="text-[#142018]">{product.unit}</strong>
            {product.minOrderQty > 1 ? ` · Min order ${product.minOrderQty}` : ''}
          </p>

          {/* Interactive Wholesale Tier Selector */}
          {product.bulkMinQty && product.bulkPrice && (
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setQty(Math.max(1, product.minOrderQty || 1))}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  qty < product.bulkMinQty
                    ? 'border-[#166534] bg-[#ECFDF3]/60'
                    : 'border-[#E4E7E2] hover:border-[#CFD6CB]'
                }`}
              >
                <p className="text-[11px] text-[#526056]">Single rate (1–{product.bulkMinQty - 1})</p>
                <p className="font-mono text-sm font-semibold text-[#142018] mt-0.5 tabular-nums">
                  {formatNaira(product.price)}
                </p>
              </button>
              <button
                type="button"
                disabled={product.stock < product.bulkMinQty}
                onClick={() => setQty(Math.min(product.stock, product.bulkMinQty!))}
                className={`p-3 rounded-xl border text-left transition-colors disabled:opacity-50 ${
                  qty >= product.bulkMinQty
                    ? 'border-[#166534] bg-[#ECFDF3]/60'
                    : 'border-[#E4E7E2] hover:border-[#CFD6CB]'
                }`}
              >
                <p className="text-[11px] text-[#166534] font-medium">
                  Wholesale ({product.bulkMinQty}+){bulkSavingsPct > 0 ? ` · -${bulkSavingsPct}%` : ''}
                </p>
                <p className="font-mono text-sm font-semibold text-[#142018] mt-0.5 tabular-nums">
                  {formatNaira(product.bulkPrice)}
                </p>
              </button>
            </div>
          )}

          <div className="mt-6 border-t border-[#ECEFE9] pt-5">
            <h2 className="text-sm font-semibold text-[#142018] mb-2">
              What this product contains
            </h2>
            <p className="text-sm text-[#3F4D43] leading-relaxed">
              {product.description}
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-xs bg-[#F8F9F7] border border-[#E4E7E2] rounded-xl p-3.5">
              <div>
                <dt className="text-[#6B776F]">Weight / measure</dt>
                <dd className="font-medium text-[#142018] mt-0.5">{product.unit}</dd>
              </div>
              <div>
                <dt className="text-[#6B776F]">Sourced from</dt>
                <dd className="font-medium text-[#142018] mt-0.5">{product.location}</dd>
              </div>
              <div>
                <dt className="text-[#6B776F]">Category</dt>
                <dd className="font-medium text-[#142018] mt-0.5 truncate">{product.categoryName}</dd>
              </div>
              <div>
                <dt className="text-[#6B776F]">Minimum order</dt>
                <dd className="font-medium text-[#142018] mt-0.5 tabular-nums">{product.minOrderQty || 1} unit{(product.minOrderQty || 1) > 1 ? 's' : ''}</dd>
              </div>
            </dl>
          </div>

          <div className="mt-6 flex items-center gap-3">
            <div className="inline-flex items-center border border-[#D4DAD0] rounded-lg">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => Math.max(product.minOrderQty || 1, q - 1))}
                className="p-2.5 text-[#142018] hover:bg-[#F2F4F0] rounded-l-lg"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-4 text-sm font-semibold tabular-nums">{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                className="p-2.5 text-[#142018] hover:bg-[#F2F4F0] rounded-r-lg"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => onAddToCart(product, qty)}
              className="flex-1 py-3 px-4 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] transition-colors disabled:bg-[#E4E7E2] disabled:text-[#7B877E] tabular-nums whitespace-nowrap"
            >
              {outOfStock ? 'Out of stock' : `Add · ${formatNaira(unitPrice * qty)}`}
            </button>

            <button
              type="button"
              aria-label={isSaved ? 'Remove from saved items' : 'Save item'}
              onClick={() => onToggleSave(product.id)}
              className="p-3 border border-[#D4DAD0] rounded-lg hover:border-[#166534] transition-colors"
            >
              <Heart className={`w-4 h-4 ${isSaved ? 'fill-[#166534] text-[#166534]' : 'text-[#526056]'}`} />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <a
              href={whatsappShareHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#166534] bg-[#ECFDF3] border border-[#BBF7D0] rounded-lg hover:bg-[#DCFCE7] transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              Share on WhatsApp
            </a>
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#526056] bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg hover:border-[#166534] hover:text-[#166534] transition-colors"
            >
              {linkCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#166534]" />
                  Link copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy link
                </>
              )}
            </button>
          </div>

          <div className="mt-5 space-y-2 text-xs text-[#526056]">
            <p className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#166534] shrink-0" />
              Same-day or next-day Lagos dispatch with 4-digit drop-off confirmation PIN.
            </p>
            <p className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#166534] shrink-0" />
              Direct Bank Transfer or Paystack-protected checkout — order confirmed before dispatch.
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-[#ECEFE9]">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'vendor', sellerId: product.sellerId })}
              className="w-full flex items-center justify-between gap-3 text-left group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-[#ECFDF3] text-[#166534] flex items-center justify-center shrink-0">
                  <Store className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#142018] group-hover:text-[#166534] truncate">
                    {seller?.businessName || product.sellerName}
                  </p>
                  <p className="text-xs text-[#526056] truncate">
                    {seller ? `${seller.city}, ${seller.state} · Delivery ${formatNaira(seller.deliveryFee)}` : product.location}
                  </p>
                </div>
              </div>
              <span className="text-xs font-medium text-[#166534] whitespace-nowrap shrink-0">
                View store
              </span>
            </button>
            {seller?.deliveryPolicy && (
              <p className="text-xs text-[#526056] mt-3 leading-relaxed">{seller.deliveryPolicy}</p>
            )}
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section className="mt-16 pt-12 border-t border-[#E4E7E2]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl font-semibold text-[#142018] mb-5">
              Verified customer reviews
            </h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-[#526056] bg-white border border-[#E4E7E2] rounded-xl p-6">
                No written reviews yet for this product. Customers who have placed an order can share their feedback here.
              </p>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <article key={rev.id} className="bg-white border border-[#E4E7E2] rounded-xl p-5">
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <p className="text-sm font-semibold text-[#142018]">{rev.customerName}</p>
                      <span className="text-xs text-[#6B776F]">{formatDate(rev.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-0.5 mb-2">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                      ))}
                    </div>
                    <p className="text-sm text-[#3F4D43] leading-relaxed">{rev.comment}</p>
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white border border-[#E4E7E2] rounded-xl p-6">
              <h3 className="font-display text-lg font-semibold text-[#142018] mb-2">
                Write a verified review
              </h3>
              {!userProfile ? (
                <p className="text-sm text-[#526056]">
                  Sign in with an account that has purchased this product to submit a review.
                </p>
              ) : customerOrderIds.length === 0 ? (
                <p className="text-sm text-[#526056]">
                  Reviews are reserved for customers with a completed order on FoodMarkets.
                </p>
              ) : (
                <form onSubmit={handleReviewSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[#526056] mb-1">Order reference</label>
                    <select
                      value={reviewOrderId}
                      onChange={(e) => setReviewOrderId(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
                    >
                      {customerOrderIds.map((oid) => (
                        <option key={oid} value={oid}>Order {oid.slice(0, 8).toUpperCase()}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#526056] mb-1">Rating</label>
                    <select
                      value={rating}
                      onChange={(e) => setRating(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
                    >
                      <option value={5}>5 — Excellent</option>
                      <option value={4}>4 — Good</option>
                      <option value={3}>3 — Average</option>
                      <option value={2}>2 — Poor</option>
                      <option value={1}>1 — Very poor</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#526056] mb-1">Review</label>
                    <textarea
                      required
                      rows={3}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Share quality, weight accuracy, and delivery experience..."
                      className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
                    />
                  </div>
                  {reviewMessage && (
                    <p className={`text-xs ${reviewMessage.type === 'ok' ? 'text-[#166534]' : 'text-[#B91C1C]'}`}>
                      {reviewMessage.text}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532D] disabled:opacity-60"
                  >
                    {submitting ? 'Submitting...' : 'Submit review'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#E4E7E2]">
          <div className="flex items-end justify-between gap-4 mb-6">
            <h2 className="font-display text-2xl font-semibold text-[#142018]">
              More from this aisle
            </h2>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'shop', category: product.categoryId })}
              className="text-sm font-medium text-[#166534] hover:underline whitespace-nowrap shrink-0"
            >
              View category
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedProducts.map((rel) => (
              <ProductCard
                key={rel.id}
                product={rel}
                isSaved={wishlistIds.includes(rel.id)}
                cartQty={cartQtyMap[rel.id] || 0}
                onToggleSave={onToggleSave}
                onUpdateQty={onUpdateQty}
                onOpen={(productId) => onNavigate({ page: 'product', productId })}
                onAddToCart={(p) => onAddToCart(p, 1)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Compact Sticky Mobile Purchase Bar */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E4E7E2] px-4 py-3 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] text-[#526056] truncate">{qty} × {product.unit}</p>
          <p className="font-mono text-base font-semibold text-[#142018] tabular-nums">
            {formatNaira(unitPrice * qty)}
          </p>
        </div>
        <button
          type="button"
          disabled={outOfStock}
          onClick={() => onAddToCart(product, qty)}
          className="px-6 py-2.5 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] disabled:bg-[#E4E7E2] disabled:text-[#7B877E] whitespace-nowrap shrink-0"
        >
          {outOfStock ? 'Sold out' : 'Add to cart'}
        </button>
      </div>
    </div>
  );
}
