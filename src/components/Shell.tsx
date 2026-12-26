import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Check,
  LayoutDashboard,
  Moon,
  Palette,
  Plus,
  Repeat,
  Settings,
  Sun,
  Wallet,
} from 'lucide-react';
import { AppView, THEME_OPTIONS, ThemeMode, isDarkTheme } from '../types/finance';
import { formatShortDate } from '../lib/dates';
import { BatterLifeLogoMark } from './SplashScreen';

interface ShellProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  today: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSetTheme?: (theme: ThemeMode) => void;
  onQuickAddOpen: () => void;
  alertCount: number;
  renewalAlertCount: number;
  children: React.ReactNode;
}

const NAV_ITEMS: {
  id: AppView;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Home', mobileLabel: 'Home', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', mobileLabel: 'Ledger', icon: ArrowLeftRight },
  { id: 'subscriptions', label: 'Subscriptions', mobileLabel: 'Subs', icon: Repeat },
  { id: 'budgets', label: 'Budgets', mobileLabel: 'Budgets', icon: Wallet },
  { id: 'insights', label: 'Insights', mobileLabel: 'Insights', icon: BarChart3 },
];

export function Shell({
  activeView,
  onNavigate,
  today,
  theme,
  onToggleTheme,
  onSetTheme,
  onQuickAddOpen,
  alertCount,
  renewalAlertCount,
  children,
}: ShellProps) {
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!themeMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setThemeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [themeMenuOpen]);

  const currentIsDark = isDarkTheme(theme);

  return (
    <div className="min-h-screen app-ambient-bg text-[#0F172A] dark:text-[#F1F5F9] flex flex-col">
      {/* Compact Frosted Top App Bar (52px mobile / 58px tablet+) */}
      <header className="sticky top-0 z-30 h-[52px] sm:h-[58px] border-b border-slate-200/70 dark:border-slate-800/70 bg-white/82 dark:bg-[#0B1017]/82 backdrop-blur-xl">
        <div className="mx-auto flex h-full w-full max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => onNavigate('overview')}
            className="inline-flex items-center gap-2.5 text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] rounded-xl"
          >
            <BatterLifeLogoMark className="h-8 w-8 sm:h-9 sm:w-9 shrink-0" />
            Batterlife
          </button>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="hidden sm:inline-flex min-h-[38px] items-center rounded-xl px-3 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 transition-colors cursor-pointer whitespace-nowrap"
              title="Change app reference date in Settings"
            >
              {formatShortDate(today)}
            </button>

            {/* Quick Theme Mode Switcher */}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => (onSetTheme ? setThemeMenuOpen((v) => !v) : onToggleTheme())}
                className={`min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-full active:scale-[0.94] transition-all cursor-pointer ${
                  themeMenuOpen
                    ? 'bg-purple-100 text-[#8C308C] dark:bg-purple-950/70 dark:text-purple-200'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
                aria-label="Choose theme mode"
                aria-expanded={themeMenuOpen}
                title="Change theme mode"
              >
                {theme === 'light' ? (
                  <Sun className="h-[19px] w-[19px]" />
                ) : theme === 'dark' ? (
                  <Moon className="h-[19px] w-[19px]" />
                ) : (
                  <Palette className="h-[19px] w-[19px]" />
                )}
              </button>

              {themeMenuOpen && onSetTheme && (
                <div
                  role="menu"
                  aria-label="Theme modes"
                  className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white/95 dark:bg-[#141C27]/96 backdrop-blur-xl shadow-xl p-2 z-50 animate-fade-in"
                >
                  <div className="px-2.5 pt-1 pb-2 flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Theme Mode
                    </span>
                    <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
                      {currentIsDark ? 'Dark' : 'Light'}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    {THEME_OPTIONS.map((opt) => {
                      const active = theme === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={active}
                          onClick={() => {
                            onSetTheme(opt.id);
                            setThemeMenuOpen(false);
                          }}
                          className={`w-full min-h-[38px] flex items-center justify-between gap-2.5 rounded-xl px-2.5 py-1.5 text-left transition-colors cursor-pointer ${
                            active
                              ? 'bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white font-semibold'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="h-5 w-5 shrink-0 rounded-full border border-black/15 dark:border-white/25 shadow-xs relative overflow-hidden"
                              style={{ backgroundColor: opt.swatch }}
                              aria-hidden="true"
                            >
                              <span
                                className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-tl-full"
                                style={{ backgroundColor: opt.accent }}
                              />
                            </span>
                            <span className="truncate text-xs">
                              {opt.label}
                              <span className="ml-1.5 text-[10px] font-normal text-slate-400 dark:text-slate-400">
                                {opt.description}
                              </span>
                            </span>
                          </span>
                          {active && (
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#0F766E] dark:text-teal-300" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('settings')}
              aria-current={activeView === 'settings' ? 'page' : undefined}
              className={`min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-full active:scale-[0.94] transition-all cursor-pointer ${
                activeView === 'settings'
                  ? 'bg-teal-50 text-[#0F766E] dark:bg-teal-950/70 dark:text-teal-300'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              aria-label="Settings"
              title="Settings"
            >
              <Settings className="h-[19px] w-[19px]" />
            </button>

            <button
              type="button"
              onClick={onQuickAddOpen}
              className="ml-1 min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-[#0F766E] hover:bg-[#0D9488] dark:bg-teal-500 dark:hover:bg-teal-400 dark:text-slate-950 px-4 text-xs font-semibold text-white shadow-sm active:scale-[0.96] transition-all cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>
        </div>
      </header>

      {/* Main Mobile-Web Scrollable Canvas */}
      <main className="flex-1 w-full pb-24 sm:pb-28">
        <div className="mx-auto w-full max-w-4xl px-4 py-5 sm:px-6 sm:py-6">
          {children}
        </div>
      </main>

      {/* Fixed Mobile-Web Bottom Dock Navigation (58px mobile; floating rounded dock on sm+) */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-30 h-[58px] sm:h-[64px] sm:bottom-4 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-[calc(100%-2rem)] sm:max-w-lg grid grid-cols-5 items-center bg-white/92 dark:bg-[#141C27]/92 backdrop-blur-xl border-t sm:border border-slate-200/75 dark:border-slate-800/80 sm:rounded-3xl sm:shadow-[0_12px_36px_rgba(15,23,42,0.12)] dark:sm:shadow-[0_14px_40px_rgba(0,0,0,0.55)] safe-area-bottom"
        aria-label="Primary navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          const badge =
            item.id === 'budgets'
              ? alertCount
              : item.id === 'subscriptions'
                ? renewalAlertCount
                : 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-2xl active:scale-[0.95] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
                active
                  ? 'text-[#0F766E] dark:text-teal-300 font-semibold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 font-medium'
              }`}
            >
              <span
                className={`relative inline-flex items-center justify-center h-7 w-11 rounded-xl transition-colors ${
                  active ? 'bg-teal-500/12 dark:bg-teal-400/15' : ''
                }`}
              >
                <Icon className="h-[18px] w-[18px]" />
                {badge > 0 && (
                  <span
                    className="absolute -top-0.5 right-1.5 text-[10px] font-mono tabular-nums font-bold text-amber-700 dark:text-amber-300 leading-none"
                    aria-label={`${badge} alert${badge === 1 ? '' : 's'}`}
                  >
                    {badge}
                  </span>
                )}
              </span>
              <span className="text-[10px] sm:text-[11px] leading-none tracking-tight truncate max-w-full px-1">
                {item.mobileLabel}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
