import React, { useMemo, useState } from 'react';
import { RotateCcw, Save, TrendingDown, TrendingUp } from 'lucide-react';
import {
  DEFAULT_BUILDER_STAPLES,
  PANTRY_BUNDLES,
  formatDate,
  formatNaira,
} from '../lib/constants.ts';
import { resetMarketPrice, saveMarketPrice } from '../lib/marketplaceService.ts';
import type { MarketPriceItem } from '../types/marketplace.ts';

interface EditableRow {
  id: string;
  itemType: 'staple' | 'bundle';
  name: string;
  measure: string;
  category: string;
  defaultPrice: number;
}

const ALL_ROWS: EditableRow[] = [
  ...DEFAULT_BUILDER_STAPLES.map((s) => ({
    id: s.id,
    itemType: 'staple' as const,
    name: s.name,
    measure: s.measure,
    category: s.category,
    defaultPrice: s.price,
  })),
  ...PANTRY_BUNDLES.map((b) => ({
    id: b.id,
    itemType: 'bundle' as const,
    name: b.title,
    measure: `${b.items.length} items`,
    category: 'bundle',
    defaultPrice: b.price,
  })),
];

function computePctChange(current: number, previous?: number): number | null {
  if (!previous || previous <= 0 || previous === current) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export function MarketPricesEditor({
  marketPrices,
  onPricesUpdated,
  onFeedback,
}: {
  marketPrices: MarketPriceItem[];
  onPricesUpdated: () => Promise<void>;
  onFeedback: (msg: string) => void;
}) {
  const overrideMap = useMemo(
    () => new Map(marketPrices.map((m) => [m.id, m])),
    [marketPrices],
  );

  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savingAll, setSavingAll] = useState(false);

  const getCurrentPrice = (row: EditableRow): number =>
    overrideMap.get(row.id)?.price ?? row.defaultPrice;

  const getDraftValue = (row: EditableRow): string =>
    drafts[row.id] !== undefined ? drafts[row.id] : String(getCurrentPrice(row));

  const changedRows = useMemo(
    () =>
      ALL_ROWS.filter((row) => {
        if (drafts[row.id] === undefined) return false;
        const parsed = Math.round(Number(drafts[row.id]));
        if (!Number.isFinite(parsed) || parsed < 50) return false;
        return parsed !== getCurrentPrice(row);
      }),
    [drafts, overrideMap],
  );

  const stats = useMemo(() => {
    let overrides = 0;
    let drops = 0;
    let increases = 0;
    for (const m of marketPrices) {
      overrides += 1;
      if (m.previousPrice && m.price < m.previousPrice) drops += 1;
      if (m.previousPrice && m.price > m.previousPrice) increases += 1;
    }
    return { overrides, drops, increases };
  }, [marketPrices]);

  const handleSaveRow = async (row: EditableRow) => {
    const raw = getDraftValue(row);
    const parsed = Math.round(Number(raw));
    if (!Number.isFinite(parsed) || parsed < 50) {
      onFeedback(`Enter a valid Naira price of at least ₦50 for ${row.name}.`);
      return;
    }
    const current = getCurrentPrice(row);
    if (parsed === current) return;

    setSavingId(row.id);
    try {
      await saveMarketPrice({
        id: row.id,
        itemType: row.itemType,
        name: row.name,
        measure: row.measure,
        category: row.category,
        price: parsed,
        previousPrice: current,
      });
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[row.id];
        return next;
      });
      await onPricesUpdated();
      onFeedback(
        `Updated ${row.name} (${row.measure}) from ${formatNaira(current)} to ${formatNaira(parsed)}. Live on homepage immediately.`,
      );
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveAll = async () => {
    if (changedRows.length === 0) return;
    setSavingAll(true);
    try {
      for (const row of changedRows) {
        const parsed = Math.round(Number(drafts[row.id]));
        const current = getCurrentPrice(row);
        await saveMarketPrice({
          id: row.id,
          itemType: row.itemType,
          name: row.name,
          measure: row.measure,
          category: row.category,
          price: parsed,
          previousPrice: current,
        });
      }
      setDrafts({});
      await onPricesUpdated();
      onFeedback(
        `Saved ${changedRows.length} market ${changedRows.length === 1 ? 'price' : 'prices'}. Homepage bundles and calculator updated live.`,
      );
    } finally {
      setSavingAll(false);
    }
  };

  const handleResetRow = async (row: EditableRow) => {
    setSavingId(row.id);
    try {
      await resetMarketPrice(row.id, `${row.name} (${row.measure})`);
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[row.id];
        return next;
      });
      await onPricesUpdated();
      onFeedback(`Reset ${row.name} (${row.measure}) to default ${formatNaira(row.defaultPrice)}.`);
    } finally {
      setSavingId(null);
    }
  };

  const renderTable = (title: string, subtitle: string, rows: EditableRow[]) => (
    <section className="bg-white border border-[#E4E7E2] rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-[#ECEFE9]">
        <h2 className="font-display text-lg font-semibold text-[#142018]">{title}</h2>
        <p className="text-xs text-[#526056] mt-0.5">{subtitle}</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr className="bg-[#F8F9F7] border-b border-[#ECEFE9] text-[11px] font-semibold text-[#526056]">
              <th className="py-3 px-5">Item</th>
              <th className="py-3 px-3">Measure</th>
              <th className="py-3 px-3">Live price</th>
              <th className="py-3 px-3">New price (₦)</th>
              <th className="py-3 px-3">Change</th>
              <th className="py-3 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ECEFE9] text-sm">
            {rows.map((row) => {
              const override = overrideMap.get(row.id);
              const livePrice = override?.price ?? row.defaultPrice;
              const draftStr = getDraftValue(row);
              const draftNum = Math.round(Number(draftStr));
              const isDirty = Number.isFinite(draftNum) && draftNum >= 50 && draftNum !== livePrice;
              const previewPct = isDirty
                ? computePctChange(draftNum, livePrice)
                : computePctChange(livePrice, override?.previousPrice);

              return (
                <tr key={row.id} className={isDirty ? 'bg-[#ECFDF3]/40' : ''}>
                  <td className="py-3 px-5">
                    <p className="font-medium text-[#142018]">{row.name}</p>
                    {override?.updatedAt ? (
                      <p className="text-[11px] text-[#6B776F]">
                        Updated {formatDate(override.updatedAt)}
                      </p>
                    ) : (
                      <p className="text-[11px] text-[#8A968D]">Default baseline</p>
                    )}
                  </td>
                  <td className="py-3 px-3 text-xs font-medium text-[#166534] whitespace-nowrap">
                    {row.measure}
                  </td>
                  <td className="py-3 px-3 font-mono text-xs text-[#142018] tabular-nums whitespace-nowrap">
                    <p className="font-semibold">{formatNaira(livePrice)}</p>
                    {override?.previousPrice && override.previousPrice !== livePrice && (
                      <p className="text-[11px] text-[#6B776F] line-through">
                        {formatNaira(override.previousPrice)}
                      </p>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    <input
                      type="number"
                      min={50}
                      max={50000000}
                      step={50}
                      value={draftStr}
                      onChange={(e) =>
                        setDrafts((prev) => ({ ...prev, [row.id]: e.target.value }))
                      }
                      aria-label={`New Naira price for ${row.name} (${row.measure})`}
                      className="w-32 px-3 py-1.5 text-xs font-mono bg-[#F8F9F7] border border-[#D4DAD0] rounded-lg focus:outline-none focus:border-[#166534] tabular-nums"
                    />
                  </td>
                  <td className="py-3 px-3 text-xs whitespace-nowrap">
                    {previewPct !== null ? (
                      <span
                        className={`inline-flex items-center gap-1 font-mono font-semibold ${
                          previewPct < 0 ? 'text-[#166534]' : 'text-[#B45309]'
                        }`}
                      >
                        {previewPct < 0 ? (
                          <TrendingDown className="w-3.5 h-3.5" />
                        ) : (
                          <TrendingUp className="w-3.5 h-3.5" />
                        )}
                        {previewPct > 0 ? `+${previewPct}%` : `${previewPct}%`}
                      </span>
                    ) : (
                      <span className="text-[11px] text-[#8A968D]">—</span>
                    )}
                  </td>
                  <td className="py-3 px-5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        disabled={!isDirty || savingId === row.id || savingAll}
                        onClick={() => void handleSaveRow(row)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532D] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                      >
                        <Save className="w-3 h-3" />
                        {savingId === row.id ? 'Saving...' : 'Save'}
                      </button>
                      {override && (
                        <button
                          type="button"
                          disabled={savingId === row.id || savingAll}
                          onClick={() => void handleResetRow(row)}
                          title={`Reset to default ${formatNaira(row.defaultPrice)}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#526056] border border-[#D4DAD0] rounded-lg hover:text-[#142018] hover:border-[#142018] disabled:opacity-35"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Reset
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );

  const stapleRows = ALL_ROWS.filter((r) => r.itemType === 'staple');
  const bundleRows = ALL_ROWS.filter((r) => r.itemType === 'bundle');

  return (
    <div className="mt-8 space-y-6">
      <div className="bg-white border border-[#E4E7E2] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-[#142018]">
            Manage inflation & deflation live
          </p>
          <p className="text-xs text-[#526056] leading-relaxed max-w-2xl">
            Update any Derica, Paint, or bundle price below—changes go live immediately on the homepage, track the previous price automatically, and display a <strong className="text-[#166534]">Price dropped</strong> or <strong className="text-[#B45309]">Market updated</strong> label to shoppers.
          </p>
          <p className="text-[11px] text-[#6B776F] tabular-nums pt-0.5">
            {stats.overrides} custom {stats.overrides === 1 ? 'price' : 'prices'} active ·{' '}
            {stats.drops} dropped · {stats.increases} increased
          </p>
        </div>

        <button
          type="button"
          disabled={changedRows.length === 0 || savingAll}
          onClick={() => void handleSaveAll()}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
        >
          <Save className="w-3.5 h-3.5" />
          {savingAll
            ? 'Saving changes...'
            : changedRows.length > 0
              ? `Save all changed (${changedRows.length})`
              : 'No unsaved edits'}
        </button>
      </div>

      {renderTable(
        'Custom bundle staples (Derica & Paint)',
        'Powers the live “Build your own bundle” calculator on the homepage.',
        stapleRows,
      )}

      {renderTable(
        'Preset food bundles (8 packs)',
        'Updates only the Naira price of each bundle; bundle titles and Derica/Paint contents remain unchanged.',
        bundleRows,
      )}
    </div>
  );
}
