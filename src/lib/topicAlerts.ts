import {
  AppView,
  BudgetHistoryMap,
  CurrencyCode,
  EXPENSE_CATEGORIES,
  ForecastResult,
  MonthBudgetState,
  SafeToSpendResult,
  Subscription,
  Transaction,
} from '../types/finance';
import {
  daysInMonth,
  diffDays,
  formatDayMonth,
  formatShortDate,
  formatYMD,
  monthKey,
  parseLocalDate,
} from './dates';
import { formatMoney } from './money';

export type TopicAlertSeverity = 'urgent' | 'warning' | 'reminder' | 'ok';

export interface TopicAlert {
  topicNumber: number; // 1..8
  topicTitle: string;
  severity: TopicAlertSeverity;
  severityLabel: string;
  message: string;
  startedDate: string; // today - 5 days (YYYY-MM-DD)
  startedLabel: string; // e.g. "Started 5 days ago · 21 Dec 2026"
  cadence: 'Daily';
  targetView: AppView;
  actionLabel: string;
}

export interface TopicAlertsInput {
  today: string;
  currency: CurrencyCode;
  transactions: Transaction[];
  subscriptions: Subscription[];
  budgetHistory: BudgetHistoryMap;
  safeToSpend: SafeToSpendResult;
  forecast: ForecastResult;
  budgetAlerts: MonthBudgetState[];
  insightLines: string[];
}

export interface MonthLast5Window {
  isActive: boolean;
  startDate: string;
  endDate: string;
  windowLabel: string; // e.g. "27 Dec – 31 Dec"
  daysLeftIncludingToday: number;
  daysUntilStart: number; // 0 when active
}

export function getMonthLast5DaysWindow(today: string): MonthLast5Window {
  const { y, m, d } = parseLocalDate(today);
  const maxD = daysInMonth(y, m);
  const startDay = Math.max(1, maxD - 4);
  const startDate = formatYMD(y, m, startDay);
  const endDate = formatYMD(y, m, maxD);
  const isActive = d >= startDay && d <= maxD;
  return {
    isActive,
    startDate,
    endDate,
    windowLabel: `${formatDayMonth(startDate)} – ${formatDayMonth(endDate)}`,
    daysLeftIncludingToday: Math.max(1, maxD - d + 1),
    daysUntilStart: Math.max(0, startDay - d),
  };
}

