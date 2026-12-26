import React, { useMemo, useState } from 'react';
import { CornerDownLeft } from 'lucide-react';
import { CurrencyCode, Transaction } from '../types/finance';
import { parseQuickAdd } from '../lib/finance';
import { formatMoney } from '../lib/money';

interface QuickAddBarProps {
  today: string;
  currency: CurrencyCode;
  onAdd: (tx: Omit<Transaction, 'id'>) => void;
  compact?: boolean;
}

export function QuickAddBar({ today, currency, onAdd, compact = false }: QuickAddBarProps) {
  const [input, setInput] = useState('');
  const [error, setError] = useState('');

  const parsed = useMemo(() => parseQuickAdd(input), [input]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    if (!parsed) {
      setError('Include an amount greater than 0, e.g. "250 food lunch" or "50000 income salary".');
      return;
    }
    setError('');
    onAdd({
      date: today,
      type: parsed.type,
      category: parsed.category,
      amount: parsed.amountMinor,
      note: parsed.note,
      recurring: parsed.recurring,
    });
    setInput('');
  };

  return (
    <div className={compact ? '' : 'w-full'}>
      <form onSubmit={handleSubmit} className="relative flex items-center gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (error) setError('');
            }}
            placeholder='Quick add — e.g. "250 food lunch" or "1200 travel uber"'
            aria-label="Quick add transaction"
            className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-teal-500"
          />
        </div>
        <button
          type="submit"
          disabled={!parsed}
          className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500 disabled:opacity-40 disabled:cursor-not-allowed px-4 py-2 text-sm font-medium text-white transition-colors shrink-0 cursor-pointer whitespace-nowrap"
        >
          <CornerDownLeft className="h-4 w-4" />
          Add
        </button>
      </form>

      {parsed && (
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 dark:text-slate-400 px-1">
          <span>Parsed:</span>
          <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
            {parsed.type === 'income' ? '+' : '−'}
            {formatMoney(parsed.amountMinor, currency)}
          </span>
          <span aria-hidden="true">·</span>
          <span>{parsed.type === 'income' ? 'Income' : 'Expense'}</span>
          <span aria-hidden="true">·</span>
          <span>{parsed.category}</span>
          <span aria-hidden="true">·</span>
          <span>{parsed.note}</span>
          {parsed.recurring && (
            <>
              <span aria-hidden="true">·</span>
              <span>Recurring</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{today}</span>
        </div>
      )}

      {error && (
        <p className="mt-1.5 px-1 text-xs text-red-700 dark:text-red-400">{error}</p>
      )}
    </div>
  );
}
