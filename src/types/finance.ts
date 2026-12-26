export type ExpenseCategory =
  | 'Food'
  | 'Travel'
  | 'Rent'
  | 'Shopping'
  | 'Bills'
  | 'Other';

export type Category = ExpenseCategory | 'Income';

export type TransactionType = 'expense' | 'income';

export type SubscriptionCycle = 'Monthly' | 'Yearly';

export type SubscriptionStatus = 'Active' | 'Paused';

export type BudgetKey = 'overall' | ExpenseCategory;

export type BudgetStatus = 'ok' | 'warning' | 'exceeded' | 'unset';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'JPY';

export type ThemeMode = 'light' | 'sunset' | 'dark' | 'plum' | 'ocean' | 'forest';

export const THEME_OPTIONS: {
  id: ThemeMode;
  label: string;
  description: string;
  isDark: boolean;
  swatch: string;
  accent: string;
}[] = [
  { id: 'light', label: 'Light', description: 'Crisp porcelain', isDark: false, swatch: '#F4F6F9', accent: '#0F766E' },
  { id: 'sunset', label: 'Sunset', description: 'Warm peach day', isDark: false, swatch: '#FFF3EB', accent: '#EA580C' },
  { id: 'dark', label: 'Dark', description: 'Deep charcoal', isDark: true, swatch: '#0B1017', accent: '#14B8A6' },
  { id: 'plum', label: 'Plum', description: 'Velvet violet', isDark: true, swatch: '#1B1324', accent: '#B84CB8' },
  { id: 'ocean', label: 'Ocean', description: 'Midnight navy', isDark: true, swatch: '#091624', accent: '#38BDF8' },
  { id: 'forest', label: 'Forest', description: 'Calm emerald', isDark: true, swatch: '#081612', accent: '#10B981' },
];

export function isDarkTheme(mode: ThemeMode): boolean {
  return mode === 'dark' || mode === 'plum' || mode === 'ocean' || mode === 'forest';
}

export type AppView =
  | 'overview'
  | 'transactions'
  | 'subscriptions'
  | 'budgets'
  | 'insights'
  | 'settings';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Food',
  'Travel',
  'Rent',
  'Shopping',
  'Bills',
  'Other',
];

export const ALL_CATEGORIES: Category[] = [...EXPENSE_CATEGORIES, 'Income'];

export const CURRENCIES: Record<
  CurrencyCode,
  { code: CurrencyCode; symbol: string; label: string; locale: string }
> = {
  INR: { code: 'INR', symbol: '₹', label: 'Indian Rupee (₹)', locale: 'en-IN' },
  USD: { code: 'USD', symbol: '$', label: 'US Dollar ($)', locale: 'en-US' },
  EUR: { code: 'EUR', symbol: '€', label: 'Euro (€)', locale: 'en-IE' },
  GBP: { code: 'GBP', symbol: '£', label: 'British Pound (£)', locale: 'en-GB' },
  JPY: { code: 'JPY', symbol: '¥', label: 'Japanese Yen (¥)', locale: 'ja-JP' },
};

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD local date
  type: TransactionType;
  category: Category;
  amount: number; // integer minor units (paise/cents), always > 0
  note: string;
  recurring: boolean;
}

export interface Subscription {
  id: string;
  name: string;
  amount: number; // integer minor units (paise/cents), always > 0
  cycle: SubscriptionCycle;
  category: ExpenseCategory;
  nextRenewalDate: string; // YYYY-MM-DD local date
  status: SubscriptionStatus;
  anchorDay: number; // 1..31 original billing day for safe clamping (e.g. 31 Jan, 29 Feb)
}

export interface BudgetsConfig {
  overall: number; // integer minor units
  Food: number;
  Travel: number;
  Rent: number;
  Shopping: number;
  Bills: number;
  Other: number;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number; // integer minor units > 0
  currentAmount: number; // integer minor units >= 0
  monthlyContribution: number; // integer minor units >= 0
}

export interface AppSettings {
  today: string; // YYYY-MM-DD app-wide reference date
  currency: CurrencyCode;
  theme: ThemeMode;
}

export interface SpendWiseData {
  transactions: Transaction[];
  subscriptions: Subscription[];
  budgets: BudgetsConfig;
  goals: SavingsGoal[];
  settings: AppSettings;
}

export interface MonthBudgetState {
  ym: string; // YYYY-MM
  key: BudgetKey;
  baseBudget: number;
  carryIn: number;
  available: number;
  spent: number;
  balance: number; // available - spent (carried forward to next month)
  pct: number | null; // null if unset / available <= 0 with 0 spend
  status: BudgetStatus;
}

export interface BudgetHistoryMap {
  firstMonth: string;
  months: string[];
  byMonth: Record<string, Record<BudgetKey, MonthBudgetState>>;
}

export interface MonthlySummary {
  ym: string;
  income: number;
  expense: number;
  net: number;
  byCategory: Record<ExpenseCategory, number>;
}

export interface SafeToSpendResult {
  overallAvailable: number;
  overallBase: number;
  overallCarryIn: number;
  spentThisMonth: number;
  remainingOverallBudget: number;
  unpaidSubscriptionsThisMonth: number;
  unpaidSubscriptionsList: Subscription[];
  paidSubscriptionsList: Subscription[];
  daysLeftIncludingToday: number;
  daysInCurrentMonth: number;
  dayOfMonth: number;
  safeToSpendPerDay: number;
  isOverCommitted: boolean;
}

export interface ForecastResult {
  nonRecurringSpendSoFar: number;
  projectedNonRecurring: number;
  recurringExpensesThisMonth: number;
  unpaidSubscriptionsThisMonth: number;
  allRecurringAndSubs: number;
  projectedMonthEndTotal: number;
  availableBudget: number;
  projectedVariance: number; // available - projected (positive = under budget)
}

export interface HealthScoreFactor {
  id: string;
  label: string;
  score: number;
  maxScore: number;
  summary: string;
}

export interface HealthScoreResult {
  total: number;
  label: 'Strong' | 'Steady' | 'Needs Attention' | 'Critical';
  factors: HealthScoreFactor[];
}

export interface CsvRejectedRow {
  rowNumber: number;
  raw: string;
  reason: string;
}

export interface CsvImportResult {
  importedTransactions: Transaction[];
  importedCount: number;
  skippedCount: number;
  rejectedRows: CsvRejectedRow[];
}

export interface QuickAddParsed {
  amountMinor: number;
  type: TransactionType;
  category: Category;
  note: string;
  recurring: boolean;
}
