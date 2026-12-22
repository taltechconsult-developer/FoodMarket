import React, { useEffect, useState } from 'react';
import { ArrowLeft, Minus, Plus, Star, Store } from 'lucide-react';
import { formatDate, formatNaira } from '../lib/constants.ts';
import { listProductReviews, submitProductReview } from '../lib/marketplaceService.ts';
import type { AppRoute, Product, Review, SellerProfile, UserProfile } from '../types/marketplace.ts';
import { SafeImage } from '../components/UiPrimitives.tsx';

interface ProductDetailPageProps {
  product: Product;
  seller?: SellerProfile;
  userProfile: UserProfile | null;
  customerOrderIds: string[];
  onNavigate: (route: AppRoute) => void;
  onAddToCart: (product: Product, quantity: number) => void;
}

export function ProductDetailPage({
  product,
  seller,
  userProfile,
  customerOrderIds,
  onNavigate,
  onAddToCart,
}: ProductDetailPageProps) {
  const [qty, setQty] = useState(Math.max(1, product.minOrderQty || 1));
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewOrderId, setReviewOrderId] = useState(customerOrderIds[0] || '');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewMessage, setReviewMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    void listProductReviews(product.id).then(setReviews);
  }, [product.id]);

  useEffect(() => {
    if (!reviewOrderId && customerOrderIds.length > 0) {
      setReviewOrderId(customerOrderIds[0]);
    }
  }, [customerOrderIds, reviewOrderId]);

  const outOfStock = product.stock <= 0 || product.status === 'unavailable';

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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <button
        type="button"
        onClick={() => onNavigate({ page: 'shop' })}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#526056] hover:text-[#166534] mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to shop
      </button>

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

          <div className="flex items-center gap-3 mt-3 text-sm">
            <span className="inline-flex items-center gap-1 text-[#142018] font-medium tabular-nums">
              <Star className="w-4 h-4 fill-[#EA580C] text-[#EA580C]" />
              {product.rating.toFixed(1)}
            </span>
            <span className="text-[#8A968D]">·</span>
            <span className="text-[#526056] tabular-nums">
              {product.reviewCount + reviews.length} reviews
            </span>
            <span className="text-[#8A968D]">·</span>
            <span className={outOfStock ? 'text-[#B91C1C] font-medium' : 'text-[#166534] font-medium'}>
              {outOfStock ? 'Out of stock' : `${product.stock} in stock`}
            </span>
          </div>

          <div className="mt-6 flex items-baseline gap-3">
            <span className="font-mono text-3xl font-semibold text-[#142018] tabular-nums">
              {formatNaira(product.price)}
            </span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="font-mono text-sm text-[#7B877E] line-through tabular-nums">
                {formatNaira(product.compareAtPrice)}
              </span>
            )}
          </div>
          <p className="text-xs text-[#526056] mt-1">
            Unit weight / measure: <strong className="text-[#142018]">{product.unit}</strong>
            {product.minOrderQty > 1 ? ` · Min order ${product.minOrderQty}` : ''}
          </p>

          <p className="text-sm text-[#3F4D43] leading-relaxed mt-6 border-t border-[#ECEFE9] pt-5">
            {product.description}
          </p>

          <div className="mt-6 flex items-center gap-4">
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
              className="flex-1 py-3 px-6 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] transition-colors disabled:bg-[#E4E7E2] disabled:text-[#7B877E] tabular-nums"
            >
              {outOfStock ? 'Out of stock' : `Add to cart · ${formatNaira(product.price * qty)}`}
            </button>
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
                        <Star key={idx} className="w-3.5 h-3.5 fill-[#EA580C] text-[#EA580C]" />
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
                  Reviews are reserved for customers with a completed order on FoodMarket.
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
    </div>
  );
}
