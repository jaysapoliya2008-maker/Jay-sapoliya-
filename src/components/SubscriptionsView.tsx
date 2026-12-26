import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  Calendar as CalendarIcon,
  Download,
  List,
  Pause,
  Pencil,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { CurrencyCode, Subscription } from '../types/finance';
import {
  addMonthsClamped,
  daysInMonth,
  diffDays,
  formatMonthLabel,
  formatRelativeRenewal,
  formatYMD,
  getFirstWeekdayOfMonth,
  monthKey,
  parseLocalDate,
  parseYM,
} from '../lib/dates';
import { isSubscriptionDueInMonth, getSubscriptionDateInMonth } from '../lib/finance';
import { exportSubscriptionsToCsv, triggerDownload } from '../lib/csv';
import { formatMoney } from '../lib/money';

interface SubscriptionsViewProps {
  today: string;
  currency: CurrencyCode;
  subscriptions: Subscription[];
  monthlyBurn: number;
  upcomingRenewals: { subscription: Subscription; daysUntil: number }[];
  onAddOpen: () => void;
  onEdit: (sub: Subscription) => void;
  onToggleStatus: (id: string) => void;
  onDelete: (id: string) => void;
  onMarkRenewed: (sub: Subscription) => void;
}

export function SubscriptionsView({
  today,
  currency,
  subscriptions,
  monthlyBurn,
  upcomingRenewals,
  onAddOpen,
  onEdit,
  onToggleStatus,
  onDelete,
  onMarkRenewed,
}: SubscriptionsViewProps) {
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [whatIfCancelIds, setWhatIfCancelIds] = useState<string[]>([]);

  const currentYM = monthKey(today);
  const { y, m } = parseYM(currentYM);
  const dim = daysInMonth(y, m);
  const firstWeekday = getFirstWeekdayOfMonth(currentYM);

  const activeCount = subscriptions.filter((s) => s.status === 'Active').length;
  const pausedCount = subscriptions.filter((s) => s.status === 'Paused').length;

  const annualBurn = useMemo(() => {
    return subscriptions.reduce((sum, s) => {
      if (s.status !== 'Active') return sum;
      return sum + (s.cycle === 'Yearly' ? s.amount : s.amount * 12);
    }, 0);
  }, [subscriptions]);

  const sortedSubs = useMemo(() => {
    return [...subscriptions].sort((a, b) => {
      if (a.status !== b.status) return a.status === 'Active' ? -1 : 1;
      return a.nextRenewalDate.localeCompare(b.nextRenewalDate);
    });
  }, [subscriptions]);

  const toggleWhatIf = (id: string) => {
    setWhatIfCancelIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const whatIfSavings = useMemo(() => {
    const selected = subscriptions.filter(
      (s) => s.status === 'Active' && whatIfCancelIds.includes(s.id)
    );
    const annual = selected.reduce(
      (sum, s) => sum + (s.cycle === 'Yearly' ? s.amount : s.amount * 12),
      0
    );
    const monthly = selected.reduce(
      (sum, s) => sum + (s.cycle === 'Monthly' ? s.amount : Math.round(s.amount / 12)),
      0
    );
    return { count: selected.length, annual, monthly };
  }, [subscriptions, whatIfCancelIds]);

  // Calendar mapping for current month (handles anchorDay clamping like 31 Jan -> 28/29 Feb!)
  const calendarMap = useMemo(() => {
    const map: Record<number, Subscription[]> = {};
    for (const sub of subscriptions) {
      if (!isSubscriptionDueInMonth(sub, currentYM)) continue;
      const effDate = getSubscriptionDateInMonth(sub, currentYM);
      const day = parseLocalDate(effDate).d;
      if (!map[day]) map[day] = [];
      map[day].push(sub);
    }
    return map;
  }, [subscriptions, currentYM]);

  const handleExport = () => {
    const csv = exportSubscriptionsToCsv(subscriptions);
    triggerDownload(csv, `batterlife-subscriptions-${today}.csv`, 'text/csv;charset=utf-8;');
  };

  const todayDayNum = parseLocalDate(today).d;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Subscriptions
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Active renewals due within 7 days are highlighted. Paused subscriptions never count toward burn or forecasts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800/80 p-1">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`min-h-[34px] inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`min-h-[34px] inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'calendar'
                  ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <CalendarIcon className="h-3.5 w-3.5" />
              Calendar
            </button>
          </div>

          <button
            type="button"
            onClick={handleExport}
            disabled={subscriptions.length === 0}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={onAddOpen}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] dark:bg-teal-600 dark:hover:bg-teal-500 px-4 py-2 text-xs font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            Add subscription
          </button>
        </div>
      </div>

      {/* Burn Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <section className="glass-card p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total monthly burn (Active only)
          </p>
          <div className="mt-2 font-mono tabular-nums text-3xl font-bold text-slate-900 dark:text-white">
            {formatMoney(monthlyBurn, currency)}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Yearly plans divided by 12
          </p>
        </section>

        <section className="glass-card p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Annualized commitment
          </p>
          <div className="mt-2 font-mono tabular-nums text-3xl font-bold text-slate-900 dark:text-white">
            {formatMoney(annualBurn, currency)}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {activeCount} active · {pausedCount} paused
          </p>
        </section>

        <section className="glass-card p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Due within 7 days
          </p>
          <div className="mt-2 font-mono tabular-nums text-3xl font-bold text-slate-900 dark:text-white">
            {upcomingRenewals.length}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {upcomingRenewals.length > 0
              ? `${formatMoney(
                  upcomingRenewals.reduce((s, r) => s + r.subscription.amount, 0),
                  currency
                )} upcoming`
              : 'All clear this week'}
          </p>
        </section>
      </div>

      {/* What-if Cancel Banner */}
      {whatIfSavings.count > 0 && (
        <section className="rounded-2xl border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/40 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in">
          <div>
            <p className="text-sm font-semibold text-teal-950 dark:text-teal-200">
              Cancel {whatIfSavings.count} selected subscription{whatIfSavings.count === 1 ? '' : 's'} and save{' '}
              <span className="font-mono tabular-nums">
                {formatMoney(whatIfSavings.annual, currency)}
              </span>{' '}
              per year
            </p>
            <p className="text-xs text-teal-800 dark:text-teal-300 mt-0.5 font-mono tabular-nums">
              That frees up {formatMoney(whatIfSavings.monthly, currency)}/month in your Safe to Spend budget.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setWhatIfCancelIds([])}
            className="min-h-[36px] self-start sm:self-auto rounded-lg border border-teal-300 dark:border-teal-700 px-3 text-xs font-medium text-teal-900 dark:text-teal-200 hover:bg-teal-100 dark:hover:bg-teal-900/50 transition-colors cursor-pointer"
          >
            Clear selection
          </button>
        </section>
      )}

      {/* List View */}
      {viewMode === 'list' ? (
        <section className="glass-card overflow-hidden">
          {sortedSubs.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                No subscriptions tracked yet
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Track monthly and yearly plans so Batterlife reserves upcoming renewals from your daily limit.
              </p>
              <button
                type="button"
                onClick={onAddOpen}
                className="mt-4 min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] dark:bg-teal-600 px-4 py-2 text-xs font-medium text-white cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add subscription
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {sortedSubs.map((sub) => {
                const daysUntil = diffDays(today, sub.nextRenewalDate);
                const isDueSoon = sub.status === 'Active' && daysUntil >= 0 && daysUntil <= 7;
                const isOverdue = sub.status === 'Active' && daysUntil < 0;
                const isPaused = sub.status === 'Paused';
                const isSelectedCancel = whatIfCancelIds.includes(sub.id);
                const annualValue = sub.cycle === 'Yearly' ? sub.amount : sub.amount * 12;
                const nextCyclePreview = addMonthsClamped(
                  sub.nextRenewalDate,
                  sub.cycle === 'Yearly' ? 12 : 1,
                  sub.anchorDay
                );

                return (
                  <div
                    key={sub.id}
                    className={`p-4 sm:p-5 transition-colors ${
                      isSelectedCancel
                        ? 'bg-teal-50/40 dark:bg-teal-950/20'
                        : isDueSoon
                          ? 'bg-amber-50/50 dark:bg-amber-950/20'
                          : isOverdue
                            ? 'bg-red-50/50 dark:bg-red-950/20'
                            : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/30'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-3 min-w-0">
                        {!isPaused && (
                          <input
                            type="checkbox"
                            checked={isSelectedCancel}
                            onChange={() => toggleWhatIf(sub.id)}
                            aria-label={`Simulate canceling ${sub.name} to save ${formatMoney(annualValue, currency)} per year`}
                            title={`Cancel simulator: save ${formatMoney(annualValue, currency)}/year`}
                            className="mt-1 h-4 w-4 rounded border-slate-300 text-[#0F766E] focus:ring-[#0F766E] cursor-pointer shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span
                              className={`text-sm font-semibold ${
                                isPaused
                                  ? 'text-slate-500 dark:text-slate-400 line-through'
                                  : 'text-slate-900 dark:text-white'
                              }`}
                            >
                              {sub.name}
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              · {sub.status}
                            </span>
                            {isDueSoon && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 dark:text-amber-300">
                                · <CalendarClock className="h-3.5 w-3.5" />
                                Due soon ({formatRelativeRenewal(today, sub.nextRenewalDate)})
                              </span>
                            )}
                            {isOverdue && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 dark:text-red-400">
                                · <CalendarClock className="h-3.5 w-3.5" />
                                {formatRelativeRenewal(today, sub.nextRenewalDate)}
                              </span>
                            )}
                          </div>

                          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span>{sub.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{sub.cycle}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              Renews {sub.nextRenewalDate}
                            </span>
                            {sub.anchorDay >= 29 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>Day {sub.anchorDay} anchor (clamps safely)</span>
                              </>
                            )}
                            {!isPaused && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  Cancel saves {formatMoney(annualValue, currency)}/yr
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pl-7 sm:pl-0">
                        <div className="text-left sm:text-right">
                          <div className="font-mono tabular-nums text-base font-bold text-slate-900 dark:text-white">
                            {formatMoney(sub.amount, currency)}
                          </div>
                          <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            {sub.cycle === 'Yearly'
                              ? `${formatMoney(Math.round(sub.amount / 12), currency)}/mo eq.`
                              : `${formatMoney(sub.amount * 12, currency)}/yr`}
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          {!isPaused && (isDueSoon || isOverdue) && (
                            <button
                              type="button"
                              onClick={() => onMarkRenewed(sub)}
                              title={`Mark renewed (advances to ${nextCyclePreview})`}
                              className="min-h-[34px] rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Mark paid
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onToggleStatus(sub.id)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer"
                            aria-label={isPaused ? `Resume ${sub.name}` : `Pause ${sub.name}`}
                            title={isPaused ? 'Resume' : 'Pause'}
                          >
                            {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => onEdit(sub)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer"
                            aria-label={`Edit ${sub.name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(sub.id)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700 dark:text-slate-400 dark:hover:bg-red-950/40 dark:hover:text-red-400 transition-colors cursor-pointer"
                            aria-label={`Delete ${sub.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        /* Calendar View */
        <section className="glass-card p-4 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {formatMonthLabel(currentYM)} renewal calendar
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Active subscriptions only
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {Array.from({ length: firstWeekday }).map((_, i) => (
              <div key={`pad-${i}`} className="min-h-[64px] sm:min-h-[82px]" />
            ))}
            {Array.from({ length: dim }).map((_, i) => {
              const day = i + 1;
              const subsOnDay = calendarMap[day] ?? [];
              const isToday = day === todayDayNum;
              const dayYMD = formatYMD(y, m, day);
              const isSoon = diffDays(today, dayYMD) >= 0 && diffDays(today, dayYMD) <= 7;

              return (
                <div
                  key={day}
                  className={`min-h-[64px] sm:min-h-[82px] rounded-xl border p-1.5 sm:p-2 transition-colors ${
                    isToday
                      ? 'border-[#0F766E] dark:border-teal-400 bg-teal-50/40 dark:bg-teal-950/30'
                      : 'border-slate-100 dark:border-slate-800/80 bg-slate-50/40 dark:bg-slate-900/30'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        isToday
                          ? 'font-bold text-[#0F766E] dark:text-teal-300'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {day}
                    </span>
                    {isToday && (
                      <span className="hidden sm:inline text-[10px] font-medium text-[#0F766E] dark:text-teal-300">
                        Today
                      </span>
                    )}
                  </div>
                  <div className="mt-1 space-y-1">
                    {subsOnDay.map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => onEdit(sub)}
                        className={`w-full text-left rounded-md px-1 py-0.5 text-[10px] sm:text-[11px] leading-tight truncate cursor-pointer ${
                          isSoon
                            ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200 font-medium'
                            : 'bg-slate-200/80 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                        title={`${sub.name} — ${formatMoney(sub.amount, currency)}`}
                      >
                        <span className="truncate block">{sub.name}</span>
                        <span className="hidden sm:block font-mono tabular-nums opacity-80">
                          {formatMoney(sub.amount, currency)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
