import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../lib/usePWAInstall.ts';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 left-4 right-4 sm:right-auto sm:left-6 z-40 inline-flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-[#78350F] bg-[#FFFBEB] border border-[#FDE68A] rounded-xl shadow-lg"
    >
      <WifiOff className="w-4 h-4 shrink-0 text-[#B45309]" />
      <span>You&apos;re offline. Saved products and prices remain available.</span>
    </div>
  );
}
