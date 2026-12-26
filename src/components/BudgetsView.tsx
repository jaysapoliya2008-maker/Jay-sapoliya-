import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Pencil,
  Plus,
  ShieldCheck,
  Target,
  Trash2,
} from 'lucide-react';
import {
  BudgetHistoryMap,
  BudgetKey,
  BudgetsConfig,
  CURRENCIES,
  CurrencyCode,
  EXPENSE_CATEGORIES,
  SavingsGoal,
} from '../types/finance';
import { formatMonthLabel, monthKey } from '../lib/dates';
import { estimateGoalFinishDate } from '../lib/finance';
import { formatMoney, minorToInputString, parseAmountToMinor, parseNonNegativeAmountToMinor } from '../lib/money';

interface BudgetsViewProps {
  today: string;
  currency: CurrencyCode;
  budgets: BudgetsConfig;
  budgetHistory: BudgetHistoryMap;
  goals: SavingsGoal[];
  onSaveBudgets: (budgets: BudgetsConfig) => void;
  onAddGoal: (goal: Omit<SavingsGoal, 'id'>) => void;
  onUpdateGoal: (id: string, goal: Omit<SavingsGoal, 'id'>) => void;
  onContributeGoal: (id: string, amountMinor: number) => void;
  onDeleteGoal: (id: string) => void;
}

const ALL_KEYS: BudgetKey[] = ['overall', ...EXPENSE_CATEGORIES];

