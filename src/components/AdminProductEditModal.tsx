import React, { useState } from 'react';
import { Save, X } from 'lucide-react';
import { IMAGES, INITIAL_CATEGORIES } from '../lib/constants.ts';
import type { Category, Product, ProductStatus } from '../types/marketplace.ts';
import { SafeImage } from './UiPrimitives.tsx';

const PRESET_PRODUCT_IMAGES: { label: string; url: string }[] = [
  { label: 'Ofada Rice', url: IMAGES.rice },
  { label: 'Foreign Parboiled Rice', url: IMAGES.foreignRice },
  { label: 'Local Stone-Free Rice', url: IMAGES.localRice },
  { label: 'Ijebu Garri', url: IMAGES.garriBeans },
  { label: 'Honey Beans (Oloyin)', url: IMAGES.honeyBeans },
  { label: 'White Beans', url: IMAGES.whiteBeans },
  { label: 'Palm Oil', url: IMAGES.oils },
  { label: 'Groundnut Oil', url: IMAGES.groundnutOil },
  { label: 'Egusi Melon Seeds', url: IMAGES.egusiSeeds },
  { label: 'Smoked Crayfish', url: IMAGES.seafoodSpices },
  { label: 'Dried Fish / Stockfish', url: IMAGES.driedFish },
  { label: 'Yam Flour (Elubo)', url: IMAGES.yamFlour },
  { label: 'Semovita Flour', url: IMAGES.semovitaFlour },
  { label: 'Cassava Flour (Lafun)', url: IMAGES.cassavaFlour },
  { label: 'Puna Yam Tubers', url: IMAGES.yamProduce },
  { label: 'Instant Noodles', url: IMAGES.instantNoodles },
  { label: 'Spaghetti Pasta', url: IMAGES.spaghettiPasta },
  { label: 'Evaporated Milk', url: IMAGES.evaporatedMilk },
  { label: 'Cocoa Malt Beverage', url: IMAGES.cocoaBeverage },
  { label: 'Breakfast Cereal', url: IMAGES.breakfastCereal },
  { label: 'Canned Essentials', url: IMAGES.cannedGoods },
  { label: 'Seasoning & Spices', url: IMAGES.seasoningSpices },
  { label: 'Household Consumables', url: IMAGES.householdConsumables },
];

