import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  Category,
  CURRENCIES,
  CurrencyCode,
  EXPENSE_CATEGORIES,
  Transaction,
  TransactionType,
} from '../types/finance';
import { isValidYMD } from '../lib/dates';
import { minorToInputString, parseAmountToMinor } from '../lib/money';

interface TransactionModalProps {
  open: boolean;
  today: string;
  currency: CurrencyCode;
  initial?: Transaction | null;
  prefill?: Partial<Omit<Transaction, 'id'>> | null;
  onSave: (tx: Omit<Transaction, 'id'>) => void;
  onClose: () => void;
}

export function TransactionModal({
  open,
  today,
  currency,
  initial,
  prefill,
  onSave,
  onClose,
}: TransactionModalProps) {
  const [date, setDate] = useState(today);
  const [type, setType] = useState<TransactionType>('expense');
  const [category, setCategory] = useState<Category>('Food');
  const [amountStr, setAmountStr] = useState('');
  const [note, setNote] = useState('');
  const [recurring, setRecurring] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setDate(initial.date);
      setType(initial.type);
      setCategory(initial.category);
      setAmountStr(minorToInputString(initial.amount));
      setNote(initial.note);
      setRecurring(initial.recurring);
    } else {
      setDate(prefill?.date ?? today);
      const t: TransactionType = prefill?.type ?? 'expense';
      setType(t);
      setCategory(
        t === 'income'
          ? 'Income'
          : prefill?.category && prefill.category !== 'Income'
            ? prefill.category
            : 'Food'
      );
      setAmountStr(prefill?.amount ? minorToInputString(prefill.amount) : '');
      setNote(prefill?.note ?? '');
      setRecurring(Boolean(prefill?.recurring));
    }
    setErrors({});
  }, [open, initial, prefill, today]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    if (nextType === 'income') {
      setCategory('Income');
    } else if (category === 'Income') {
      setCategory('Food');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (!isValidYMD(date)) {
      nextErrors.date = 'Enter a valid local date in YYYY-MM-DD format.';
    }

    const amountMinor = parseAmountToMinor(amountStr);
    if (amountMinor === null || amountMinor <= 0) {
      nextErrors.amount = 'Enter a valid amount greater than 0 (max 2 decimals).';
    }

    const resolvedCategory: Category = type === 'income' ? 'Income' : category === 'Income' ? 'Other' : category;

    if (Object.keys(nextErrors).length > 0 || amountMinor === null) {
      setErrors(nextErrors);
      return;
    }

    onSave({
      date: date.trim(),
      type,
      category: resolvedCategory,
      amount: amountMinor,
      note: note.trim(),
      recurring,
    });
    onClose();
  };

  const symbol = CURRENCIES[currency]?.symbol ?? '₹';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 sm:p-4 backdrop-blur-xs animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 shadow-xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-center justify-between gap-4">
          <h3 id="tx-modal-title" className="text-lg font-semibold text-slate-900 dark:text-white">
            {initial ? 'Edit transaction' : 'Add transaction'}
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
          {/* Type segmented control */}
          <div>
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Type
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => handleTypeChange('expense')}
                className={`min-h-[38px] rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  type === 'expense'
                    ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Expense
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('income')}
                className={`min-h-[38px] rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  type === 'income'
                    ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Income
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Amount */}
            <div>
              <label
                htmlFor="tx-amount"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Amount ({symbol})
              </label>
              <input
                id="tx-amount"
                type="text"
                inputMode="decimal"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="0.00"
                autoFocus
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-teal-500"
              />
              {errors.amount && (
                <p className="mt-1 text-xs text-red-700 dark:text-red-400">{errors.amount}</p>
              )}
            </div>

            {/* Date */}
            <div>
              <label
                htmlFor="tx-date"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Date
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-teal-500"
              />
              {errors.date && (
                <p className="mt-1 text-xs text-red-700 dark:text-red-400">{errors.date}</p>
              )}
            </div>
          </div>

          {/* Category */}
          <div>
            <label
              htmlFor="tx-category"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              Category
            </label>
            {type === 'income' ? (
              <input
                id="tx-category"
                type="text"
                value="Income"
                disabled
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 px-3.5 py-2 text-sm text-slate-600 dark:text-slate-400"
              />
            ) : (
              <select
                id="tx-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-teal-500"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Note */}
          <div>
            <label
              htmlFor="tx-note"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              Note
            </label>
            <input
              id="tx-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={type === 'income' ? 'e.g. Monthly salary' : 'e.g. Weekly groceries'}
              maxLength={140}
              className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-teal-500"
            />
          </div>

          {/* Recurring checkbox */}
          <label className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
            <input
              type="checkbox"
              checked={recurring}
              onChange={(e) => setRecurring(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0F766E] focus:ring-[#0F766E]"
            />
            <div>
              <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">
                Recurring {type === 'income' ? 'income' : 'expense'}
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                {type === 'expense'
                  ? 'Counted once as a fixed item in your month-end forecast instead of extrapolated daily.'
                  : 'Marks this income as repeating monthly.'}
              </span>
            </div>
          </label>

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
              {initial ? 'Save changes' : 'Save entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
