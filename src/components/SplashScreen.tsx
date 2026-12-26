import { useEffect, useState } from 'react';

interface BatterLifeLogoMarkProps {
  className?: string;
}

export function BatterLifeLogoMark({ className = 'h-16 w-16' }: BatterLifeLogoMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sw-grad" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0D9488" />
          <stop offset="52%" stopColor="#0F766E" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        <linearGradient id="sw-gloss" x1="12" y1="4" x2="48" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="rgba(255,255,255,0.28)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>
        <linearGradient id="sw-accent" x1="16" y1="42" x2="48" y2="18" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#CCFBF1" />
          <stop offset="100%" stopColor="#FFFFFF" />
        </linearGradient>
      </defs>
      <rect x="3" y="3" width="58" height="58" rx="18" fill="url(#sw-grad)" />
      <rect x="3" y="3" width="58" height="58" rx="18" fill="url(#sw-gloss)" />
      {/* Abstract rising safe-to-spend balance path */}
      <path
        d="M16 40L26 29.5L33.5 36.5L48 20.5"
        stroke="url(#sw-accent)"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M38.5 20.5H48V30"
        stroke="#FFFFFF"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Ledger baseline */}
      <path
        d="M16 48.5H48"
        stroke="rgba(255,255,255,0.65)"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface SplashScreenProps {
  durationMs?: number;
  onFinish: () => void;
}

export function SplashScreen({ durationMs = 5000, onFinish }: SplashScreenProps) {
  const [exiting, setExiting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(Math.ceil(durationMs / 1000));

  useEffect(() => {
    const fadeLeadMs = 450;
    const fadeTimer = window.setTimeout(() => {
      setExiting(true);
    }, Math.max(0, durationMs - fadeLeadMs));

    const finishTimer = window.setTimeout(() => {
      onFinish();
    }, durationMs);

    const tickTimer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 1 ? prev - 1 : 1));
    }, 1000);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(finishTimer);
      window.clearInterval(tickTimer);
    };
  }, [durationMs, onFinish]);

  return (
    <div
      className={`fixed inset-0 z-[100] app-ambient-bg flex flex-col items-center justify-center px-6 transition-opacity duration-500 ease-out ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Batterlife loading screen"
    >
      <div className="flex flex-col items-center text-center animate-splash-pop">
        {/* Big prominent glowing web logo */}
        <div className="relative">
          <div
            aria-hidden="true"
            className="absolute inset-0 -m-4 rounded-full bg-teal-500/25 dark:bg-teal-400/25 blur-3xl"
          />
          <div className="relative rounded-[36px] sm:rounded-[44px] p-2 bg-white/55 dark:bg-white/10 backdrop-blur-md shadow-[0_24px_64px_rgba(15,118,110,0.34)] dark:shadow-[0_24px_70px_rgba(20,184,166,0.28)] border border-white/60 dark:border-white/15">
            <BatterLifeLogoMark className="h-36 w-36 sm:h-48 sm:w-48" />
          </div>
        </div>

        {/* Big bold website name */}
        <h1 className="mt-7 font-display text-5xl sm:text-7xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">
          Batterlife
        </h1>

        <p className="mt-3 text-sm sm:text-base font-medium text-slate-600 dark:text-slate-300 max-w-xs sm:max-w-md">
          Know how much you can safely spend today
        </p>

        {/* Smooth 5-second progress bar + live countdown */}
        <div className="mt-8 w-52 sm:w-64 h-2 rounded-full bg-slate-900/10 dark:bg-white/15 overflow-hidden">
          <div
            className="h-full w-full rounded-full bg-gradient-to-r from-[#0F766E] via-[#0D9488] to-[#10B981] origin-left animate-splash-progress"
            style={{ animationDuration: `${durationMs}ms` }}
          />
        </div>
        <p className="mt-2.5 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
          Starting in {secondsLeft}s…
        </p>
      </div>
    </div>
  );
}
