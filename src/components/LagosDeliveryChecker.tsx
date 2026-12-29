import React, { useState } from 'react';
import { ArrowRight, Calendar, Clock, MapPin, Truck } from 'lucide-react';
import { LAGOS_CITIES, formatNaira, getDeliveryZone } from '../lib/constants.ts';
import type { AppRoute, PlatformSettings } from '../types/marketplace.ts';

interface LagosDeliveryCheckerProps {
  settings: PlatformSettings;
  onNavigate: (route: AppRoute) => void;
}

const INTERSTATE_OPTION = 'Outside Lagos (Interstate)';

export function LagosDeliveryChecker({ settings, onNavigate }: LagosDeliveryCheckerProps) {
  const [selectedArea, setSelectedArea] = useState<string>('Ikorodu');

  const isInterstate = selectedArea === INTERSTATE_OPTION;
  const zone = getDeliveryZone(isInterstate ? 'Ogun' : 'Lagos', isInterstate ? '' : selectedArea);
  const freeThreshold = settings.freeDeliveryThreshold || 0;

  return (
    <div className="bg-white border border-[#E4E7E2] rounded-2xl p-6 sm:p-7 shadow-[0_12px_32px_-22px_rgba(20,45,28,0.18)]">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-5">
          <p className="text-xs font-semibold text-[#166534] inline-flex items-center gap-1.5 mb-1.5">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            Quick delivery fee check
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#142018] leading-snug">
            Check delivery to your Lagos area
          </h2>
          <p className="text-xs sm:text-sm text-[#526056] mt-1.5 leading-relaxed">
            Know your exact delivery fee before adding items to your basket.
          </p>
        </div>

        <div className="lg:col-span-7 flex flex-col sm:flex-row sm:items-stretch gap-3">
          <div className="flex-1 min-w-0">
            <label htmlFor="lagos-delivery-area" className="block text-[11px] font-medium text-[#526056] mb-1.5">
              Select your area
            </label>
            <select
              id="lagos-delivery-area"
              value={selectedArea}
              onChange={(e) => setSelectedArea(e.target.value)}
              className="w-full h-11 px-3.5 text-sm font-medium text-[#142018] bg-[#F8F9F7] border border-[#D4DAD0] rounded-xl focus:outline-none focus:border-[#166534]"
            >
              {LAGOS_CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}, Lagos
                </option>
              ))}
              <option value={INTERSTATE_OPTION}>{INTERSTATE_OPTION}</option>
            </select>
          </div>

          <div className="sm:w-[230px] bg-[#ECFDF3] border border-[#BBF7D0] rounded-xl px-4 py-3 flex flex-col justify-center shrink-0">
            <p className="text-[11px] font-medium text-[#14532D] truncate">{zone.label}</p>
            <p className="font-mono text-xl font-bold text-[#14532D] tabular-nums leading-tight mt-0.5">
              {formatNaira(zone.fee)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate({ page: 'shop' })}
            className="sm:self-end h-11 px-5 text-sm font-semibold text-white bg-[#166534] rounded-xl hover:bg-[#14532D] active:scale-[0.98] transition-all inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            Shop now
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-[#ECEFE9] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#526056]">
        {freeThreshold > 0 && !isInterstate && (
          <span className="inline-flex items-center gap-1.5">
            <Truck className="w-3.5 h-3.5 text-[#166534] shrink-0" />
            Free Lagos delivery from <strong className="font-mono text-[#142018] tabular-nums">{formatNaira(freeThreshold)}</strong>
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-[#166534] shrink-0" />
          {isInterstate
            ? 'Interstate dispatch arranged with trusted waybill partners'
            : 'Same-day Lagos delivery for orders before 12 noon'}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-[#166534] shrink-0" />
          Fresh market-day batches: Wed &amp; Sat
        </span>
      </div>
    </div>
  );
}
