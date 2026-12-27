import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Pause,
  Play,
  RotateCcw,
  ShoppingBag,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  IMAGES,
  ORDER_PHONE_PRIMARY,
  ORDER_PHONE_SECONDARY,
  WHATSAPP_ORDER_NUMBER,
} from '../lib/constants.ts';
import type { AppRoute } from '../types/marketplace.ts';

interface WelcomeScene {
  id: string;
  image: string;
  motionClass: string;
  eyebrow: string;
  headline: string;
  caption: string;
  voiceScript: string;
  durationMs: number;
}

const TICK_MS = 60;

const WELCOME_SCENES: WelcomeScene[] = [
  {
    id: 'welcome',
    image: IMAGES.hero,
    motionClass: 'fm-kb-zoom-in',
    eyebrow: 'Welcome to FoodMarkets',
    headline: 'Fresh Nigerian foodstuff, delivered cleanly across Lagos.',
    caption: 'Skip market traffic and order trusted staples straight to your doorstep.',
    voiceScript:
      'Welcome to FoodMarkets. Fresh Nigerian foodstuff, delivered cleanly across Lagos. Skip market traffic and order trusted staples straight to your doorstep.',
    durationMs: 7500,
  },
  {
    id: 'measures',
    image: IMAGES.rice,
    motionClass: 'fm-kb-pan-left',
    eyebrow: 'Honest Measurements',
    headline: 'Standard Derica & Paint rubber portions.',
    caption: 'Ofada rice, Ijebu garri, honey beans, and more — clearly described before you order.',
    voiceScript:
      'We pack everything in honest, standard Derica and Paint rubber portions. Ofada rice, Ijebu garri, honey beans, and more, clearly described before you order.',
    durationMs: 8000,
  },
  {
    id: 'bundles',
    image: IMAGES.oils,
    motionClass: 'fm-kb-zoom-out',
    eyebrow: '8 Ready-Made Food Bundles',
    headline: 'From ₦7,500 Bachelor to ₦45,000 Big Family.',
    caption: 'Pick your bundle, tap Order, confirm on WhatsApp, pay and we deliver.',
    voiceScript:
      'Choose from 8 ready-made food bundles, from the Bachelor Bundle at 7,500 Naira to the Big Family Bundle at 45,000 Naira. Pick your bundle, click Order, we confirm on WhatsApp, you pay and we deliver.',
    durationMs: 10500,
  },
  {
    id: 'trust',
    image: IMAGES.seafoodSpices,
    motionClass: 'fm-kb-pan-right',
    eyebrow: 'Verified Multi-Vendor Market',
    headline: 'Trusted Lagos sellers in one checkout.',
    caption: 'Pay by Direct Bank Transfer or Paystack, with fair weights and a 4-digit delivery PIN.',
    voiceScript:
      'Shop from verified Lagos sellers in one simple checkout, pay by Direct Bank Transfer or Paystack, and stay protected with your personal 4-digit delivery PIN at your door.',
    durationMs: 7500,
  },
  {
    id: 'contact',
    image: IMAGES.yamProduce,
    motionClass: 'fm-kb-zoom-in',
    eyebrow: 'Order Your Way Today',
    headline: 'Online, WhatsApp, or direct phone call.',
    caption: `Call ${ORDER_PHONE_PRIMARY} or ${ORDER_PHONE_SECONDARY} · Mon – Sat, 8:00 AM – 6:00 PM.`,
    voiceScript:
      'Order online, on WhatsApp, or call us directly on 0807, 063, 0514, or 0818, 512, 4969. We are open Monday to Saturday, 8 AM to 6 PM. Start shopping with FoodMarkets today.',
    durationMs: 9500,
  },
];

function pickPreferredVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  return (
    voices.find((v) => /en[-_]NG/i.test(v.lang)) ||
    voices.find((v) => /google uk english female/i.test(v.name)) ||
    voices.find((v) => /en[-_]GB/i.test(v.lang)) ||
    voices.find((v) => /samantha|aria|libby|jenny|sonia|natasha|female/i.test(v.name) && /^en/i.test(v.lang)) ||
    voices.find((v) => /^en/i.test(v.lang)) ||
    voices[0]
  );
}

interface WelcomeVideoModalProps {
  open: boolean;
  startWithVoice?: boolean;
  brandName: string;
  logoUrl?: string;
  onClose: () => void;
  onNavigate: (route: AppRoute) => void;
}

