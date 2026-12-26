import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  CURRENCIES,
  CurrencyCode,
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  Subscription,
  SubscriptionCycle,
  SubscriptionStatus,
} from '../types/finance';
import { isValidYMD } from '../lib/dates';
import { minorToInputString, parseAmountToMinor } from '../lib/money';

interface SubscriptionModalProps {
  open: boolean;
  today: string;
  currency: CurrencyCode;
  initial?: Subscription | null;
  onSave: (sub: Omit<Subscription, 'id' | 'anchorDay'>) => void;
  onClose: () => void;
}

export function SubscriptionModal({
  open,
  today,
  currency,
  initial,
  onSave,
  onClose,
}: SubscriptionModalProps) {
  const [name, setName] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [cycle, setCycle] = useState<SubscriptionCycle>('Monthly');
  const [category, setCategory] = useState<ExpenseCategory>('Bills');
  const [nextRenewalDate, setNextRenewalDate] = useState(today);
  const [status, setStatus] = useState<SubscriptionStatus>('Active');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setName(initial.name);
      setAmountStr(minorToInputString(initial.amount));
      setCycle(initial.cycle);
      setCategory(initial.category);
      setNextRenewalDate(initial.nextRenewalDate);
      setStatus(initial.status);
    } else {
      setName('');
      setAmountStr('');
      setCycle('Monthly');
      setCategory('Bills');
      setNextRenewalDate(today);
      setStatus('Active');
    }
    setErrors({});
  }, [open, initial, today]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (!name.trim()) {
      nextErrors.name = 'Enter a subscription name.';
    }
    const amountMinor = parseAmountToMinor(amountStr);
    if (amountMinor === null || amountMinor <= 0) {
      nextErrors.amount = 'Enter a valid amount greater than 0.';
    }
    if (!isValidYMD(nextRenewalDate)) {
      nextErrors.date = 'Enter a valid YYYY-MM-DD renewal date.';
    }

    if (Object.keys(nextErrors).length > 0 || amountMinor === null) {
      setErrors(nextErrors);
      return;
    }

    onSave({
      name: name.trim(),
      amount: amountMinor,
      cycle,
      category,
      nextRenewalDate: nextRenewalDate.trim(),
      status,
    });
    onClose();
  };

  const symbol = CURRENCIES[currency]?.symbol ?? '₹';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 sm:p-4 backdrop-blur-xs animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sub-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 shadow-xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-center justify-between gap-4">
          <h3 id="sub-modal-title" className="text-lg font-semibold text-slate-900 dark:text-white">
            {initial ? 'Edit subscription' : 'Add subscription'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="sub-name" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Name
            </label>
            <input
              id="sub-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Spotify Individual"
              autoFocus
              className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-teal-500"
            />
            {errors.name && <p className="mt-1 text-xs text-red-700 dark:text-red-400">{errors.name}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="sub-amount" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Amount ({symbol})
              </label>
              <input
                id="sub-amount"
                type="text"
                inputMode="decimal"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="0.00"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-teal-500"
              />
              {errors.amount && <p className="mt-1 text-xs text-red-700 dark:text-red-400">{errors.amount}</p>}
            </div>

            <div>
              <label htmlFor="sub-cycle" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Billing cycle
              </label>
              <select
                id="sub-cycle"
                value={cycle}
                onChange={(e) => setCycle(e.target.value as SubscriptionCycle)}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-teal-500"
              >
                <option value="Monthly">Monthly</option>
                <option value="Yearly">Yearly</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="sub-category" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Category
              </label>
              <select
                id="sub-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-teal-500"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sub-date" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Next renewal date
              </label>
              <input
                id="sub-date"
                type="date"
                value={nextRenewalDate}
                onChange={(e) => setNextRenewalDate(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-teal-500"
              />
              {errors.date && <p className="mt-1 text-xs text-red-700 dark:text-red-400">{errors.date}</p>}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Status
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
              {(['Active', 'Paused'] as SubscriptionStatus[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatus(s)}
                  className={`min-h-[38px] rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    status === s
                      ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Paused subscriptions are excluded from monthly burn, Safe to Spend, and forecasts. Month-end dates like 31 Jan and 29 Feb clamp safely on shorter months.
            </p>
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-[#0F766E] hover:bg-[#115E59] dark:bg-teal-600 dark:hover:bg-teal-500 px-5 py-2 text-sm font-medium text-white transition-colors cursor-pointer"
            >
              {initial ? 'Save changes' : 'Add subscription'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
