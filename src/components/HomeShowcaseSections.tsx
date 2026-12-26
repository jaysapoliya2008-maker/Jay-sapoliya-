import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bell,
  CalendarClock,
  Check,
  Database,
  Download,
  FileSpreadsheet,
  Info,
  Lock,
  Quote,
  RefreshCw,
  Repeat,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Upload,
  Wallet,
} from 'lucide-react';
import { AppView, CurrencyCode } from '../types/finance';
import { triggerDownload } from '../lib/csv';
import { formatMoney } from '../lib/money';
import { MonthLast5Window, TopicAlert } from '../lib/topicAlerts';

interface HomeShowcaseSectionsProps {
  today: string;
  currency: CurrencyCode;
  safeToSpendPerDay: number;
  monthlyBurn: number;
  projectedMonthEndTotal?: number;
  topicAlerts: TopicAlert[];
  alertsWindow: MonthLast5Window;
  onOpenDailyAlerts: () => void;
  onNavigate: (view: AppView) => void;
  onLoadDemo: () => void;
  onOpenCsvImport: () => void;
}

function NumberBadge({ num, side }: { num: number; side: 'left' | 'right' }) {
  return (
    <span
      className={`absolute -bottom-5 z-20 inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#B84CB8] to-[#8C308C] text-white font-display text-xl sm:text-2xl font-bold tabular-nums ring-[2.5px] ring-white shadow-[0_6px_16px_rgba(46,34,58,0.4)] ${
        side === 'left' ? 'left-3.5 sm:left-4' : 'right-3.5 sm:right-4'
      }`}
      aria-hidden="true"
    >
      {num}
    </span>
  );
}