export function WelcomeVideoModal({
  open,
  startWithVoice = true,
  brandName,
  logoUrl,
  onClose,
  onNavigate,
}: WelcomeVideoModalProps) {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [ended, setEnded] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(startWithVoice);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceBlocked, setVoiceBlocked] = useState(false);
  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const advanceTimerRef = useRef<number | null>(null);

  const stopSpeech = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    if (speechSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore synthesis cancel errors.
      }
    }
    utteranceRef.current = null;
    setIsSpeaking(false);
  }, [speechSupported]);

  // Reset modal state on open / stop voice cleanly on close
  useEffect(() => {
    if (!open) {
      stopSpeech();
      return;
    }
    setSceneIdx(0);
    setElapsedMs(0);
    setPlaying(true);
    setEnded(false);
    setVoiceEnabled(startWithVoice && speechSupported);
    setVoiceBlocked(false);

    // Preload voices on Chrome/Safari where getVoices() populates asynchronously
    if (speechSupported) {
      window.speechSynthesis.getVoices();
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === ' ') {
        e.preventDefault();
        setPlaying((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      stopSpeech();
    };
  }, [open, startWithVoice, speechSupported, onClose, stopSpeech]);

  // Advance helper
  const advanceScene = useCallback(() => {
    setSceneIdx((curr) => {
      if (curr < WELCOME_SCENES.length - 1) {
        setElapsedMs(0);
        return curr + 1;
      }
      setEnded(true);
      setPlaying(false);
      return curr;
    });
  }, []);

  // Spoken voiceover per scene (synced cleanly to Play/Pause & scene index)
  useEffect(() => {
    if (!open || !playing || ended || !voiceEnabled || !speechSupported) {
      stopSpeech();
      return;
    }

    const scene = WELCOME_SCENES[sceneIdx];
    stopSpeech();

    const speak = () => {
      try {
        const utterance = new SpeechSynthesisUtterance(scene.voiceScript);
        const preferred = pickPreferredVoice();
        if (preferred) {
          utterance.voice = preferred;
          utterance.lang = preferred.lang;
        } else {
          utterance.lang = 'en-GB';
        }
        utterance.rate = 0.96;
        utterance.pitch = 1.0;
        utterance.volume = 1.0;

        let started = false;
        utterance.onstart = () => {
          started = true;
          setIsSpeaking(true);
          setVoiceBlocked(false);
        };
        utterance.onend = () => {
          if (utteranceRef.current !== utterance) return;
          setIsSpeaking(false);
          setElapsedMs(scene.durationMs);
          advanceTimerRef.current = window.setTimeout(() => {
            advanceScene();
          }, 420);
        };
        utterance.onerror = (event) => {
          if (utteranceRef.current !== utterance) return;
          setIsSpeaking(false);
          if (event.error === 'not-allowed') {
            setVoiceBlocked(true);
          }
        };

        utteranceRef.current = utterance;
        window.speechSynthesis.speak(utterance);

        // Detect browsers that silently block autoplay speech without a user gesture
        window.setTimeout(() => {
          if (!started && utteranceRef.current === utterance && !window.speechSynthesis.speaking) {
            setVoiceBlocked(true);
          }
        }, 700);
      } catch {
        setVoiceBlocked(true);
      }
    };

    const startDelay = window.setTimeout(speak, 120);
    return () => {
      window.clearTimeout(startDelay);
      stopSpeech();
    };
  }, [open, playing, ended, voiceEnabled, sceneIdx, speechSupported, stopSpeech, advanceScene]);

  // Smooth progress timer (backs up silent playback or very slow/blocked speech)
  useEffect(() => {
    if (!open || !playing || ended) return;
    const activeDuration = WELCOME_SCENES[sceneIdx].durationMs;
    const timer = window.setInterval(() => {
      setElapsedMs((prev) => {
        const next = prev + TICK_MS;
        // When silent or voice is blocked, auto-advance on schedule
        if (!voiceEnabled || voiceBlocked || !speechSupported) {
          const silentDuration = 4600;
          if (next >= silentDuration) {
            advanceScene();
            return 0;
          }
          return next;
        }
        // When speaking, keep bar smoothly capped at 96% until speech ends (safety cap at +4s)
        if (next >= activeDuration + 4000) {
          stopSpeech();
          advanceScene();
          return 0;
        }
        return next;
      });
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [open, playing, ended, sceneIdx, voiceEnabled, voiceBlocked, speechSupported, advanceScene, stopSpeech]);

  if (!open) return null;

  const scene = WELCOME_SCENES[sceneIdx];
  const displayDuration =
    voiceEnabled && !voiceBlocked && speechSupported ? scene.durationMs : 4600;
  const progressPct = Math.min(
    voiceEnabled && !voiceBlocked && speechSupported && !ended ? 96 : 100,
    (elapsedMs / displayDuration) * 100,
  );

  const jumpTo = (index: number) => {
    stopSpeech();
    const safe = Math.max(0, Math.min(WELCOME_SCENES.length - 1, index));
    setSceneIdx(safe);
    setElapsedMs(0);
    setEnded(false);
    setPlaying(true);
  };

  const handleToggleVoice = () => {
    if (!speechSupported) return;
    if (voiceEnabled && !voiceBlocked) {
      stopSpeech();
      setVoiceEnabled(false);
      return;
    }
    // User gesture: unlock voice and replay current scene with narration
    setVoiceBlocked(false);
    setVoiceEnabled(true);
    setElapsedMs(0);
    setEnded(false);
    setPlaying(true);
  };

  const handleReplay = () => {
    stopSpeech();
    setSceneIdx(0);
    setElapsedMs(0);
    setEnded(false);
    setPlaying(true);
    if (speechSupported) {
      setVoiceBlocked(false);
      setVoiceEnabled(true);
    }
  };

  const handleClose = () => {
    stopSpeech();
    onClose();
  };

  const handleViewBundles = () => {
    stopSpeech();
    onClose();
    onNavigate({ page: 'home' });
    window.setTimeout(() => {
      document.getElementById('bundles')?.scrollIntoView({ behavior: 'smooth' });
    }, 120);
  };

  const handleBrowseMarket = () => {
    stopSpeech();
    onClose();
    onNavigate({ page: 'shop' });
  };

  const whatsappHref = `https://wa.me/${WHATSAPP_ORDER_NUMBER}?text=${encodeURIComponent(
    `Hello ${brandName}, I just watched your welcome video and would like to order foodstuff.`,
  )}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0A130D]/75 backdrop-blur-sm animate-fm-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={`Welcome to ${brandName}`}
      onClick={handleClose}
    >
      <div
        className="w-full max-w-2xl bg-[#0F1B13] border border-white/10 rounded-2xl overflow-hidden shadow-2xl animate-fm-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Widescreen Video Stage */}
        <div className="relative min-h-[285px] sm:min-h-0 sm:aspect-video bg-[#0B150E] overflow-hidden select-none">
          {/* Segmented story progress bar */}
          <div className="absolute top-3 left-3 right-3 z-20 flex items-center gap-1.5">
            {WELCOME_SCENES.map((item, idx) => {
              const fill =
                idx < sceneIdx ? 100 : idx === sceneIdx ? progressPct : 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Go to scene ${idx + 1}: ${item.eyebrow}`}
                  onClick={() => jumpTo(idx)}
                  className="flex-1 h-1 rounded-full bg-white/25 overflow-hidden hover:h-1.5 transition-all"
                >
                  <span
                    className="block h-full bg-[#86EFAC] rounded-full transition-[width] duration-75 ease-linear"
                    style={{ width: `${fill}%` }}
                  />
                </button>
              );
            })}
          </div>

          {/* Top brand bar + close */}
          <div className="absolute top-6 left-4 right-4 z-20 flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 bg-black/45 backdrop-blur-sm rounded-lg px-2.5 py-1.5 border border-white/10">
              {logoUrl && (
                <span className="w-5 h-5 rounded overflow-hidden bg-[#14532D] shrink-0 block">
                  <img
                    src={logoUrl}
                    alt=""
                    aria-hidden="true"
                    className={`w-full h-full ${logoUrl.includes('foodmarket_logo_') ? 'object-cover scale-[1.24]' : 'object-contain'}`}
                  />
                </span>
              )}
              <span className="text-xs font-semibold text-white tracking-tight">
                {brandName}
              </span>
              {isSpeaking && (
                <span className="inline-flex items-end gap-0.5 h-3 ml-1" aria-label="Speaking">
                  <span className="w-0.5 h-2 bg-[#86EFAC] rounded-full animate-pulse" />
                  <span className="w-0.5 h-3 bg-[#86EFAC] rounded-full animate-pulse" style={{ animationDelay: '120ms' }} />
                  <span className="w-0.5 h-1.5 bg-[#86EFAC] rounded-full animate-pulse" style={{ animationDelay: '240ms' }} />
                </span>
              )}
            </div>

            <button
              type="button"
              aria-label="Close welcome video"
              onClick={handleClose}
              className="w-8 h-8 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center border border-white/15 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Background animated photo */}
          <img
            key={scene.id}
            src={scene.image}
            alt={scene.headline}
            className={`w-full h-full object-cover ${scene.motionClass} ${!playing ? 'fm-kb-paused' : ''}`}
          />

          {/* Cinematic gradient veil */}
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#070E09]/92 via-[#070E09]/35 to-black/30 pointer-events-none"
            aria-hidden="true"
          />

          {/* Scene navigation buttons */}
          <button
            type="button"
            aria-label="Previous scene"
            disabled={sceneIdx === 0}
            onClick={() => jumpTo(sceneIdx - 1)}
            className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/35 hover:bg-black/60 text-white items-center justify-center border border-white/15 transition-all disabled:opacity-0 disabled:pointer-events-none"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Next scene"
            disabled={sceneIdx === WELCOME_SCENES.length - 1}
            onClick={() => jumpTo(sceneIdx + 1)}
            className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/35 hover:bg-black/60 text-white items-center justify-center border border-white/15 transition-all disabled:opacity-0 disabled:pointer-events-none"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Animated Subtitle & Headline */}
          <div
            key={`caption-${scene.id}`}
            className="absolute bottom-14 sm:bottom-16 left-5 right-5 sm:left-7 sm:right-7 z-10 animate-fm-rise-in"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#86EFAC] mb-1.5">
              {scene.eyebrow}
            </p>
            <h2 className="font-display text-xl sm:text-3xl font-bold text-white leading-[1.12] tracking-tight max-w-xl">
              {scene.headline}
            </h2>
            <p className="text-xs sm:text-sm text-white/85 mt-2 max-w-lg leading-relaxed">
              {scene.caption}
            </p>
          </div>

          {/* Bottom playback & voiceover controls */}
          <div className="absolute bottom-3 left-5 right-5 sm:left-7 sm:right-7 z-20 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {ended ? (
                <button
                  type="button"
                  onClick={handleReplay}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-white/15 hover:bg-white/25 rounded-lg border border-white/15 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Replay
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setPlaying((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-white/15 hover:bg-white/25 rounded-lg border border-white/15 transition-colors"
                >
                  {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {playing ? 'Pause' : 'Play'}
                </button>
              )}

              {speechSupported && (
                <button
                  type="button"
                  onClick={handleToggleVoice}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                    voiceBlocked || !voiceEnabled
                      ? 'bg-[#166534] hover:bg-[#14532D] text-white border-[#86EFAC]/40'
                      : 'bg-white/15 hover:bg-white/25 text-white border-white/15'
                  }`}
                >
                  {voiceEnabled && !voiceBlocked ? (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-[#86EFAC]" />
                      Voice on
                    </>
                  ) : (
                    <>
                      <VolumeX className="w-3.5 h-3.5" />
                      {voiceBlocked ? 'Tap for voice' : 'Sound off'}
                    </>
                  )}
                </button>
              )}

              <span className="hidden sm:inline text-[11px] text-white/65 tabular-nums ml-1">
                {sceneIdx + 1} / {WELCOME_SCENES.length}
              </span>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="text-[11px] font-medium text-white/75 hover:text-white underline underline-offset-2 transition-colors"
            >
              Skip intro
            </button>
          </div>
        </div>

        {/* Conversion Action Footer */}
        <div className="bg-white px-5 sm:px-7 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleViewBundles}
              className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] active:scale-[0.98] transition-all"
            >
              View 8 Food Bundles
            </button>
            <button
              type="button"
              onClick={handleBrowseMarket}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#142018] bg-[#F2F4F0] rounded-lg hover:bg-[#E4E7E2] transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Browse Market
            </button>
          </div>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleClose}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#14532D] bg-[#ECFDF3] border border-[#BBF7D0] rounded-lg hover:bg-[#DCFCE7] transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            Order on WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}