export function buildAllTopicAlerts(input: TopicAlertsInput): TopicAlert[] {
  const {
    today,
    currency,
    transactions,
    subscriptions,
    budgetHistory,
    safeToSpend,
    forecast,
    budgetAlerts,
    insightLines,
  } = input;

  const win = getMonthLast5DaysWindow(today);
  const startedLabel = `Last 5 days · ${win.windowLabel}`;
  const currentYM = monthKey(today);

  // 1. Expenses & Income
  const recentTxs = transactions.filter(
    (t) => t.date >= win.startDate && t.date <= today
  );
  const recentExpenseSum = recentTxs
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  const topic1: TopicAlert = {
    topicNumber: 1,
    topicTitle: 'Expenses & Income',
    severity: recentTxs.length === 0 ? 'reminder' : 'ok',
    severityLabel: recentTxs.length === 0 ? 'Reminder' : 'Daily check',
    message:
      recentTxs.length === 0
        ? `No entries logged during the month-end window (${win.windowLabel}). Add any remaining income or expenses.`
        : `${recentTxs.length} entr${recentTxs.length === 1 ? 'y' : 'ies'} logged in the last 5 days window (${formatMoney(recentExpenseSum, currency)} spent). Log any missing receipts before month-end.`,
    startedDate: win.startDate,
    startedLabel,
    cadence: 'Daily',
    targetView: 'transactions',
    actionLabel: 'Open ledger',
  };

  // 2. Subscription Tracker & Renewal Alerts
  const activeSubs = subscriptions.filter((s) => s.status === 'Active');
  const dueWithin5 = activeSubs
    .map((s) => ({ sub: s, days: diffDays(today, s.nextRenewalDate) }))
    .filter((item) => item.days >= 0 && item.days <= 5)
    .sort((a, b) => a.days - b.days);
  const overdue = activeSubs
    .map((s) => ({ sub: s, days: diffDays(today, s.nextRenewalDate) }))
    .filter((item) => item.days < 0)
    .sort((a, b) => a.days - b.days);

  const topic2: TopicAlert = {
    topicNumber: 2,
    topicTitle: 'Subscription Tracker & Renewal Alerts',
    severity:
      overdue.length > 0 ? 'urgent' : dueWithin5.length > 0 ? 'warning' : 'ok',
    severityLabel:
      overdue.length > 0 ? 'Overdue' : dueWithin5.length > 0 ? 'Due in ≤5d' : 'All clear',
    message:
      overdue.length > 0
        ? `${overdue[0].sub.name} is overdue (${formatMoney(overdue[0].sub.amount, currency)}). Mark it paid or pause it today.`
        : dueWithin5.length > 0
          ? `${dueWithin5.length} renewal${dueWithin5.length === 1 ? '' : 's'} within 5 days: ${dueWithin5.map((d) => `${d.sub.name} (${d.days === 0 ? 'today' : d.days === 1 ? 'tomorrow' : `in ${d.days}d`})`).join(', ')}.`
          : `No active subscriptions due in the next 5 days. All ${activeSubs.length} active plan${activeSubs.length === 1 ? '' : 's'} monitored daily.`,
    startedDate: win.startDate,
    startedLabel,
    cadence: 'Daily',
    targetView: 'subscriptions',
    actionLabel: 'Manage subs',
  };

  // 3. Budgets, Alerts & Safe-to-Spend
  const isOver = safeToSpend.isOverCommitted && safeToSpend.overallAvailable > 0;
  const topic3: TopicAlert = {
    topicNumber: 3,
    topicTitle: 'Budgets, Alerts & Safe-to-Spend',
    severity: isOver
      ? 'urgent'
      : safeToSpend.overallBase === 0 && safeToSpend.overallAvailable === 0
        ? 'warning'
        : 'ok',
    severityLabel: isOver
      ? 'Over-committed'
      : safeToSpend.overallBase === 0 && safeToSpend.overallAvailable === 0
        ? 'Setup needed'
        : 'Daily limit',
    message: isOver
      ? `Safe-to-Spend hit ${formatMoney(0, currency)}/day after unpaid subscriptions. Pause non-essential spending today.`
      : safeToSpend.overallBase === 0 && safeToSpend.overallAvailable === 0
        ? 'Set an overall monthly budget to unlock your daily Safe-to-Spend alert.'
        : `Today’s safe limit is ${formatMoney(safeToSpend.safeToSpendPerDay, currency)}/day for the remaining ${safeToSpend.daysLeftIncludingToday} day${safeToSpend.daysLeftIncludingToday === 1 ? '' : 's'}.`,
    startedDate: win.startDate,
    startedLabel,
    cadence: 'Daily',
    targetView: 'budgets',
    actionLabel: 'Set budgets',
  };

  // 4. Carry-Over & Auto-Recalculation
  const exceeded = budgetAlerts.filter((b) => b.status === 'exceeded');
  const warnings = budgetAlerts.filter((b) => b.status === 'warning');
  const currMonth = budgetHistory.byMonth[currentYM];
  const configuredCount = currMonth
    ? EXPENSE_CATEGORIES.filter((c) => currMonth[c].status !== 'unset').length
    : 0;
  const topic4: TopicAlert = {
    topicNumber: 4,
    topicTitle: 'Carry-Over & Auto-Recalculation',
    severity: exceeded.length > 0 ? 'urgent' : warnings.length > 0 ? 'warning' : 'ok',
    severityLabel:
      exceeded.length > 0 ? 'Exceeded' : warnings.length > 0 ? 'Warning' : 'On track',
    message:
      exceeded.length > 0
        ? `Exceeded available budget (with carry-over) in ${exceeded.map((b) => (b.key === 'overall' ? 'Overall' : b.key)).join(', ')}. Review history daily.`
        : warnings.length > 0
          ? `Approaching 80%+ limit in ${warnings.map((b) => (b.key === 'overall' ? 'Overall' : b.key)).join(', ')}. Adjust spending this week.`
          : `All ${configuredCount} configured category budgets are healthy under 80% after carry-over.`,
    startedDate: win.startDate,
    startedLabel,
    cadence: 'Daily',
    targetView: 'budgets',
    actionLabel: 'View history',
  };

  // 5. Month-End Forecast
  const forecastOver =
    forecast.availableBudget > 0 && forecast.projectedMonthEndTotal > forecast.availableBudget;
  const topic5: TopicAlert = {
    topicNumber: 5,
    topicTitle: 'Month-End Forecast',
    severity: forecastOver ? 'warning' : 'ok',
    severityLabel: forecastOver ? 'Over pace' : 'On pace',
    message:
      forecast.availableBudget === 0
        ? `Projected month-end spend is ${formatMoney(forecast.projectedMonthEndTotal, currency)}. Set an overall budget to compare pace.`
        : forecastOver
          ? `Projected spend is ${formatMoney(forecast.projectedMonthEndTotal, currency)} (${formatMoney(Math.abs(forecast.projectedVariance), currency)} over available budget).`
          : `Projected spend is ${formatMoney(forecast.projectedMonthEndTotal, currency)} — ${formatMoney(forecast.projectedVariance, currency)} under available budget.`,
    startedDate: win.startDate,
    startedLabel,
    cadence: 'Daily',
    targetView: 'insights',
    actionLabel: 'Check forecast',
  };

  // 6. Smart Insights & Analytics Dashboard
  const topInsight =
    insightLines[0] ?? 'Add transactions or load demo data to unlock spending insights.';
  const topic6: TopicAlert = {
    topicNumber: 6,
    topicTitle: 'Smart Insights & Analytics Dashboard',
    severity: transactions.length === 0 ? 'reminder' : 'ok',
    severityLabel: transactions.length === 0 ? 'Setup' : 'Daily insight',
    message: topInsight,
    startedDate: win.startDate,
    startedLabel,
    cadence: 'Daily',
    targetView: 'insights',
    actionLabel: 'View charts',
  };

  // 7. CSV Import & Export
  const topic7: TopicAlert = {
    topicNumber: 7,
    topicTitle: 'CSV Import & Export',
    severity: 'reminder',
    severityLabel: 'Daily backup',
    message:
      transactions.length > 0
        ? `${transactions.length} local record${transactions.length === 1 ? '' : 's'} ready. Export a formula-safe CSV or JSON backup daily to stay protected.`
        : 'Download the starter CSV template or import an existing CSV with strict duplicate skipping.',
    startedDate: win.startDate,
    startedLabel,
    cadence: 'Daily',
    targetView: 'transactions',
    actionLabel: 'Open CSV tools',
  };

  // 8. Usable, Demo-Ready Product
  const topic8: TopicAlert = {
    topicNumber: 8,
    topicTitle: 'Usable, Demo-Ready Product',
    severity: transactions.length === 0 ? 'reminder' : 'ok',
    severityLabel: transactions.length === 0 ? 'Try demo' : 'Ready',
    message:
      transactions.length === 0
        ? 'Load 6 months of demo data in one click, or adjust today’s date in Settings to test renewals and forecasts.'
        : `All data persists across reloads. Active reference date: ${formatShortDate(today)} (editable in Settings).`,
    startedDate: win.startDate,
    startedLabel,
    cadence: 'Daily',
    targetView: 'settings',
    actionLabel: 'Open settings',
  };

  return [topic1, topic2, topic3, topic4, topic5, topic6, topic7, topic8];
}