function BannerCaptionBar({
  label,
  sub,
  tone,
  badgeSide,
  alert,
  onAlertClick,
}: {
  label: string;
  sub?: string;
  tone: 'dark' | 'light';
  badgeSide: 'left' | 'right';
  alert?: TopicAlert;
  onAlertClick: () => void;
}) {
  const isDark = tone === 'dark';
  const Icon =
    alert?.severity === 'urgent' || alert?.severity === 'warning'
      ? AlertTriangle
      : alert?.severity === 'reminder'
        ? Info
        : ShieldCheck;

  const alertColor = isDark
    ? alert?.severity === 'urgent'
      ? 'text-rose-200 bg-rose-500/25 border-rose-300/30'
      : alert?.severity === 'warning'
        ? 'text-amber-100 bg-amber-500/25 border-amber-300/30'
        : alert?.severity === 'reminder'
          ? 'text-sky-100 bg-sky-500/25 border-sky-300/30'
          : 'text-emerald-100 bg-emerald-500/20 border-emerald-300/30'
    : alert?.severity === 'urgent'
      ? 'text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/45 border-red-200/80 dark:border-red-900/60'
      : alert?.severity === 'warning'
        ? 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/45 border-amber-200/80 dark:border-amber-900/60'
        : alert?.severity === 'reminder'
          ? 'text-sky-800 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/45 border-sky-200/80 dark:border-sky-900/60'
          : 'text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200/80 dark:border-emerald-800/60';

  return (
    <div
      className={`relative px-4 pt-3.5 pb-3 ${
        isDark
          ? 'bg-[#2E223A] text-white'
          : 'bg-[#F3F1F5] dark:bg-[#1E1727] text-[#1D1624] dark:text-white border-t border-black/5 dark:border-white/10'
      }`}
    >
      <div
        className={`flex items-center justify-between gap-2 ${
          badgeSide === 'left' ? 'pl-14 sm:pl-15' : 'pr-14 sm:pr-15'
        }`}
      >
        <div className="min-w-0">
          <h3 className="font-display text-sm sm:text-base font-extrabold tracking-wide uppercase leading-tight truncate">
            {label}
          </h3>
          {sub && (
            <p
              className={`text-[11px] truncate ${
                isDark ? 'text-purple-100/75' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {sub}
            </p>
          )}
        </div>
        <ArrowRight
          className={`h-4 w-4 shrink-0 opacity-75 transition-transform group-hover:translate-x-0.5 ${
            isDark ? 'text-purple-200' : 'text-[#8C308C] dark:text-purple-300'
          }`}
        />
      </div>

      {alert && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onAlertClick();
          }}
          className={`mt-2.5 w-full text-left rounded-xl border px-3 py-1.5 flex items-start gap-2 transition-opacity hover:opacity-90 cursor-pointer ${alertColor}`}
        >
          <Icon className="h-3.5 w-3.5 mt-0.5 shrink-0" />
          <div className="min-w-0 text-[11px] leading-snug">
            <span className="font-semibold">{alert.severityLabel}</span>
            <span aria-hidden="true"> · </span>
            <span className="font-mono opacity-85">{alert.startedLabel} · Daily: </span>
            <span>{alert.message}</span>
          </div>
        </button>
      )}
    </div>
  );
}

export function HomeShowcaseSections({
  today,
  currency,
  safeToSpendPerDay,
  monthlyBurn,
  projectedMonthEndTotal = 0,
  topicAlerts,
  alertsWindow,
  onOpenDailyAlerts,
  onNavigate,
  onLoadDemo,
  onOpenCsvImport,
}: HomeShowcaseSectionsProps) {
  const getAlert = (num: number) =>
    alertsWindow.isActive ? topicAlerts.find((a) => a.topicNumber === num) : undefined;

  const handleDownloadStarterCsv = (e: React.MouseEvent) => {
    e.stopPropagation();
    const template = [
      'date,type,category,amount,note',
      `${today},income,Income,65000,"Monthly salary"`,
      `${today},expense,Food,320,"Lunch, coffee & snacks"`,
      `${today},expense,Travel,450,"City commute & cab"`,
      `${today},expense,Bills,999,"Home fiber internet"`,
      `${today},expense,Shopping,1250,"Desk essentials"`,
    ].join('\r\n');
    triggerDownload(template, `batterlife-starter-template-${today}.csv`, 'text/csv;charset=utf-8;');
  };

  return (
    <div className="space-y-4 pt-1">
      {/* Compact Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#B84CB8] to-[#8C308C] text-white text-xs font-bold">
              8
            </span>
            Explore All 8 Features
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {alertsWindow.isActive
              ? `Month-end alerts active (${alertsWindow.windowLabel})`
              : `Alerts only show in the last 5 days (${alertsWindow.windowLabel})`}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenDailyAlerts}
          className="min-h-[40px] inline-flex items-center gap-2 rounded-full bg-[#2E223A] hover:bg-[#3E2E4E] text-white px-4 py-2 text-xs font-semibold shadow-sm active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap"
        >
          <Bell className={`h-3.5 w-3.5 ${alertsWindow.isActive ? 'text-[#E8A2E8]' : 'text-purple-200/60'}`} />
          {alertsWindow.isActive
            ? `Alerts (${topicAlerts.length})`
            : `Alerts · ${alertsWindow.daysUntilStart}d`}
        </button>
      </div>

      {/* Iconic 2-Column Editorial Collage (1–4 left column with dark plum bars, 5–8 right column with crisp light bars) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
        {/* LEFT COLUMN: 1–4 */}
        <div className="flex flex-col gap-4">
          {/* 1: Expenses & Income — Ocean Blue Header Banner */}
          <article
            onClick={() => onNavigate('transactions')}
            className="group rounded-2xl overflow-hidden shadow-[0_10px_28px_rgba(46,34,58,0.16)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)] cursor-pointer transition-transform active:scale-[0.99]"
          >
            <div className="relative bg-gradient-to-br from-[#0284C7] via-[#0369A1] to-[#0B4F8A] px-5 pt-4 pb-8 text-white overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/12 blur-2xl"
              />
              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold tracking-wide text-sky-100/90 border-b border-white/15 pb-2.5">
                <span className="inline-flex items-center gap-1.5">
                  <Wallet className="h-3.5 w-3.5" />
                  BATTERLIFE LEDGER
                </span>
                <span className="rounded-full bg-rose-500 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  Live
                </span>
              </div>
              <div className="mt-4">
                <p className="text-lg sm:text-xl font-bold leading-snug">
                  Track every expense &amp; income
                </p>
                <p className="mt-1 text-xs text-sky-100/90 leading-relaxed max-w-sm">
                  Add, edit, delete, search, and filter by category, type, or date range.
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-semibold">
                  {['Food', 'Travel', 'Rent', 'Shopping', 'Bills', 'Other', 'Income'].map((c) => (
                    <span
                      key={c}
                      className="rounded-full bg-white/18 px-2.5 py-0.5 text-white backdrop-blur-xs"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>
              <NumberBadge num={1} side="left" />
            </div>
            <BannerCaptionBar
              label="Expenses & Income"
              sub="Full search, edit & category filters"
              tone="dark"
              badgeSide="left"
              alert={getAlert(1)}
              onAlertClick={onOpenDailyAlerts}
            />
          </article>

          {/* 2: Subscriptions — Moody Charcoal Hero Banner with Pill CTA */}
          <article
            onClick={() => onNavigate('subscriptions')}
            className="group rounded-2xl overflow-hidden shadow-[0_10px_28px_rgba(46,34,58,0.16)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)] cursor-pointer transition-transform active:scale-[0.99]"
          >
            <div className="relative bg-gradient-to-br from-[#3A313D] via-[#4B3A42] to-[#231D29] px-5 pt-7 pb-9 text-center text-white overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(255,215,170,0.14),transparent_60%)]"
              />
              <div className="relative z-10 max-w-sm mx-auto">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-amber-200/90">
                  <Repeat className="h-3.5 w-3.5" />
                  Monthly &amp; Yearly Plans
                </p>
                <p className="mt-2 font-display text-xl sm:text-2xl font-bold leading-tight">
                  Stop Forgotten Subscription Charges
                </p>
                <p className="mt-2 text-xs text-stone-200/85 font-mono tabular-nums">
                  Active monthly burn: <strong className="text-white">{formatMoney(monthlyBurn, currency)}/mo</strong>
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-white/55 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-white group-hover:bg-white/15 transition-colors">
                  <CalendarClock className="h-3.5 w-3.5" />
                  Check 7-Day Renewals
                </span>
              </div>
              <NumberBadge num={2} side="right" />
            </div>
            <BannerCaptionBar
              label="Subscription Tracker"
              sub="Monthly burn & 7-day renewal alerts"
              tone="dark"
              badgeSide="right"
              alert={getAlert(2)}
              onAlertClick={onOpenDailyAlerts}
            />
          </article>

          {/* 3: Budgets & Safe-to-Spend — Crisp White Canvas with 3 Mini Tiles */}
          <article
            onClick={() => onNavigate('budgets')}
            className="group rounded-2xl overflow-hidden shadow-[0_10px_28px_rgba(46,34,58,0.14)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)] cursor-pointer transition-transform active:scale-[0.99]"
          >
            <div className="relative bg-white dark:bg-[#191620] px-5 pt-5 pb-9 text-center">
              <p className="font-display text-lg font-extrabold text-[#1E1B24] dark:text-white">
                Budgets &amp; Safe-to-Spend
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Daily limit:{' '}
                <strong className="font-mono tabular-nums text-[#0F766E] dark:text-teal-300">
                  {formatMoney(safeToSpendPerDay, currency)}/day
                </strong>
              </p>

              <div className="mt-4 grid grid-cols-3 gap-2">
                <div className="rounded-lg bg-gradient-to-br from-[#2B3A42] to-[#111827] px-2 py-4 text-white">
                  <p className="font-mono text-sm font-bold text-amber-300">80%</p>
                  <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-200">
                    Warning
                  </p>
                </div>
                <div className="rounded-lg bg-gradient-to-br from-[#6B2737] to-[#2F1119] px-2 py-4 text-white">
                  <p className="font-mono text-sm font-bold text-rose-200">100%</p>
                  <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-rose-100">
                    Exceeded
                  </p>
                </div>
                <div className="rounded-lg bg-gradient-to-br from-[#0F766E] to-[#064E3B] px-2 py-4 text-white">
                  <p className="font-mono text-sm font-bold text-emerald-200">LIVE</p>
                  <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-50">
                    Safe/Day
                  </p>
                </div>
              </div>
              <NumberBadge num={3} side="left" />
            </div>
            <BannerCaptionBar
              label="Value & Safe-to-Spend"
              sub="80% warning, 100% exceeded alerts"
              tone="dark"
              badgeSide="left"
              alert={getAlert(3)}
              onAlertClick={onOpenDailyAlerts}
            />
          </article>

          {/* 4: Carry-Over & Auto-Recalc — Split White Editorial Card */}
          <article
            onClick={() => onNavigate('budgets')}
            className="group rounded-2xl overflow-hidden shadow-[0_10px_28px_rgba(46,34,58,0.16)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)] cursor-pointer transition-transform active:scale-[0.99]"
          >
            <div className="relative bg-gradient-to-r from-[#2D353A] via-[#3A4348] to-[#242B2F] px-3 pt-4 pb-8">
              <div className="rounded-lg bg-white dark:bg-[#191620] p-4 grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-3 items-center shadow-md">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                    Auto-Sync
                  </span>
                  <p className="font-display text-lg font-extrabold leading-tight text-slate-900 dark:text-white uppercase">
                    Carry Over
                  </p>
                  <RefreshCw className="mt-2 h-4 w-4 text-[#0F766E] dark:text-teal-300" />
                </div>
                <div className="space-y-1.5 text-[11px] text-slate-700 dark:text-slate-300">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    Balances recalculate from your full history.
                  </p>
                  <div className="grid grid-cols-2 gap-x-2 gap-y-1 pt-0.5">
                    {[
                      'Unused carries in',
                      'Overspend deducts',
                      'Old edits cascade',
                      'Never stale',
                    ].map((pt) => (
                      <span key={pt} className="inline-flex items-center gap-1 text-[10px]">
                        <Check className="h-3 w-3 text-[#8C308C] dark:text-purple-300 shrink-0" />
                        {pt}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <NumberBadge num={4} side="right" />
            </div>
            <BannerCaptionBar
              label="Carry-Over & Recalc"
              sub="Instant recalculation on every edit"
              tone="dark"
              badgeSide="right"
              alert={getAlert(4)}
              onAlertClick={onOpenDailyAlerts}
            />
          </article>
        </div>

        {/* RIGHT COLUMN: 5–8 */}
        <div className="flex flex-col gap-4">
          {/* 5: Month-End Forecast — Warm Ochre Gold Split Banner */}
          <article
            onClick={() => onNavigate('insights')}
            className="group rounded-2xl overflow-hidden shadow-[0_10px_28px_rgba(46,34,58,0.14)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)] cursor-pointer transition-transform active:scale-[0.99]"
          >
            <div className="relative grid grid-cols-[38%_62%] min-h-[178px]">
              <div className="bg-gradient-to-br from-[#2B2621] to-[#4A3B2D] p-3.5 pb-8 flex flex-col justify-center text-amber-50">
                <TrendingUp className="h-6 w-6 text-amber-300 mb-2" />
                <p className="font-mono text-sm font-bold tabular-nums text-white mb-1">
                  {formatMoney(projectedMonthEndTotal, currency)}
                </p>
                <p className="font-mono text-[9.5px] leading-relaxed text-amber-100/85">
                  (Variable ÷ Day × Days) + Recurring + Unpaid Subs
                </p>
              </div>
              <div className="bg-gradient-to-br from-[#C8962E] to-[#A67518] px-4 pt-5 pb-9 text-white flex flex-col justify-center">
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-100">
                  Live Projection
                </span>
                <p className="mt-1 font-display text-lg font-extrabold leading-tight">
                  Month-End Forecast Engine
                </p>
                <p className="mt-1.5 text-[11px] text-amber-50/95 leading-snug">
                  Never double-counts yearly or paused subscriptions.
                </p>
                <span className="mt-3 self-start rounded-md bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-[#8A5F0E] shadow-xs">
                  See Forecast
                </span>
              </div>
              <NumberBadge num={5} side="left" />
            </div>
            <BannerCaptionBar
              label="Month-End Forecast"
              sub="Zero double-counting projection"
              tone="light"
              badgeSide="left"
              alert={getAlert(5)}
              onAlertClick={onOpenDailyAlerts}
            />
          </article>

          {/* 6: Smart Insights & Analytics — Royal Indigo Quote/Proof Banner */}
          <article
            onClick={() => onNavigate('insights')}
            className="group rounded-2xl overflow-hidden shadow-[0_10px_28px_rgba(46,34,58,0.14)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)] cursor-pointer transition-transform active:scale-[0.99]"
          >
            <div className="relative bg-gradient-to-br from-[#2B4380] via-[#314A96] to-[#23326B] px-5 pt-6 pb-9 text-center text-white overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-8 -top-8 h-32 w-32 rounded-full bg-sky-300/15 blur-2xl"
              />
              <span className="text-[10px] font-bold uppercase tracking-widest text-sky-200/90">
                Smart Insights
              </span>
              <p className="mt-1 font-display text-lg sm:text-xl font-bold">
                What Your Money Says
              </p>
              <div className="mt-2.5 flex justify-center">
                <Quote className="h-4 w-4 text-sky-200/75" />
              </div>
              <p className="mt-1 text-xs text-sky-50/90 italic max-w-xs mx-auto leading-relaxed">
                Donut breakdown, 6-month trend line, top categories bar chart &amp; safe zero-month comparisons.
              </p>
              <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white">
                <BarChart3 className="h-3.5 w-3.5 text-sky-200" />
                Open 3 Interactive Charts
              </div>
              <NumberBadge num={6} side="right" />
            </div>
            <BannerCaptionBar
              label="Insights & Analytics"
              sub="Visual trends & spending insights"
              tone="light"
              badgeSide="right"
              alert={getAlert(6)}
              onAlertClick={onOpenDailyAlerts}
            />
          </article>

          {/* 7: CSV Import & Export — Warm Ember Badge-Grid Banner */}
          <article
            onClick={() => onNavigate('transactions')}
            className="group rounded-2xl overflow-hidden shadow-[0_10px_28px_rgba(46,34,58,0.14)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)] cursor-pointer transition-transform active:scale-[0.99]"
          >
            <div className="relative bg-gradient-to-br from-[#23140F] via-[#592914] to-[#1A0D09] px-4 pt-5 pb-9 text-center text-white overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_80%,rgba(249,115,22,0.28),transparent_48%),radial-gradient(circle_at_88%_30%,rgba(234,88,12,0.22),transparent_45%)]"
              />
              <div className="relative z-10">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-amber-200/90">
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  Formula-Safe CSV
                </span>
                <p className="mt-1 font-display text-lg font-extrabold">
                  Clean Import &amp; One-Click Export
                </p>

                <div className="mt-3 grid grid-cols-4 gap-1.5 max-w-xs mx-auto font-mono text-[9px] font-bold">
                  {[
                    ['DATE', 'YYYY-MM-DD'],
                    ['TYPE', 'EXP / INC'],
                    ['DEDUP', 'EXACT 5-FLD'],
                    ['GUARD', 'NO INJ'],
                  ].map(([title, sub]) => (
                    <div
                      key={title}
                      className="rounded border border-amber-300/45 bg-black/35 px-1.5 py-1.5 leading-tight"
                    >
                      <div className="text-amber-300">{title}</div>
                      <div className="text-[8px] text-amber-50/80 mt-0.5">{sub}</div>
                    </div>
                  ))}
                </div>

                <div className="mt-3.5 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadStarterCsv}
                    className="min-h-[34px] inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/35 px-3 text-[11px] font-semibold text-white cursor-pointer transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Starter CSV
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenCsvImport();
                    }}
                    className="min-h-[34px] inline-flex items-center gap-1.5 rounded-full bg-amber-400 hover:bg-amber-300 px-3 text-[11px] font-bold text-[#1A0D09] cursor-pointer transition-colors"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Import CSV
                  </button>
                </div>
              </div>
              <NumberBadge num={7} side="left" />
            </div>
            <BannerCaptionBar
              label="CSV Import & Export"
              sub="Validated, deduped & spreadsheet-safe"
              tone="light"
              badgeSide="left"
              alert={getAlert(7)}
              onAlertClick={onOpenDailyAlerts}
            />
          </article>

          {/* 8: Demo-Ready Product — Bright Gallery Card with 3 Mini Story Cards */}
          <article
            onClick={() => onNavigate('settings')}
            className="group rounded-2xl overflow-hidden shadow-[0_10px_28px_rgba(46,34,58,0.14)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)] cursor-pointer transition-transform active:scale-[0.99]"
          >
            <div className="relative bg-white dark:bg-[#191620] px-4 pt-5 pb-9 text-center">
              <p className="font-display text-xs font-extrabold uppercase tracking-widest text-[#0F766E] dark:text-teal-300 flex items-center justify-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                Demo-Ready Product
              </p>

              <div className="mt-3 grid grid-cols-3 gap-2 text-left">
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-50 dark:bg-slate-900">
                  <div className="h-10 bg-gradient-to-br from-[#0F766E] to-[#10B981] flex items-center justify-center text-white">
                    <Database className="h-4 w-4" />
                  </div>
                  <div className="p-2">
                    <p className="text-[10px] font-bold text-slate-900 dark:text-white leading-tight">
                      6-Mo Demo
                    </p>
                    <p className="text-[9px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                      Real alerts &amp; subs
                    </p>
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-50 dark:bg-slate-900">
                  <div className="h-10 bg-gradient-to-br from-[#8C308C] to-[#C084FC] flex items-center justify-center text-white">
                    <CalendarClock className="h-4 w-4" />
                  </div>
                  <div className="p-2">
                    <p className="text-[10px] font-bold text-slate-900 dark:text-white leading-tight">
                      Today Date
                    </p>
                    <p className="text-[9px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                      Test any month
                    </p>
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-50 dark:bg-slate-900">
                  <div className="h-10 bg-gradient-to-br from-[#2E223A] to-[#4F46E5] flex items-center justify-center text-white">
                    <Lock className="h-4 w-4" />
                  </div>
                  <div className="p-2">
                    <p className="text-[10px] font-bold text-slate-900 dark:text-white leading-tight">
                      Local Only
                    </p>
                    <p className="text-[9px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                      Survives reload
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onLoadDemo();
                }}
                className="mt-3.5 min-h-[36px] inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#EA580C] to-[#F59E0B] hover:opacity-95 px-5 text-[11px] font-bold uppercase tracking-wide text-white shadow-xs active:scale-[0.97] transition-all cursor-pointer"
              >
                <Database className="h-3.5 w-3.5" />
                Load Demo Data
              </button>
              <NumberBadge num={8} side="right" />
            </div>
            <BannerCaptionBar
              label="Authority & Demo Ready"
              sub="6-month demo, reset & custom Today date"
              tone="light"
              badgeSide="right"
              alert={getAlert(8)}
              onAlertClick={onOpenDailyAlerts}
            />
          </article>
        </div>
      </div>

      {/* Clean minimal privacy footer */}
      <footer className="pb-2 pt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <Lock className="h-3.5 w-3.5 text-[#8C308C] dark:text-purple-400" />
          Batterlife · Saved privately on your device
        </span>
        <span>Clarity before you spend</span>
      </footer>
    </div>
  );
}
