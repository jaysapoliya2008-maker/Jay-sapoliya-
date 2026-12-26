import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BudgetsConfig,
  CurrencyCode,
  EXPENSE_CATEGORIES,
  SavingsGoal,
  SpendWiseData,
  Subscription,
  THEME_OPTIONS,
  ThemeMode,
  Transaction,
  isDarkTheme,
} from '../types/finance';
import { getSystemToday, isValidYMD, parseLocalDate } from '../lib/dates';
import {
  computeBudgetHistory,
  computeHealthScore,
  computeMonthEndForecast,
  computeMonthlySummaries,
  computeSafeToSpend,
  generateInsights,
  getActiveMonthlyBurn,
  getOverdueRenewals,
  getUpcomingRenewals,
} from '../lib/finance';
import { buildDemoData } from '../lib/demoData';

const STORAGE_KEY = 'spendwise_state_v1';

const EMPTY_BUDGETS: BudgetsConfig = {
  overall: 0,
  Food: 0,
  Travel: 0,
  Rent: 0,
  Shopping: 0,
  Bills: 0,
  Other: 0,
};

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function getPreferredTheme(): ThemeMode {
  return 'light';
}

function getDefaultState(): SpendWiseData {
  return {
    transactions: [],
    subscriptions: [],
    budgets: { ...EMPTY_BUDGETS },
    goals: [],
    settings: {
      today: getSystemToday(),
      currency: 'INR',
      theme: getPreferredTheme(),
    },
  };
}

function isValidStoredState(raw: unknown): raw is SpendWiseData {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Partial<SpendWiseData>;
  return (
    Array.isArray(obj.transactions) &&
    Array.isArray(obj.subscriptions) &&
    typeof obj.budgets === 'object' &&
    obj.budgets !== null &&
    typeof obj.settings === 'object' &&
    obj.settings !== null
  );
}

function sanitizeLoadedState(raw: SpendWiseData): SpendWiseData {
  const sysToday = getSystemToday();
  const validToday = isValidYMD(raw.settings?.today) ? raw.settings.today : sysToday;
  const currency: CurrencyCode = ['INR', 'USD', 'EUR', 'GBP', 'JPY'].includes(
    raw.settings?.currency
  )
    ? raw.settings.currency
    : 'INR';
  const validThemes = THEME_OPTIONS.map((t) => t.id);
  const theme: ThemeMode = validThemes.includes(raw.settings?.theme)
    ? raw.settings.theme
    : 'light';

  const budgets: BudgetsConfig = {
    overall: Math.max(0, Math.round(Number(raw.budgets?.overall) || 0)),
    Food: Math.max(0, Math.round(Number(raw.budgets?.Food) || 0)),
    Travel: Math.max(0, Math.round(Number(raw.budgets?.Travel) || 0)),
    Rent: Math.max(0, Math.round(Number(raw.budgets?.Rent) || 0)),
    Shopping: Math.max(0, Math.round(Number(raw.budgets?.Shopping) || 0)),
    Bills: Math.max(0, Math.round(Number(raw.budgets?.Bills) || 0)),
    Other: Math.max(0, Math.round(Number(raw.budgets?.Other) || 0)),
  };

  const subscriptions: Subscription[] = (raw.subscriptions || []).map((s) => ({
    ...s,
    amount: Math.max(1, Math.round(Number(s.amount) || 0)),
    anchorDay:
      typeof s.anchorDay === 'number' && s.anchorDay >= 1 && s.anchorDay <= 31
        ? s.anchorDay
        : parseLocalDate(s.nextRenewalDate).d,
  }));

  const transactions: Transaction[] = (raw.transactions || []).map((t) => ({
    ...t,
    amount: Math.max(1, Math.round(Number(t.amount) || 0)),
    recurring: Boolean(t.recurring),
  }));

  const goals: SavingsGoal[] = Array.isArray(raw.goals)
    ? raw.goals.map((g) => ({
        ...g,
        targetAmount: Math.max(1, Math.round(Number(g.targetAmount) || 0)),
        currentAmount: Math.max(0, Math.round(Number(g.currentAmount) || 0)),
        monthlyContribution: Math.max(0, Math.round(Number(g.monthlyContribution) || 0)),
      }))
    : [];

  return {
    transactions,
    subscriptions,
    budgets,
    goals,
    settings: { today: validToday, currency, theme },
  };
}