export function AdminProductEditModal({
  product,
  categories,
  onClose,
  onSave,
}: {
  product: Product;
  categories: Category[];
  onClose: () => void;
  onSave: (updated: Product) => Promise<void>;
}) {
  const categoryOptions = categories.length > 0 ? categories : INITIAL_CATEGORIES;

  const [name, setName] = useState(product.name);
  const [categoryId, setCategoryId] = useState(product.categoryId);
  const [unit, setUnit] = useState(product.unit);
  const [price, setPrice] = useState(String(product.price));
  const [compareAtPrice, setCompareAtPrice] = useState(
    product.compareAtPrice ? String(product.compareAtPrice) : '',
  );
  const [stock, setStock] = useState(String(product.stock));
  const [minOrderQty, setMinOrderQty] = useState(String(product.minOrderQty || 1));
  const [bulkMinQty, setBulkMinQty] = useState(
    product.bulkMinQty ? String(product.bulkMinQty) : '',
  );
  const [bulkPrice, setBulkPrice] = useState(
    product.bulkPrice ? String(product.bulkPrice) : '',
  );
  const [location, setLocation] = useState(product.location);
  const [status, setStatus] = useState<ProductStatus>(product.status);
  const [imageUrl, setImageUrl] = useState(product.imageUrl);
  const [description, setDescription] = useState(product.description);
  const [featured, setFeatured] = useState(Boolean(product.featured));
  const [isBestSeller, setIsBestSeller] = useState(Boolean(product.isBestSeller));
  const [isNewArrival, setIsNewArrival] = useState(Boolean(product.isNewArrival));
  const [isSpecialOffer, setIsSpecialOffer] = useState(Boolean(product.isSpecialOffer));

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanName = name.trim();
    const cleanDesc = description.trim();
    const cleanUnit = unit.trim();
    const cleanLocation = location.trim();
    const cleanImage = imageUrl.trim();
    const numPrice = Math.round(Number(price));
    const numStock = Math.round(Number(stock));
    const numMinQty = Math.round(Number(minOrderQty));

    if (cleanName.length < 2) {
      setError('Product name must be at least 2 characters.');
      return;
    }
    if (cleanDesc.length < 5) {
      setError('Description must be at least 5 characters.');
      return;
    }
    if (!Number.isFinite(numPrice) || numPrice < 1) {
      setError('Enter a valid price of at least ₦1.');
      return;
    }
    if (!Number.isFinite(numStock) || numStock < 0) {
      setError('Stock cannot be negative.');
      return;
    }
    if (!Number.isFinite(numMinQty) || numMinQty < 1) {
      setError('Minimum order quantity must be at least 1.');
      return;
    }
    if (!cleanUnit) {
      setError('Unit / measure is required.');
      return;
    }
    if (!cleanLocation) {
      setError('Location is required.');
      return;
    }
    if (!cleanImage) {
      setError('Image URL is required.');
      return;
    }

    const matchedCategory =
      categoryOptions.find((c) => c.id === categoryId) ||
      ({ id: categoryId, name: product.categoryName } as Category);

    const parsedCompare = compareAtPrice.trim() ? Math.round(Number(compareAtPrice)) : undefined;
    const parsedBulkMin = bulkMinQty.trim() ? Math.round(Number(bulkMinQty)) : undefined;
    const parsedBulkPrice = bulkPrice.trim() ? Math.round(Number(bulkPrice)) : undefined;

    const updated: Product = {
      ...product,
      name: cleanName,
      categoryId: matchedCategory.id,
      categoryName: matchedCategory.name,
      unit: cleanUnit,
      price: numPrice,
      compareAtPrice: parsedCompare && parsedCompare > 0 ? parsedCompare : undefined,
      stock: numStock,
      minOrderQty: numMinQty,
      bulkMinQty: parsedBulkMin && parsedBulkMin >= 1 ? parsedBulkMin : undefined,
      bulkPrice: parsedBulkPrice && parsedBulkPrice > 0 ? parsedBulkPrice : undefined,
      location: cleanLocation,
      status,
      imageUrl: cleanImage,
      description: cleanDesc,
      featured,
      isBestSeller,
      isNewArrival,
      isSpecialOffer,
    };

    setSaving(true);
    try {
      await onSave(updated);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save product changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-edit-product-title"
    >
      <div className="bg-white rounded-2xl border border-[#E4E7E2] w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-[#ECEFE9] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#166534]">Admin Product Editor</p>
            <h2
              id="admin-edit-product-title"
              className="font-display text-lg font-bold text-[#142018] truncate"
            >
              Edit {product.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product editor"
            className="p-1.5 text-[#526056] hover:text-[#142018] rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-4">
          {error && (
            <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 rounded-lg">
              {error}
            </p>
          )}

          <div className="flex items-start gap-4 p-3.5 bg-[#F8F9F7] border border-[#E4E7E2] rounded-xl">
            <div className="w-20 h-20 rounded-lg overflow-hidden bg-white border border-[#E4E7E2] shrink-0">
              <SafeImage src={imageUrl} alt={name} className="w-full h-full object-cover" />
            </div>
            <div className="flex-1 min-w-0 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-[#526056] mb-1">
                    Choose studio photo
                  </label>
                  <select
                    value={PRESET_PRODUCT_IMAGES.some((i) => i.url === imageUrl) ? imageUrl : ''}
                    onChange={(e) => {
                      if (e.target.value) setImageUrl(e.target.value);
                    }}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D4DAD0] rounded-lg"
                  >
                    <option value="">Custom image URL</option>
                    {PRESET_PRODUCT_IMAGES.map((img) => (
                      <option key={img.url} value={img.url}>
                        {img.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#526056] mb-1">
                    Image URL
                  </label>
                  <input
                    required
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="/src/assets/images/... or https://..."
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D4DAD0] rounded-lg"
                  />
                </div>
              </div>
              <p className="text-[11px] text-[#6B776F]">
                Seller: <strong className="text-[#142018]">{product.sellerName}</strong>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#526056] mb-1">Product name</label>
              <input
                required
                maxLength={160}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
              >
                {categoryOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">Unit / measure</label>
              <input
                required
                maxLength={40}
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="e.g. 5kg, 1 Derica, 1 Paint, Carton"
                className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">Price (₦)</label>
              <input
                required
                type="number"
                min={1}
                max={100000000}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">
                Old / compare-at price (₦, optional)
              </label>
              <input
                type="number"
                min={0}
                max={100000000}
                value={compareAtPrice}
                onChange={(e) => setCompareAtPrice(e.target.value)}
                placeholder="Leave blank to clear"
                className="w-full px-3 py-2 text-sm font-mono bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">Stock quantity</label>
              <input
                required
                type="number"
                min={0}
                max={1000000}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">Minimum order qty</label>
              <input
                required
                type="number"
                min={1}
                max={1000}
                value={minOrderQty}
                onChange={(e) => setMinOrderQty(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">
                Bulk min qty (optional)
              </label>
              <input
                type="number"
                min={1}
                max={1000}
                value={bulkMinQty}
                onChange={(e) => setBulkMinQty(e.target.value)}
                placeholder="e.g. 5"
                className="w-full px-3 py-2 text-sm font-mono bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">
                Bulk price (₦, optional)
              </label>
              <input
                type="number"
                min={0}
                max={100000000}
                value={bulkPrice}
                onChange={(e) => setBulkPrice(e.target.value)}
                placeholder="Discounted unit price"
                className="w-full px-3 py-2 text-sm font-mono bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">Location</label>
              <input
                required
                maxLength={80}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Mile 12, Lagos"
                className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductStatus)}
                className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
              >
                <option value="approved">Approved (visible)</option>
                <option value="pending">Pending review</option>
                <option value="unavailable">Unavailable (hidden)</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#526056] mb-1">Description</label>
              <textarea
                required
                rows={3}
                maxLength={2000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-[#ECEFE9]">
            <p className="text-xs font-medium text-[#526056] mb-2">Storefront badges</p>
            <div className="flex flex-wrap gap-4 text-xs text-[#142018]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                />
                Featured
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isBestSeller}
                  onChange={(e) => setIsBestSeller(e.target.checked)}
                />
                Best seller
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isNewArrival}
                  onChange={(e) => setIsNewArrival(e.target.checked)}
                />
                New arrival
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isSpecialOffer}
                  onChange={(e) => setIsSpecialOffer(e.target.checked)}
                />
                Special offer
              </label>
            </div>
          </div>

          <div className="pt-4 border-t border-[#ECEFE9] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[#526056] border border-[#D4DAD0] rounded-lg hover:text-[#142018]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