export function BudgetsView({
  today,
  currency,
  budgets,
  budgetHistory,
  goals,
  onSaveBudgets,
  onAddGoal,
  onUpdateGoal,
  onContributeGoal,
  onDeleteGoal,
}: BudgetsViewProps) {
  const currentYM = monthKey(today);
  const symbol = CURRENCIES[currency]?.symbol ?? '₹';

  const [drafts, setDrafts] = useState<Record<BudgetKey, string>>(() => ({
    overall: budgets.overall > 0 ? minorToInputString(budgets.overall) : '',
    Food: budgets.Food > 0 ? minorToInputString(budgets.Food) : '',
    Travel: budgets.Travel > 0 ? minorToInputString(budgets.Travel) : '',
    Rent: budgets.Rent > 0 ? minorToInputString(budgets.Rent) : '',
    Shopping: budgets.Shopping > 0 ? minorToInputString(budgets.Shopping) : '',
    Bills: budgets.Bills > 0 ? minorToInputString(budgets.Bills) : '',
    Other: budgets.Other > 0 ? minorToInputString(budgets.Other) : '',
  }));
  const [editingBudgets, setEditingBudgets] = useState(false);
  const [budgetError, setBudgetError] = useState('');
  const [auditKey, setAuditKey] = useState<BudgetKey>('overall');

  // Goal form state
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalCurrent, setGoalCurrent] = useState('');
  const [goalMonthly, setGoalMonthly] = useState('');
  const [goalError, setGoalError] = useState('');
  const [contribInputs, setContribInputs] = useState<Record<string, string>>({});

  useEffect(() => {
    setDrafts({
      overall: budgets.overall > 0 ? minorToInputString(budgets.overall) : '',
      Food: budgets.Food > 0 ? minorToInputString(budgets.Food) : '',
      Travel: budgets.Travel > 0 ? minorToInputString(budgets.Travel) : '',
      Rent: budgets.Rent > 0 ? minorToInputString(budgets.Rent) : '',
      Shopping: budgets.Shopping > 0 ? minorToInputString(budgets.Shopping) : '',
      Bills: budgets.Bills > 0 ? minorToInputString(budgets.Bills) : '',
      Other: budgets.Other > 0 ? minorToInputString(budgets.Other) : '',
    });
  }, [budgets]);

  const handleSaveBudgets = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Partial<BudgetsConfig> = {};
    for (const key of ALL_KEYS) {
      const parsed = parseNonNegativeAmountToMinor(drafts[key]);
      if (parsed === null) {
        setBudgetError(`Invalid amount for ${key === 'overall' ? 'Overall' : key}. Enter 0 or a positive number.`);
        return;
      }
      next[key] = parsed;
    }
    setBudgetError('');
    onSaveBudgets(next as BudgetsConfig);
    setEditingBudgets(false);
  };

  const openNewGoal = () => {
    setEditingGoalId(null);
    setGoalName('');
    setGoalTarget('');
    setGoalCurrent('0');
    setGoalMonthly('');
    setGoalError('');
    setShowGoalForm(true);
  };

  const openEditGoal = (g: SavingsGoal) => {
    setEditingGoalId(g.id);
    setGoalName(g.name);
    setGoalTarget(minorToInputString(g.targetAmount));
    setGoalCurrent(minorToInputString(g.currentAmount));
    setGoalMonthly(minorToInputString(g.monthlyContribution));
    setGoalError('');
    setShowGoalForm(true);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalName.trim()) {
      setGoalError('Enter a goal name.');
      return;
    }
    const targetMinor = parseAmountToMinor(goalTarget);
    if (targetMinor === null || targetMinor <= 0) {
      setGoalError('Target amount must be greater than 0.');
      return;
    }
    const currentMinor = parseNonNegativeAmountToMinor(goalCurrent);
    if (currentMinor === null) {
      setGoalError('Current saved amount must be 0 or greater.');
      return;
    }
    const monthlyMinor = parseNonNegativeAmountToMinor(goalMonthly);
    if (monthlyMinor === null) {
      setGoalError('Monthly contribution must be 0 or greater.');
      return;
    }
    setGoalError('');
    if (editingGoalId) {
      onUpdateGoal(editingGoalId, {
        name: goalName.trim(),
        targetAmount: targetMinor,
        currentAmount: currentMinor,
        monthlyContribution: monthlyMinor,
      });
    } else {
      onAddGoal({
        name: goalName.trim(),
        targetAmount: targetMinor,
        currentAmount: currentMinor,
        monthlyContribution: monthlyMinor,
      });
    }
    setShowGoalForm(false);
  };

  const currentMonthStates = budgetHistory.byMonth[currentYM];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Budgets & Carry-Over
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Unused money rolls forward and overspending is deducted. Alerts evaluate against available funds ({formatMonthLabel(currentYM)}).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setEditingBudgets((v) => !v)}
          className="min-h-[40px] self-start sm:self-auto inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] dark:bg-teal-600 dark:hover:bg-teal-500 px-4 py-2 text-xs font-medium text-white transition-colors cursor-pointer"
        >
          <Pencil className="h-3.5 w-3.5" />
          {editingBudgets ? 'Cancel edit' : 'Edit monthly budgets'}
        </button>
      </div>

      {/* Budget Editor */}
      {editingBudgets && (
        <form
          onSubmit={handleSaveBudgets}
          className="glass-card p-5 sm:p-6 space-y-4 animate-fade-in"
        >
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Set base monthly budgets ({symbol})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ALL_KEYS.map((key) => (
              <div key={key}>
                <label
                  htmlFor={`budget-${key}`}
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  {key === 'overall' ? 'Overall monthly budget' : key}
                </label>
                <input
                  id={`budget-${key}`}
                  type="text"
                  inputMode="decimal"
                  value={drafts[key]}
                  onChange={(e) => setDrafts((prev) => ({ ...prev, [key]: e.target.value }))}
                  placeholder="0"
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                />
              </div>
            ))}
          </div>
          {budgetError && (
            <p className="text-xs text-red-700 dark:text-red-400">{budgetError}</p>
          )}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditingBudgets(false)}
              className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] dark:bg-teal-600 px-5 text-sm font-medium text-white cursor-pointer"
            >
              <Check className="h-4 w-4" />
              Save budgets
            </button>
          </div>
        </form>
      )}

      {/* Current Month Budget Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {ALL_KEYS.map((key) => {
          const state = currentMonthStates?.[key];
          if (!state) return null;
          const isOverall = key === 'overall';
          const barPct = state.pct !== null ? Math.min(100, Math.max(0, state.pct)) : 0;

          return (
            <article
              key={key}
              className={`glass-card p-5 ${
                isOverall
                  ? 'md:col-span-2 lg:col-span-3 border-teal-300/70 dark:border-teal-500/30'
                  : ''
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className={`${isOverall ? 'text-lg' : 'text-base'} font-semibold text-slate-900 dark:text-white`}>
                    {isOverall ? 'Overall monthly budget' : key}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    Base {formatMoney(state.baseBudget, currency)}{' '}
                    {state.carryIn !== 0 && (
                      <span>
                        {state.carryIn > 0 ? '+' : '−'} {formatMoney(Math.abs(state.carryIn), currency)} carry-over
                      </span>
                    )}
                    {' '}= {formatMoney(state.available, currency)} available
                  </p>
                </div>

                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                    state.status === 'exceeded'
                      ? 'text-red-700 dark:text-red-400'
                      : state.status === 'warning'
                        ? 'text-amber-700 dark:text-amber-400'
                        : state.status === 'ok'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {state.status === 'exceeded' && <AlertTriangle className="h-3.5 w-3.5" />}
                  {state.status === 'warning' && <AlertTriangle className="h-3.5 w-3.5" />}
                  {state.status === 'ok' && <ShieldCheck className="h-3.5 w-3.5" />}
                  {state.status === 'exceeded'
                    ? `Exceeded (${state.pct !== null ? Math.round(state.pct) : 100}%)`
                    : state.status === 'warning'
                      ? `Warning (${Math.round(state.pct ?? 0)}%)`
                      : state.status === 'ok'
                        ? `On track (${Math.round(state.pct ?? 0)}%)`
                        : 'Unset'}
                </span>
              </div>

              <div className="mt-4 flex items-baseline justify-between gap-2 text-sm">
                <span>
                  <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                    {formatMoney(state.spent, currency)}
                  </span>{' '}
                  <span className="text-slate-500 dark:text-slate-400 text-xs">spent</span>
                </span>
                <span
                  className={`font-mono tabular-nums text-xs font-semibold ${
                    state.balance < 0
                      ? 'text-red-700 dark:text-red-400'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {state.status === 'unset'
                    ? 'Set budget'
                    : state.balance >= 0
                      ? `${formatMoney(state.balance, currency)} left`
                      : `${formatMoney(Math.abs(state.balance), currency)} over`}
                </span>
              </div>

              <div className="mt-2 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    state.status === 'exceeded'
                      ? 'bg-red-600 dark:bg-red-400'
                      : state.status === 'warning'
                        ? 'bg-amber-500 dark:bg-amber-400'
                        : state.status === 'ok'
                          ? 'bg-[#0F766E] dark:bg-teal-400'
                          : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                  style={{ width: `${state.status === 'unset' ? 0 : barPct}%` }}
                />
              </div>
            </article>
          );
        })}
      </div>

      {/* Carry-Over History Ledger */}
      <section className="glass-card overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Carry-over history (recalculated live)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Balances are never stored. Computed from {formatMonthLabel(budgetHistory.firstMonth)} through {formatMonthLabel(currentYM)}.
            </p>
          </div>
          <select
            value={auditKey}
            onChange={(e) => setAuditKey(e.target.value as BudgetKey)}
            aria-label="Select budget for carry-over history"
            className="min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
          >
            {ALL_KEYS.map((k) => (
              <option key={k} value={k}>
                {k === 'overall' ? 'Overall budget' : k}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-5">Month</th>
                <th className="py-3 px-4 text-right">Base</th>
                <th className="py-3 px-4 text-right">Carry in</th>
                <th className="py-3 px-4 text-right">Available</th>
                <th className="py-3 px-4 text-right">Spent</th>
                <th className="py-3 px-4 text-right">Closing balance</th>
                <th className="py-3 px-5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {budgetHistory.months.map((ym) => {
                const row = budgetHistory.byMonth[ym]?.[auditKey];
                if (!row) return null;
                return (
                  <tr
                    key={ym}
                    className={
                      ym === currentYM
                        ? 'bg-teal-50/40 dark:bg-teal-950/20 font-medium'
                        : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                    }
                  >
                    <td className="py-3 px-5 whitespace-nowrap">
                      {formatMonthLabel(ym, true)}
                      {ym === currentYM && (
                        <span className="ml-1.5 text-xs text-[#0F766E] dark:text-teal-300">
                          (current)
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {formatMoney(row.baseBudget, currency)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums ${
                        row.carryIn > 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : row.carryIn < 0
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-slate-500'
                      }`}
                    >
                      {formatMoney(row.carryIn, currency, { showSign: true })}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                      {formatMoney(row.available, currency)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {formatMoney(row.spent, currency)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums font-semibold ${
                        row.balance > 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : row.balance < 0
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-slate-500'
                      }`}
                    >
                      {formatMoney(row.balance, currency, { showSign: true })}
                    </td>
                    <td className="py-3 px-5 text-right text-xs whitespace-nowrap">
                      {row.status === 'exceeded' ? (
                        <span className="text-red-700 dark:text-red-400 font-semibold">
                          Exceeded ({row.pct !== null ? Math.round(row.pct) : 100}%)
                        </span>
                      ) : row.status === 'warning' ? (
                        <span className="text-amber-700 dark:text-amber-400 font-semibold">
                          Warning ({Math.round(row.pct ?? 0)}%)
                        </span>
                      ) : row.status === 'ok' ? (
                        <span className="text-emerald-700 dark:text-emerald-400">
                          On track ({Math.round(row.pct ?? 0)}%)
                        </span>
                      ) : (
                        <span className="text-slate-400">Unset</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Savings Goals */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              <Target className="h-5 w-5 text-[#0F766E] dark:text-teal-300" />
              Savings goals
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Track progress and estimated finish date based on your monthly contribution.
            </p>
          </div>
          <button
            type="button"
            onClick={openNewGoal}
            className="min-h-[38px] self-start sm:self-auto inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 px-3.5 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New goal
          </button>
        </div>

        {showGoalForm && (
          <form
            onSubmit={handleSaveGoal}
            className="glass-card p-5 space-y-4 animate-fade-in"
          >
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {editingGoalId ? 'Edit savings goal' : 'Create savings goal'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Goal name
                </label>
                <input
                  type="text"
                  value={goalName}
                  onChange={(e) => setGoalName(e.target.value)}
                  placeholder="e.g. Emergency Fund"
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Target ({symbol})
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={goalTarget}
                  onChange={(e) => setGoalTarget(e.target.value)}
                  placeholder="100000"
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Saved so far ({symbol})
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={goalCurrent}
                  onChange={(e) => setGoalCurrent(e.target.value)}
                  placeholder="0"
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Monthly contribution ({symbol})
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={goalMonthly}
                  onChange={(e) => setGoalMonthly(e.target.value)}
                  placeholder="5000"
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                />
              </div>
            </div>
            {goalError && <p className="text-xs text-red-700 dark:text-red-400">{goalError}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowGoalForm(false)}
                className="min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[38px] rounded-xl bg-[#0F766E] hover:bg-[#115E59] dark:bg-teal-600 px-4 text-xs font-medium text-white cursor-pointer"
              >
                {editingGoalId ? 'Update goal' : 'Save goal'}
              </button>
            </div>
          </form>
        )}

        {goals.length === 0 ? (
          <div className="glass-card p-8 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              No savings goals yet. Add a target like an emergency fund or upcoming trip.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {goals.map((goal) => {
              const pct = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
              const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
              const eta = estimateGoalFinishDate(goal, today);
              const contribVal = contribInputs[goal.id] ?? '';

              return (
                <article
                  key={goal.id}
                  className="glass-card p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                        {goal.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                        {formatMoney(goal.currentAmount, currency)} of {formatMoney(goal.targetAmount, currency)} ({pct}%)
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditGoal(goal)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
                        aria-label={`Edit ${goal.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteGoal(goal.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700 dark:text-slate-400 dark:hover:bg-red-950/40 dark:hover:text-red-400 cursor-pointer"
                        aria-label={`Delete ${goal.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0F766E] dark:bg-teal-400 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                    <span>
                      {remaining === 0
                        ? 'Target reached'
                        : `${formatMoney(remaining, currency)} remaining`}
                    </span>
                    <span className="font-mono tabular-nums">
                      {eta ? `ETA: ${eta}` : 'Set monthly contribution for ETA'}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={contribVal}
                      onChange={(e) =>
                        setContribInputs((prev) => ({ ...prev, [goal.id]: e.target.value }))
                      }
                      placeholder={`Add amount (${symbol})`}
                      className="flex-1 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const addMinor = parseAmountToMinor(contribVal);
                        if (!addMinor) return;
                        onContributeGoal(goal.id, addMinor);
                        setContribInputs((prev) => ({ ...prev, [goal.id]: '' }));
                      }}
                      className="min-h-[36px] rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-3 text-xs font-medium text-white cursor-pointer whitespace-nowrap"
                    >
                      + Add saved
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