function loadInitialState(): SpendWiseData {
  if (typeof window === 'undefined') return getDefaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed: unknown = JSON.parse(raw);
    if (!isValidStoredState(parsed)) return getDefaultState();
    return sanitizeLoadedState(parsed);
  } catch {
    return getDefaultState();
  }
}

export interface ToastMessage {
  id: string;
  message: string;
  onUndo?: () => void;
}

export function useSpendWise() {
  const [data, setData] = useState<SpendWiseData>(loadInitialState);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Persist to localStorage on every state update
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [data]);

  // Sync Tailwind v4 `.dark` and `.theme-<mode>` classes on <html>
  useEffect(() => {
    const root = document.documentElement;
    const mode = data.settings.theme;
    THEME_OPTIONS.forEach((opt) => root.classList.remove(`theme-${opt.id}`));
    root.classList.add(`theme-${mode}`);
    if (isDarkTheme(mode)) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [data.settings.theme]);

  const showToast = useCallback((message: string, onUndo?: () => void) => {
    const id = createId('toast');
    setToast({ id, message, onUndo });
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  // Derived calculations (never stored; always recomputed from history and app-wide today)
  const today = data.settings.today;
  const currency = data.settings.currency;

  const budgetHistory = useMemo(
    () => computeBudgetHistory(data.transactions, data.budgets, today),
    [data.transactions, data.budgets, today]
  );

  const safeToSpend = useMemo(
    () => computeSafeToSpend(data.transactions, data.subscriptions, budgetHistory, today),
    [data.transactions, data.subscriptions, budgetHistory, today]
  );

  const forecast = useMemo(
    () => computeMonthEndForecast(data.transactions, data.subscriptions, safeToSpend, today),
    [data.transactions, data.subscriptions, safeToSpend, today]
  );

  const monthlyBurn = useMemo(
    () => getActiveMonthlyBurn(data.subscriptions),
    [data.subscriptions]
  );

  const upcomingRenewals = useMemo(
    () => getUpcomingRenewals(data.subscriptions, today, 7),
    [data.subscriptions, today]
  );

  const overdueRenewals = useMemo(
    () => getOverdueRenewals(data.subscriptions, today),
    [data.subscriptions, today]
  );

  const monthlySummaries = useMemo(
    () => computeMonthlySummaries(data.transactions, today.slice(0, 7), 6),
    [data.transactions, today]
  );

  const insightLines = useMemo(
    () => generateInsights(data.transactions, data.subscriptions, budgetHistory, today, currency),
    [data.transactions, data.subscriptions, budgetHistory, today, currency]
  );

  const healthScore = useMemo(
    () => computeHealthScore(data.transactions, data.subscriptions, budgetHistory, forecast, today),
    [data.transactions, data.subscriptions, budgetHistory, forecast, today]
  );

  const currentYM = today.slice(0, 7);
  const budgetAlerts = useMemo(() => {
    const monthRecord = budgetHistory.byMonth[currentYM];
    if (!monthRecord) return [];
    const keys: ('overall' | typeof EXPENSE_CATEGORIES[number])[] = [
      'overall',
      ...EXPENSE_CATEGORIES,
    ];
    return keys
      .map((k) => monthRecord[k])
      .filter((s) => s.status === 'warning' || s.status === 'exceeded')
      .sort((a, b) => (b.pct ?? 0) - (a.pct ?? 0));
  }, [budgetHistory, currentYM]);

  // Actions: Transactions
  const addTransaction = useCallback(
    (input: Omit<Transaction, 'id'>) => {
      const tx: Transaction = { ...input, id: createId('tx') };
      setData((prev) => ({
        ...prev,
        transactions: [tx, ...prev.transactions],
      }));
      showToast(`Added ${tx.type === 'income' ? 'income' : 'expense'}: ${tx.note || tx.category}`);
    },
    [showToast]
  );

  const bulkAddTransactions = useCallback((txs: Transaction[]) => {
    if (txs.length === 0) return;
    setData((prev) => ({
      ...prev,
      transactions: [...txs, ...prev.transactions],
    }));
  }, []);

  const updateTransaction = useCallback(
    (id: string, updates: Omit<Transaction, 'id'>) => {
      setData((prev) => ({
        ...prev,
        transactions: prev.transactions.map((t) => (t.id === id ? { ...updates, id } : t)),
      }));
      showToast('Transaction updated — carry-over balances recalculated.');
    },
    [showToast]
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      let deleted: Transaction | undefined;
      setData((prev) => {
        deleted = prev.transactions.find((t) => t.id === id);
        return {
          ...prev,
          transactions: prev.transactions.filter((t) => t.id !== id),
        };
      });
      if (deleted) {
        const snapshot = deleted;
        showToast(`Deleted "${snapshot.note || snapshot.category}"`, () => {
          setData((prev) => ({
            ...prev,
            transactions: [snapshot, ...prev.transactions],
          }));
        });
      }
    },
    [showToast]
  );

  // Actions: Subscriptions
  const addSubscription = useCallback(
    (input: Omit<Subscription, 'id' | 'anchorDay'> & { anchorDay?: number }) => {
      const anchorDay = input.anchorDay ?? parseLocalDate(input.nextRenewalDate).d;
      const sub: Subscription = {
        ...input,
        anchorDay,
        id: createId('sub'),
      };
      setData((prev) => ({
        ...prev,
        subscriptions: [...prev.subscriptions, sub],
      }));
      showToast(`Added subscription: ${sub.name}`);
    },
    [showToast]
  );

  const updateSubscription = useCallback(
    (id: string, updates: Omit<Subscription, 'id' | 'anchorDay'> & { anchorDay?: number }) => {
      setData((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.map((s) => {
          if (s.id !== id) return s;
          const anchorDay =
            updates.nextRenewalDate !== s.nextRenewalDate
              ? parseLocalDate(updates.nextRenewalDate).d
              : (updates.anchorDay ?? s.anchorDay);
          return { ...updates, id, anchorDay };
        }),
      }));
      showToast('Subscription updated.');
    },
    [showToast]
  );

  const toggleSubscriptionStatus = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.map((s) =>
          s.id === id ? { ...s, status: s.status === 'Active' ? 'Paused' : 'Active' } : s
        ),
      }));
    },
    []
  );

  const deleteSubscription = useCallback(
    (id: string) => {
      let deleted: Subscription | undefined;
      setData((prev) => {
        deleted = prev.subscriptions.find((s) => s.id === id);
        return {
          ...prev,
          subscriptions: prev.subscriptions.filter((s) => s.id !== id),
        };
      });
      if (deleted) {
        const snapshot = deleted;
        showToast(`Removed subscription "${snapshot.name}"`, () => {
          setData((prev) => ({
            ...prev,
            subscriptions: [...prev.subscriptions, snapshot],
          }));
        });
      }
    },
    [showToast]
  );

  // Actions: Budgets
  const updateBudgets = useCallback(
    (budgets: BudgetsConfig) => {
      setData((prev) => ({ ...prev, budgets }));
      showToast('Budgets saved — carry-over recalculated.');
    },
    [showToast]
  );

  // Actions: Savings Goals
  const addGoal = useCallback(
    (input: Omit<SavingsGoal, 'id'>) => {
      const goal: SavingsGoal = { ...input, id: createId('goal') };
      setData((prev) => ({ ...prev, goals: [...prev.goals, goal] }));
      showToast(`Created goal: ${goal.name}`);
    },
    [showToast]
  );

  const updateGoal = useCallback(
    (id: string, updates: Omit<SavingsGoal, 'id'>) => {
      setData((prev) => ({
        ...prev,
        goals: prev.goals.map((g) => (g.id === id ? { ...updates, id } : g)),
      }));
      showToast('Savings goal updated.');
    },
    [showToast]
  );

  const contributeToGoal = useCallback(
    (id: string, addMinor: number) => {
      if (addMinor <= 0) return;
      setData((prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === id ? { ...g, currentAmount: g.currentAmount + addMinor } : g
        ),
      }));
      showToast('Contribution added to goal.');
    },
    [showToast]
  );

  const deleteGoal = useCallback(
    (id: string) => {
      let deleted: SavingsGoal | undefined;
      setData((prev) => {
        deleted = prev.goals.find((g) => g.id === id);
        return { ...prev, goals: prev.goals.filter((g) => g.id !== id) };
      });
      if (deleted) {
        const snapshot = deleted;
        showToast(`Deleted goal "${snapshot.name}"`, () => {
          setData((prev) => ({ ...prev, goals: [...prev.goals, snapshot] }));
        });
      }
    },
    [showToast]
  );

  // Actions: Settings
  const setToday = useCallback(
    (newToday: string) => {
      if (!isValidYMD(newToday)) return;
      setData((prev) => ({
        ...prev,
        settings: { ...prev.settings, today: newToday },
      }));
      showToast(`Reference date changed to ${newToday}.`);
    },
    [showToast]
  );

  const setCurrency = useCallback((newCurrency: CurrencyCode) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, currency: newCurrency },
    }));
  }, []);

  const toggleTheme = useCallback(() => {
    setData((prev) => {
      const idx = THEME_OPTIONS.findIndex((t) => t.id === prev.settings.theme);
      const next = THEME_OPTIONS[(idx + 1) % THEME_OPTIONS.length].id;
      return {
        ...prev,
        settings: {
          ...prev.settings,
          theme: next,
        },
      };
    });
  }, []);

  const setTheme = useCallback((theme: ThemeMode) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, theme },
    }));
  }, []);

  // Demo / Reset / Backup
  const loadDemoData = useCallback(() => {
    setData((prev) => {
      const demo = buildDemoData(prev.settings.today);
      return {
        ...prev,
        ...demo,
      };
    });
    showToast('Loaded 6 months of demo data.');
  }, [showToast]);

  const clearAllData = useCallback(() => {
    setData((prev) => ({
      transactions: [],
      subscriptions: [],
      budgets: { ...EMPTY_BUDGETS },
      goals: [],
      settings: prev.settings,
    }));
    showToast('All financial records cleared.');
  }, [showToast]);

  const restoreFromJson = useCallback(
    (jsonText: string): { ok: boolean; error?: string } => {
      try {
        const parsed: unknown = JSON.parse(jsonText);
        if (!isValidStoredState(parsed)) {
          return { ok: false, error: 'Invalid backup structure. Expected a Batterlife JSON export.' };
        }
        const clean = sanitizeLoadedState(parsed);
        setData(clean);
        showToast('Backup restored successfully.');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not parse JSON file. Make sure it is valid JSON.' };
      }
    },
    [showToast]
  );

  return {
    data,
    today,
    currency,
    theme: data.settings.theme,
    budgetHistory,
    safeToSpend,
    forecast,
    monthlyBurn,
    upcomingRenewals,
    overdueRenewals,
    monthlySummaries,
    insightLines,
    healthScore,
    budgetAlerts,
    toast,
    showToast,
    dismissToast,
    addTransaction,
    bulkAddTransactions,
    updateTransaction,
    deleteTransaction,
    addSubscription,
    updateSubscription,
    toggleSubscriptionStatus,
    deleteSubscription,
    updateBudgets,
    addGoal,
    updateGoal,
    contributeToGoal,
    deleteGoal,
    setToday,
    setCurrency,
    toggleTheme,
    setTheme,
    loadDemoData,
    clearAllData,
    restoreFromJson,
  };
}
