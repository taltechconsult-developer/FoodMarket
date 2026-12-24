import React, { useState } from 'react';
import { Save, X } from 'lucide-react';
import { NIGERIAN_STATES, slugify } from '../lib/constants.ts';
import type { SellerProfile, SellerStatus } from '../types/marketplace.ts';

export function AdminSellerEditModal({
  seller,
  adminOwnerId,
  onClose,
  onSave,
}: {
  seller: SellerProfile | null;
  adminOwnerId: string;
  onClose: () => void;
  onSave: (updated: SellerProfile, syncProductNames: boolean, isCreate: boolean) => Promise<void>;
}) {
  const isCreate = !seller;
  const [businessName, setBusinessName] = useState(seller?.businessName || '');
  const [description, setDescription] = useState(seller?.description || '');
  const [city, setCity] = useState(seller?.city || 'Ikeja');
  const [state, setState] = useState(seller?.state || 'Lagos');
  const [deliveryFee, setDeliveryFee] = useState(String(seller?.deliveryFee ?? 2500));
  const [deliveryPolicy, setDeliveryPolicy] = useState(
    seller?.deliveryPolicy || 'Same-day or next-day Lagos delivery from verified stock.',
  );
  const [status, setStatus] = useState<SellerStatus>(seller?.status || 'approved');
  const [isDemo, setIsDemo] = useState(Boolean(seller?.isDemo));
  const [syncProductNames, setSyncProductNames] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanName = businessName.trim();
    const cleanCity = city.trim();
    const cleanState = state.trim();
    const fee = Math.round(Number(deliveryFee));

    if (cleanName.length < 2) {
      setError('Business name must be at least 2 characters.');
      return;
    }
    if (!cleanCity || !cleanState) {
      setError('City and state are required.');
      return;
    }
    if (!Number.isFinite(fee) || fee < 0 || fee > 500000) {
      setError('Delivery fee must be between ₦0 and ₦500,000.');
      return;
    }

    const cleanSlug = slugify(cleanName) || 'vendor';
    const generatedId = `vendor-${cleanSlug.slice(0, 60)}-${Date.now().toString(36)}`;

    const updated: SellerProfile = {
      id: seller?.id || generatedId,
      ownerId: seller?.ownerId || adminOwnerId,
      slug: cleanSlug,
      businessName: cleanName,
      description: description.trim().slice(0, 600),
      city: cleanCity.slice(0, 80),
      state: cleanState.slice(0, 80),
      deliveryFee: fee,
      deliveryPolicy: deliveryPolicy.trim().slice(0, 400),
      status,
      rating: seller?.rating ?? 5,
      reviewCount: seller?.reviewCount ?? 0,
      isDemo,
    };

    setSaving(true);
    try {
      await onSave(updated, !isCreate && syncProductNames && cleanName !== seller.businessName, isCreate);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save vendor details.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-edit-seller-title"
    >
      <div className="bg-white rounded-2xl border border-[#E4E7E2] w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-[#ECEFE9] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#166534]">
              {isCreate ? 'Add New Vendor' : 'Admin Vendor Editor'}
            </p>
            <h2
              id="admin-edit-seller-title"
              className="font-display text-lg font-bold text-[#142018] truncate"
            >
              {isCreate ? 'Create seller storefront' : `Edit ${seller.businessName}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close vendor editor"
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

          <div>
            <label className="block text-xs font-medium text-[#526056] mb-1">Business / vendor name</label>
            <input
              required
              maxLength={120}
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#526056] mb-1">Storefront description</label>
            <textarea
              rows={3}
              maxLength={600}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tell buyers what this vendor specializes in..."
              className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">City / area</label>
              <input
                required
                maxLength={80}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">State</label>
              <select
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
              >
                {NIGERIAN_STATES.includes(state) ? null : (
                  <option value={state}>{state}</option>
                )}
                {NIGERIAN_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">Delivery fee (₦)</label>
              <input
                required
                type="number"
                min={0}
                max={500000}
                value={deliveryFee}
                onChange={(e) => setDeliveryFee(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526056] mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as SellerStatus)}
                className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
              >
                <option value="approved">Approved</option>
                <option value="pending">Pending review</option>
                <option value="rejected">Rejected</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#526056] mb-1">Delivery policy</label>
            <textarea
              rows={2}
              maxLength={400}
              value={deliveryPolicy}
              onChange={(e) => setDeliveryPolicy(e.target.value)}
              placeholder="e.g. Same-day Lagos delivery for orders before 2pm."
              className="w-full px-3 py-2 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg"
            />
          </div>

          <div className="pt-2 border-t border-[#ECEFE9] space-y-2.5 text-xs text-[#142018]">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={isDemo}
                onChange={(e) => setIsDemo(e.target.checked)}
              />
              <span>
                Show <strong>· Demo</strong> label next to this vendor in Admin
              </span>
            </label>
            {!isCreate && (
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={syncProductNames}
                  onChange={(e) => setSyncProductNames(e.target.checked)}
                />
                <span>Also update the vendor name on all of this vendor’s products when renamed</span>
              </label>
            )}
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
              {saving ? 'Saving...' : isCreate ? 'Create vendor' : 'Save vendor'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
