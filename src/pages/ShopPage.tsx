import React, { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { AppRoute, Category, Product, SellerProfile } from '../types/marketplace.ts';
import { ProductCard } from '../components/UiPrimitives.tsx';

interface ShopPageProps {
  categories: Category[];
  products: Product[];
  sellers: SellerProfile[];
  initialCategory?: string;
  initialSearch?: string;
  initialFilter?: string;
  wishlistIds?: string[];
  cartQtyMap?: Record<string, number>;
  onToggleSave?: (productId: string) => void;
  onUpdateQty?: (productId: string, qty: number) => void;
  onNavigate: (route: AppRoute) => void;
  onAddToCart: (product: Product) => void;
}

export function ShopPage({
  categories,
  products,
  sellers,
  initialCategory,
  initialSearch,
  initialFilter,
  wishlistIds = [],
  cartQtyMap = {},
  onToggleSave,
  onUpdateQty,
  onNavigate,
  onAddToCart,
}: ShopPageProps) {
  const [search, setSearch] = useState(initialSearch || '');
  const [categoryId, setCategoryId] = useState(initialCategory || 'all');
  const [sellerId, setSellerId] = useState('all');
  const [location, setLocation] = useState('all');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [sortBy, setSortBy] = useState<'popular' | 'price-asc' | 'price-desc' | 'rating'>('popular');
  const [specialOnly, setSpecialOnly] = useState(initialFilter === 'offers');
  const [showFilters, setShowFilters] = useState(false);

  // Sync URL/route filter props when navigating between Shop sub-views.
  useEffect(() => {
    setCategoryId(initialCategory || 'all');
  }, [initialCategory]);

  useEffect(() => {
    setSearch(initialSearch || '');
  }, [initialSearch]);

  useEffect(() => {
    setSpecialOnly(initialFilter === 'offers');
  }, [initialFilter]);

  const locations = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.location) set.add(p.location);
    });
    return Array.from(set).sort();
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const maxP = maxPrice ? Number(maxPrice) : Infinity;

    const result = products.filter((p) => {
      if (categoryId !== 'all' && p.categoryId !== categoryId) return false;
      if (sellerId !== 'all' && p.sellerId !== sellerId) return false;
      if (location !== 'all' && p.location !== location) return false;
      if (p.price > maxP) return false;
      if (specialOnly && !p.isSpecialOffer && !(p.compareAtPrice && p.compareAtPrice > p.price)) return false;
      if (q) {
        const hay = `${p.name} ${p.description} ${p.categoryName} ${p.sellerName} ${p.unit}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') return [...result].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...result].sort((a, b) => b.price - a.price);
    if (sortBy === 'rating') return [...result].sort((a, b) => b.rating - a.rating);
    return [...result].sort((a, b) => (b.reviewCount || 0) - (a.reviewCount || 0));
  }, [products, search, categoryId, sellerId, location, maxPrice, specialOnly, sortBy]);

  const activeFilterCount =
    (categoryId !== 'all' ? 1 : 0) +
    (sellerId !== 'all' ? 1 : 0) +
    (location !== 'all' ? 1 : 0) +
    (maxPrice ? 1 : 0) +
    (specialOnly ? 1 : 0) +
    (search.trim() ? 1 : 0);

  const resetFilters = () => {
    setSearch('');
    setCategoryId('all');
    setSellerId('all');
    setLocation('all');
    setMaxPrice('');
    setSpecialOnly(false);
    setSortBy('popular');
  };

  const quickCategories = categories.slice(0, 6);
  const selectedCategoryName =
    categoryId !== 'all' ? categories.find((c) => c.id === categoryId)?.name : undefined;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E4E7E2]">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#142018]">
            {specialOnly ? 'Special market offers' : selectedCategoryName || 'Shop foodstuff'}
          </h1>
          <p className="text-sm text-[#526056] mt-1 tabular-nums">
            Showing {filtered.length} {filtered.length === 1 ? 'item' : 'items'} across approved vendors
            {activeFilterCount > 0 ? ` · ${activeFilterCount} active filter${activeFilterCount > 1 ? 's' : ''}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 text-[#6B776F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              aria-label="Search products"
              className="w-full pl-9 pr-8 py-2 text-sm bg-white border border-[#D4DAD0] rounded-lg focus:outline-none focus:border-[#166534]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7B877E] hover:text-[#142018]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((p) => !p)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium bg-white border border-[#D4DAD0] rounded-lg text-[#142018] whitespace-nowrap"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </button>
        </div>
      </div>

      {/* Quick Category Segmented Tabs */}
      <div className="mt-5 flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => {
            setCategoryId('all');
            setSpecialOnly(false);
          }}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
            categoryId === 'all' && !specialOnly
              ? 'bg-[#142018] text-white'
              : 'bg-white border border-[#E4E7E2] text-[#526056] hover:text-[#142018] hover:border-[#CFD6CB]'
          }`}
        >
          All items
        </button>
        <button
          type="button"
          onClick={() => setSpecialOnly((prev) => !prev)}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
            specialOnly
              ? 'bg-[#FBC53B] text-[#142018]'
              : 'bg-white border border-[#E4E7E2] text-[#526056] hover:text-[#142018] hover:border-[#CFD6CB]'
          }`}
        >
          Offers
        </button>
        {quickCategories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategoryId(categoryId === cat.id ? 'all' : cat.id)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
              categoryId === cat.id
                ? 'bg-[#166534] text-white'
                : 'bg-white border border-[#E4E7E2] text-[#526056] hover:text-[#142018] hover:border-[#CFD6CB]'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className={`${showFilters ? 'block' : 'hidden'} lg:block lg:col-span-3 lg:sticky lg:top-24`}>
          <div className="bg-white border border-[#E4E7E2] rounded-xl p-5 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#142018]">Filters</h2>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-medium text-[#166534] hover:underline"
                >
                  Reset all
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1.5">Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg focus:outline-none focus:border-[#166534]"
              >
                <option value="all">All categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1.5">Vendor</label>
              <select
                value={sellerId}
                onChange={(e) => setSellerId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg focus:outline-none focus:border-[#166534]"
              >
                <option value="all">All vendors</option>
                {sellers.map((s) => (
                  <option key={s.id} value={s.id}>{s.businessName}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1.5">Location</label>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg focus:outline-none focus:border-[#166534]"
              >
                <option value="all">All locations</option>
                {locations.map((loc) => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1.5">Max price (₦)</label>
              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="e.g. 20000"
                className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg focus:outline-none focus:border-[#166534] tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1.5">Sort by</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg focus:outline-none focus:border-[#166534]"
              >
                <option value="popular">Most popular</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Highest rated</option>
              </select>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-[#142018] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={specialOnly}
                onChange={(e) => setSpecialOnly(e.target.checked)}
                className="rounded border-[#D4DAD0] text-[#166534] focus:ring-[#166534]"
              />
              Special offers only
            </label>
          </div>
        </aside>

        <div className="lg:col-span-9">
          {filtered.length === 0 ? (
            <div className="bg-white border border-[#E4E7E2] rounded-xl p-12 text-center">
              <X className="w-8 h-8 text-[#8A968D] mx-auto mb-3" />
              <h2 className="font-display text-lg font-semibold text-[#142018] mb-1">
                No foodstuff matched your filters
              </h2>
              <p className="text-sm text-[#526056] mb-5">
                Try clearing a filter or searching with a broader keyword like “rice” or “oil”.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532D]"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filtered.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isSaved={wishlistIds.includes(product.id)}
                  cartQty={cartQtyMap[product.id] || 0}
                  onToggleSave={onToggleSave}
                  onUpdateQty={onUpdateQty}
                  onOpen={(productId) => onNavigate({ page: 'product', productId })}
                  onAddToCart={onAddToCart}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
