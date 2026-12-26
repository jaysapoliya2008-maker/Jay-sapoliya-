import React, { useEffect, useRef, useState } from 'react';
import {
  Database,
  Download,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CURRENCIES,
  CurrencyCode,
  SpendWiseData,
  THEME_OPTIONS,
  ThemeMode,
} from '../types/finance';
import { getSystemToday, isValidYMD } from '../lib/dates';
import { triggerDownload } from '../lib/csv';

interface SettingsViewProps {
  data: SpendWiseData;
  today: string;
  currency: CurrencyCode;
  theme: ThemeMode;
  onSetToday: (newToday: string) => void;
  onSetCurrency: (currency: CurrencyCode) => void;
  onSetTheme: (theme: ThemeMode) => void;
  onLoadDemo: () => void;
  onRequestClearAll: () => void;
  onRestoreJson: (jsonText: string) => { ok: boolean; error?: string };
}

export function SettingsView({
  data,
  today,
  currency,
  theme,
  onSetToday,
  onSetCurrency,
  onSetTheme,
  onLoadDemo,
  onRequestClearAll,
  onRestoreJson,
}: SettingsViewProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [dateInput, setDateInput] = useState(today);
  const [dateError, setDateError] = useState('');
  const [restoreError, setRestoreError] = useState('');

  useEffect(() => {
    setDateInput(today);
  }, [today]);

  const handleApplyDate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidYMD(dateInput)) {
      setDateError('Enter a valid local date in YYYY-MM-DD format.');
      return;
    }
    setDateError('');
    onSetToday(dateInput);
  };

  const handleResetToSystemToday = () => {
    const sys = getSystemToday();
    setDateInput(sys);
    setDateError('');
    onSetToday(sys);
  };

  const handleBackupJson = () => {
    const payload = JSON.stringify(data, null, 2);
    triggerDownload(payload, `batterlife-backup-${today}.json`, 'application/json;charset=utf-8;');
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const res = onRestoreJson(content);
      if (!res.ok) {
        setRestoreError(res.error ?? 'Failed to restore backup.');
      } else {
        setRestoreError('');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          All data is stored locally in your browser using integer minor units (paise/cents) and local dates.
        </p>
      </div>

      {/* App-wide "Today" Reference Date */}
      <section className="glass-card p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Reference date (&ldquo;Today&rdquo;)
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Every calculation — Safe to Spend, month-end forecast, subscription renewal countdowns, carry-over cutoff, and insights — uses this date.
          </p>
        </div>

        <form onSubmit={handleApplyDate} className="flex flex-col sm:flex-row sm:items-center gap-3">
          <input
            type="date"
            value={dateInput}
            onChange={(e) => {
              setDateInput(e.target.value);
              if (dateError) setDateError('');
            }}
            aria-label="App reference today date"
            className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
          />
          <button
            type="submit"
            className="min-h-[42px] rounded-xl bg-[#0F766E] hover:bg-[#115E59] dark:bg-teal-600 dark:hover:bg-teal-500 px-4 py-2 text-sm font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            Apply date
          </button>
          <button
            type="button"
            onClick={handleResetToSystemToday}
            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Use system today
          </button>
        </form>
        {dateError && <p className="text-xs text-red-700 dark:text-red-400">{dateError}</p>}
      </section>

      {/* Currency & Appearance */}
      <section className="glass-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Currency
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Changes symbol and number grouping across the app without altering stored amounts.
            </p>
          </div>
          <select
            value={currency}
            onChange={(e) => onSetCurrency(e.target.value as CurrencyCode)}
            aria-label="Currency selector"
            className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
          >
            {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
              <option key={code} value={code}>
                {CURRENCIES[code].label}
              </option>
            ))}
          </select>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Appearance &amp; Theme Mode
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Choose from Light, Sunset, Dark, Plum, Ocean, or Forest mode.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {THEME_OPTIONS.map((opt) => {
              const active = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSetTheme(opt.id)}
                  aria-pressed={active}
                  className={`min-h-[60px] rounded-2xl border p-2.5 text-left transition-all active:scale-[0.98] cursor-pointer flex items-center gap-2.5 ${
                    active
                      ? 'border-[#0F766E] dark:border-teal-400 bg-teal-50/70 dark:bg-teal-950/40 shadow-xs'
                      : 'border-slate-200 dark:border-slate-700/80 bg-white/70 dark:bg-slate-900/40 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <span
                    className="h-8 w-8 shrink-0 rounded-xl border border-black/15 dark:border-white/20 shadow-xs relative overflow-hidden"
                    style={{ backgroundColor: opt.swatch }}
                    aria-hidden="true"
                  >
                    <span
                      className="absolute bottom-0 right-0 h-4 w-4 rounded-tl-xl"
                      style={{ backgroundColor: opt.accent }}
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-1 text-xs font-bold text-slate-900 dark:text-white">
                      {opt.label}
                      {active && (
                        <span className="text-[10px] font-semibold text-[#0F766E] dark:text-teal-300">
                          On
                        </span>
                      )}
                    </span>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {opt.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* JSON Backup & Restore */}
      <section className="glass-card p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            JSON backup & restore
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Save a complete local snapshot including transactions, subscriptions, budgets, goals, and settings.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleBackupJson}
            className="min-h-[42px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Download JSON backup
          </button>

          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            onChange={handleRestoreFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="min-h-[42px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            Restore from JSON
          </button>
        </div>
        {restoreError && <p className="text-xs text-red-700 dark:text-red-400">{restoreError}</p>}
      </section>

      {/* Demo Data & Clear All */}
      <section className="glass-card p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Demo data & reset
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Load 6 months of realistic records (warning budget, exceeded budget, renewal due soon, yearly plans, and carry-over history) or wipe all records.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onLoadDemo}
            className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] dark:bg-teal-600 dark:hover:bg-teal-500 px-4 py-2 text-sm font-medium text-white transition-colors cursor-pointer"
          >
            <Database className="h-4 w-4" />
            Load demo data (6 months)
          </button>
          <button
            type="button"
            onClick={onRequestClearAll}
            className="min-h-[42px] inline-flex items-center gap-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/60 px-4 py-2 text-sm font-medium text-red-700 dark:text-red-400 transition-colors cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            Clear all data
          </button>
        </div>
      </section>
    </div>
  );
}
