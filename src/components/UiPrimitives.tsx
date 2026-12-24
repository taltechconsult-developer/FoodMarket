import React, { useEffect, useState } from 'react';
import { Heart, Minus, Package, Plus, Star } from 'lucide-react';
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
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [src]);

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
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
      className={`${className} transition-[opacity,transform] duration-500 ease-out ${loaded ? 'opacity-100' : 'opacity-0'}`}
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
  isSaved,
  onToggleSave,
  cartQty = 0,
  onUpdateQty,
}: {
  product: Product;
  onOpen: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  isSaved?: boolean;
  onToggleSave?: (productId: string) => void;
  cartQty?: number;
  onUpdateQty?: (productId: string, qty: number) => void;
}) {
  const outOfStock = product.stock <= 0 || product.status === 'unavailable';
  const discountPct =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : 0;

  return (
    <article className="group flex flex-col bg-white border border-[#E4E7E2] rounded-xl overflow-hidden transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-[var(--shadow-card)] hover:border-[#CFD6CB]">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F1F3EF]">
        <button
          type="button"
          onClick={() => onOpen(product.id)}
          className="w-full h-full block text-left"
        >
          <SafeImage
            src={product.imageUrl}
            alt={product.name}
            fallbackTitle={product.name}
            className="w-full h-full object-cover group-hover:scale-[1.045]"
          />
        </button>

        {discountPct > 0 && !outOfStock && (
          <span className="absolute bottom-3 left-3 px-2 py-0.5 text-[11px] font-semibold text-white bg-[#142018]/80 backdrop-blur-[2px] rounded-md tabular-nums">
            Save {discountPct}%
          </span>
        )}

        {onToggleSave && (
          <button
            type="button"
            aria-label={isSaved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
            onClick={() => onToggleSave(product.id)}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/95 border border-[#E4E7E2]/80 text-[#142018] hover:border-[#166534] hover:scale-105 active:scale-90 flex items-center justify-center transition-all duration-150"
          >
            <Heart
              className={`w-4 h-4 transition-transform duration-150 ${isSaved ? 'fill-[#166534] text-[#166534] scale-110' : 'text-[#526056]'}`}
            />
          </button>
        )}
      </div>

      <div className="flex flex-col flex-1 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-[#6B776F] mb-1.5">
          <span className="truncate">{product.categoryName}</span>
          <span className="flex items-center gap-1 shrink-0 tabular-nums text-[#142018] font-medium">
            <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
            {product.rating.toFixed(1)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onOpen(product.id)}
          className="text-left"
        >
          <h3 className="font-display text-base font-semibold text-[#142018] leading-snug line-clamp-1 group-hover:text-[#166534] transition-colors">
            {product.name}
          </h3>
        </button>

        <p className="text-xs text-[#526056] mt-1 truncate">
          {product.unit} · {product.sellerName}
        </p>

        <p className="text-xs text-[#6B776F] leading-relaxed mt-2 line-clamp-2 min-h-[2.45rem]">
          {product.description}
        </p>

        {product.bulkMinQty && product.bulkPrice ? (
          <p className="text-[11px] text-[#166534] mt-1.5 truncate tabular-nums">
            Wholesale: {formatNaira(product.bulkPrice)} on {product.bulkMinQty}+ units
          </p>
        ) : (
          <div className="h-[18px] mt-1.5" aria-hidden="true" />
        )}

        <div className="mt-auto pt-3.5 flex items-center justify-between gap-3 border-t border-[#F0F2EE]">
          <div className="flex flex-col min-w-0">
            <span className="font-mono text-[15px] font-semibold text-[#142018] tabular-nums leading-tight">
              {formatNaira(product.price)}
            </span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="font-mono text-[11px] text-[#7B877E] line-through tabular-nums leading-tight mt-0.5">
                {formatNaira(product.compareAtPrice)}
              </span>
            )}
          </div>

          {cartQty > 0 && onUpdateQty && !outOfStock ? (
            <div className="inline-flex items-center border border-[#166534] rounded-lg bg-[#ECFDF3] shrink-0">
              <button
                type="button"
                aria-label={`Decrease quantity of ${product.name}`}
                onClick={() => onUpdateQty(product.id, cartQty - 1)}
                className="p-2 text-[#14532D] hover:bg-[#166534]/10 rounded-l-lg transition-colors"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-2.5 text-xs font-semibold text-[#14532D] tabular-nums">
                {cartQty}
              </span>
              <button
                type="button"
                aria-label={`Increase quantity of ${product.name}`}
                onClick={() => onUpdateQty(product.id, Math.min(product.stock, cartQty + 1))}
                className="p-2 text-[#14532D] hover:bg-[#166534]/10 rounded-r-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => onAddToCart(product)}
              className="px-4 py-2 text-xs font-semibold rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 bg-[#166534] text-white hover:bg-[#14532D] active:scale-[0.98] disabled:bg-[#E4E7E2] disabled:text-[#7B877E] disabled:cursor-not-allowed"
            >
              {outOfStock ? 'Sold out' : 'Add'}
            </button>
          )}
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
              ? 'text-[#B45309]'
              : 'text-[#142018]'
        }`}
      >
        {value}
      </p>
      {subtext && <p className="text-xs text-[#6B776F] mt-1">{subtext}</p>}
    </div>
  );
}
