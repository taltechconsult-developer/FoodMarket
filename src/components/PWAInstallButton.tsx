import React, { useEffect, useState } from 'react';
import { Download, Plus, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../lib/usePWAInstall.ts';

interface PWAInstallButtonProps {
  brandName?: string;
  variant?: 'footer' | 'menu';
}

export function PWAInstallButton({
  brandName = 'FoodMarkets',
  variant = 'footer',
}: PWAInstallButtonProps) {
  const { canPromptInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    if (!showGuide) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuide(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showGuide]);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (canPromptInstall) {
      const outcome = await promptInstall();
      if (outcome !== 'unavailable') return;
    }
    setShowGuide(true);
  };

  const buttonClass =
    variant === 'menu'
      ? 'w-full text-left py-2.5 px-3 text-sm font-medium text-[#14532D] rounded-lg bg-[#F1F6F2] hover:bg-[#E4EFE6] inline-flex items-center gap-2 transition-colors'
      : 'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-white/10 border border-white/20 rounded-lg hover:bg-white/20 transition-colors w-fit';

  return (
    <>
      <button type="button" onClick={() => void handleClick()} className={buttonClass}>
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>Install {brandName} app</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Install ${brandName}`}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white border border-[#E4E7E2] rounded-2xl shadow-2xl p-6 text-[#142018]"
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt=""
                  aria-hidden="true"
                  className="w-11 h-11 rounded-xl shrink-0 border border-[#E4E7E2]"
                />
                <div>
                  <h2 className="font-display text-lg font-bold leading-tight text-[#142018]">
                    Add {brandName}
                  </h2>
                  <p className="text-xs text-[#526056] mt-0.5">Quick access from your home screen</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="p-1.5 text-[#526056] hover:text-[#142018] hover:bg-[#F2F4F0] rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-3 text-sm text-[#3F4E44]">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#ECFDF3] text-[#14532D] font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>
                    Tap the <strong className="text-[#142018] inline-flex items-center gap-1"><Share className="w-3.5 h-3.5 inline" /> Share</strong> button in Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#ECFDF3] text-[#14532D] font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>
                    Scroll down and tap <strong className="text-[#142018] inline-flex items-center gap-1"><Plus className="w-3.5 h-3.5 inline" /> Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#ECFDF3] text-[#14532D] font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <span>Tap <strong className="text-[#142018]">Add</strong> to keep {brandName} one tap away.</span>
                </li>
              </ol>
            ) : (
              <div className="space-y-3 text-sm text-[#3F4E44]">
                <p className="flex items-start gap-2.5">
                  <Smartphone className="w-4 h-4 text-[#166534] shrink-0 mt-0.5" />
                  <span>
                    Open your browser menu (<strong className="text-[#142018]">⋮</strong> or{' '}
                    <strong className="text-[#142018]">Share</strong>) and choose{' '}
                    <strong className="text-[#142018]">Install app</strong> or{' '}
                    <strong className="text-[#142018]">Add to Home screen</strong>.
                  </span>
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full py-2.5 text-sm font-semibold text-white bg-[#14532D] rounded-xl hover:bg-[#166534] transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
