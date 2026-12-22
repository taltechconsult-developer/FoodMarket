import React, { useState } from 'react';
import { Package, Star } from 'lucide-react';
import { formatNaira, isSafeUrl } from '../lib/constants.ts';
import type { Product } from '../types/marketplace.ts';

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !isSafeUrl(src)) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F0F4F0] to-[#E4EBE4] text-[#526056] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Package className="w-7 h-7 text-[#166534]/50 mb-2" />
        {fallbackTitle && (
          <span className="text-xs font-medium text-center px-3 line-clamp-1">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function StatusLabel({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const map: Record<string, { label: string; color: string }> = {
    approved: { label: 'Approved', color: 'text-[#166534]' },
    completed: { label: 'Completed', color: 'text-[#166534]' },
    delivered: { label: 'Delivered', color: 'text-[#166534]' },
    paid: { label: 'Paid', color: 'text-[#166534]' },
    confirmed: { label: 'Confirmed', color: 'text-[#166534]' },
    processed: { label: 'Processed', color: 'text-[#166534]' },
    accepted: { label: 'Accepted', color: 'text-[#166534]' },
    pending: { label: 'Pending', color: 'text-[#B45309]' },
    preparing: { label: 'Preparing', color: 'text-[#B45309]' },
    ready: { label: 'Ready for delivery', color: 'text-[#0F766E]' },
    dispatched: { label: 'Dispatched', color: 'text-[#1D4ED8]' },
    processing: { label: 'Processing', color: 'text-[#B45309]' },
    rejected: { label: 'Rejected', color: 'text-[#B91C1C]' },
    cancelled: { label: 'Cancelled', color: 'text-[#B91C1C]' },
    suspended: { label: 'Suspended', color: 'text-[#B91C1C]' },
    failed: { label: 'Failed', color: 'text-[#B91C1C]' },
    refunded: { label: 'Refunded', color: 'text-[#6D28D9]' },
    disputed: { label: 'Disputed', color: 'text-[#B91C1C]' },
    unavailable: { label: 'Unavailable', color: 'text-[#526056]' },
  };
  const info = map[normalized] || {
    label: status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, ' '),
    color: 'text-[#526056]',
  };
  return <span className={`text-xs font-semibold whitespace-nowrap ${info.color}`}>{info.label}</span>;
}

export function ProductCard({
  product,
  onOpen,
  onAddToCart,
}: {
  product: Product;
  onOpen: (productId: string) => void;
  onAddToCart: (product: Product) => void;
}) {
  const outOfStock = product.stock <= 0 || product.status === 'unavailable';

  return (
    <article className="group flex flex-col bg-white border border-[#E4E7E2] rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#CFD6CB]">
      <button
        type="button"
        onClick={() => onOpen(product.id)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#F1F3EF] text-left focus-visible:outline-2 focus-visible:outline-[#166534]"
      >
        <SafeImage
          src={product.imageUrl}
          alt={product.name}
          fallbackTitle={product.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </button>

      <div className="flex flex-col flex-1 p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-[#526056] mb-1.5">
          <span className="truncate">{product.categoryName}</span>
          <span className="flex items-center gap-1 shrink-0 tabular-nums">
            <Star className="w-3.5 h-3.5 fill-[#EA580C] text-[#EA580C]" />
            {product.rating.toFixed(1)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onOpen(product.id)}
          className="text-left focus-visible:outline-2 focus-visible:outline-[#166534]"
        >
          <h3 className="font-display text-base font-semibold text-[#142018] leading-snug line-clamp-1 group-hover:text-[#166534] transition-colors">
            {product.name}
          </h3>
        </button>

        <p className="text-xs text-[#526056] mt-1 truncate">
          {product.unit} · {product.sellerName}
        </p>

        <div className="mt-auto pt-4 flex items-center justify-between gap-3 border-t border-[#F0F2EE] mt-4">
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="font-mono text-sm font-semibold text-[#142018] tabular-nums">
              {formatNaira(product.price)}
            </span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="font-mono text-xs text-[#7B877E] line-through tabular-nums hidden sm:inline">
                {formatNaira(product.compareAtPrice)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => onAddToCart(product)}
            className="px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 bg-[#166534] text-white hover:bg-[#14532D] disabled:bg-[#E4E7E2] disabled:text-[#7B877E] disabled:cursor-not-allowed"
          >
            {outOfStock ? 'Sold out' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  );
}

export function KpiMetric({
  label,
  value,
  subtext,
  accent,
}: {
  label: string;
  value: string;
  subtext?: string;
  accent?: 'green' | 'orange';
}) {
  return (
    <div className="bg-white border border-[#E4E7E2] rounded-xl p-5">
      <p className="text-xs font-medium text-[#526056] mb-1.5">{label}</p>
      <p
        className={`font-display text-2xl font-semibold tabular-nums tracking-tight ${
          accent === 'green'
            ? 'text-[#166534]'
            : accent === 'orange'
              ? 'text-[#EA580C]'
              : 'text-[#142018]'
        }`}
      >
        {value}
      </p>
      {subtext && <p className="text-xs text-[#6B776F] mt-1">{subtext}</p>}
    </div>
  );
}
