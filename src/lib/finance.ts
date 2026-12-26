import {
  BudgetHistoryMap,
  BudgetKey,
  BudgetsConfig,
  BudgetStatus,
  Category,
  CurrencyCode,
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  ForecastResult,
  HealthScoreResult,
  MonthBudgetState,
  MonthlySummary,
  QuickAddParsed,
  SafeToSpendResult,
  SavingsGoal,
  Subscription,
  Transaction,
} from '../types/finance';
import {
  addMonthsClamped,
  addMonthsYM,
  daysInMonth,
  diffDays,
  effectiveDayInMonth,
  enumerateMonths,
  formatDayMonth,
  monthKey,
  parseLocalDate,
  parseYM,
} from './dates';
import { formatMoney, parseAmountToMinor } from './money';

const BUDGET_KEYS: BudgetKey[] = ['overall', ...EXPENSE_CATEGORIES];

export function getBudgetStatus(
  baseBudget: number,
  available: number,
  spent: number
): { status: BudgetStatus; pct: number | null } {
  if (baseBudget <= 0 && available <= 0) {
    return { status: 'unset', pct: null };
  }
  if (available <= 0) {
    if (spent > 0) return { status: 'exceeded', pct: 100 };
    return { status: 'exceeded', pct: 100 };
  }
  const pct = (spent / available) * 100;
  if (pct >= 100) return { status: 'exceeded', pct };
  if (pct >= 80) return { status: 'warning', pct };
  return { status: 'ok', pct };
}

/**
 * Recalculates carry-over balances from the very first month with data
 * through currentYM. Never stores balances anywhere.
 */
export function computeBudgetHistory(
  transactions: Transaction[],
  budgets: BudgetsConfig,
  today: string
): BudgetHistoryMap {
  const currentYM = monthKey(today);
  const expenseMonths = transactions.map((t) => monthKey(t.date)).sort();
  const firstMonth =
    expenseMonths.length > 0 && expenseMonths[0] < currentYM
      ? expenseMonths[0]
      : currentYM;

  const months = enumerateMonths(firstMonth, currentYM);

  // Pre-aggregate expense spend per month per key
  const spendMap: Record<string, Record<BudgetKey, number>> = {};
  for (const ym of months) {
    spendMap[ym] = {
      overall: 0,
      Food: 0,
      Travel: 0,
      Rent: 0,
      Shopping: 0,
      Bills: 0,
      Other: 0,
    };
  }

  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    const ym = monthKey(tx.date);
    if (!spendMap[ym]) continue;
    // Count all expenses recorded for that month up to today when in current month
    // (or all expenses in historical months). Wait: if a user logs a future-dated
    // recurring expense in the current month, include it in month spend so it's
    // never double-counted with unpaid subscriptions.
    spendMap[ym].overall += tx.amount;
    if (tx.category !== 'Income') {
      spendMap[ym][tx.category] += tx.amount;
    }
  }

  const runningCarry: Record<BudgetKey, number> = {
    overall: 0,
    Food: 0,
    Travel: 0,
    Rent: 0,
    Shopping: 0,
    Bills: 0,
    Other: 0,
  };

  const byMonth: Record<string, Record<BudgetKey, MonthBudgetState>> = {};

  for (const ym of months) {
    const monthRecord = {} as Record<BudgetKey, MonthBudgetState>;
    for (const key of BUDGET_KEYS) {
      const baseBudget = budgets[key] || 0;
      const carryIn = runningCarry[key];
      const available = baseBudget + carryIn;
      const spent = spendMap[ym][key];
      const balance = baseBudget > 0 || carryIn !== 0 ? available - spent : 0;
      const { status, pct } = getBudgetStatus(baseBudget, available, spent);

      monthRecord[key] = {
        ym,
        key,
        baseBudget,
        carryIn,
        available,
        spent,
        balance,
        pct,
        status,
      };

      runningCarry[key] = balance;
    }
    byMonth[ym] = monthRecord;
  }

  return { firstMonth, months, byMonth };
}

/**
 * Checks whether an active subscription is scheduled for a given YYYY-MM month.
 * - Paused subscriptions never count.
 * - Monthly active subscriptions count once per month.
 * - Yearly active subscriptions count in full ONLY in their renewal month.
 */
export function isSubscriptionDueInMonth(sub: Subscription, ym: string): boolean {
  if (sub.status !== 'Active') return false;
  if (sub.cycle === 'Monthly') {
    return true;
  }
  // Yearly: match renewal month (and same year as nextRenewalDate or future annual cycle)
  const renewal = parseLocalDate(sub.nextRenewalDate);
  const target = parseYM(ym);
  return renewal.m === target.m && target.y >= renewal.y - 1 && (target.y - renewal.y) % 1 === 0 && (ym === monthKey(sub.nextRenewalDate) || target.y > renewal.y);
}

/**
 * Gets the clamped YYYY-MM-DD renewal date for a subscription in a given month.
 */
export function getSubscriptionDateInMonth(sub: Subscription, ym: string): string {
  const anchor = sub.anchorDay || parseLocalDate(sub.nextRenewalDate).d;
  return effectiveDayInMonth(ym, anchor);
}

/**
 * Determines whether a subscription is already represented in the month's transactions
 * so it is NEVER counted twice in Safe-to-Spend or Month-End Forecast.
 */
export function isSubscriptionAlreadyLoggedInMonth(
  sub: Subscription,
  monthExpenses: Transaction[]
): boolean {
  const nameLower = sub.name.trim().toLowerCase();
  return monthExpenses.some((tx) => {
    if (tx.type !== 'expense') return false;
    const noteLower = tx.note.trim().toLowerCase();
    const matchesNameAndAmount =
      nameLower.length > 0 && noteLower.includes(nameLower) && tx.amount === sub.amount;
    const matchesNameAndCat =
      nameLower.length >= 3 && noteLower.includes(nameLower) && tx.category === sub.category;
    return matchesNameAndAmount || matchesNameAndCat;
  });
}

export function getActiveMonthlyBurn(subscriptions: Subscription[]): number {
  return subscriptions.reduce((sum, sub) => {
    if (sub.status !== 'Active') return sum;
    if (sub.cycle === 'Monthly') return sum + sub.amount;
    return sum + Math.round(sub.amount / 12);
  }, 0);
}

export function getUpcomingRenewals(
  subscriptions: Subscription[],
  today: string,
  withinDays = 7
): { subscription: Subscription; daysUntil: number }[] {
  return subscriptions
    .filter((s) => s.status === 'Active')
    .map((s) => ({
      subscription: s,
      daysUntil: diffDays(today, s.nextRenewalDate),
    }))
    .filter((item) => item.daysUntil >= 0 && item.daysUntil <= withinDays)
    .sort((a, b) => a.daysUntil - b.daysUntil);
}

export function getOverdueRenewals(
  subscriptions: Subscription[],
  today: string
): { subscription: Subscription; daysUntil: number }[] {
  return subscriptions
    .filter((s) => s.status === 'Active')
    .map((s) => ({
      subscription: s,
      daysUntil: diffDays(today, s.nextRenewalDate),
    }))
    .filter((item) => item.daysUntil < 0)
    .sort((a, b) => a.daysUntil - b.daysUntil);
}

export function computeSafeToSpend(
  transactions: Transaction[],
  subscriptions: Subscription[],
  budgetHistory: BudgetHistoryMap,
  today: string
): SafeToSpendResult {
  const ym = monthKey(today);
  const { y, m, d } = parseLocalDate(today);
  const dim = daysInMonth(y, m);
  const daysLeftIncludingToday = Math.max(1, dim - d + 1);

  const overallState = budgetHistory.byMonth[ym]?.overall;
  const overallAvailable = overallState?.available ?? 0;
  const overallBase = overallState?.baseBudget ?? 0;
  const overallCarryIn = overallState?.carryIn ?? 0;

  const monthExpenses = transactions.filter(
    (t) => t.type === 'expense' && monthKey(t.date) === ym
  );
  const spentThisMonth = monthExpenses.reduce((sum, t) => sum + t.amount, 0);

  const unpaidSubscriptionsList: Subscription[] = [];
  const paidSubscriptionsList: Subscription[] = [];

  for (const sub of subscriptions) {
    if (!isSubscriptionDueInMonth(sub, ym)) continue;
    const alreadyLogged = isSubscriptionAlreadyLoggedInMonth(sub, monthExpenses);
    if (alreadyLogged) {
      paidSubscriptionsList.push(sub);
      continue;
    }
    // Check if renewal date in this month hasn't passed, or if nextRenewalDate is explicitly in this month
    const subDateInMonth = getSubscriptionDateInMonth(sub, ym);
    const subRenewalMonth = monthKey(sub.nextRenewalDate);
    if (subRenewalMonth === ym || subDateInMonth >= today) {
      unpaidSubscriptionsList.push(sub);
    } else {
      // Past date in this month whose nextRenewalDate was already rolled forward to next month
      paidSubscriptionsList.push(sub);
    }
  }

  const unpaidSubscriptionsThisMonth = unpaidSubscriptionsList.reduce(
    (sum, s) => sum + s.amount,
    0
  );

  const remainingOverallBudget = overallAvailable - spentThisMonth;
  const netPool = remainingOverallBudget - unpaidSubscriptionsThisMonth;
  const isOverCommitted = netPool < 0;
  const safeToSpendPerDay = Math.round(Math.max(0, netPool) / daysLeftIncludingToday);

  return {
    overallAvailable,
    overallBase,
    overallCarryIn,
    spentThisMonth,
    remainingOverallBudget,
    unpaidSubscriptionsThisMonth,
    unpaidSubscriptionsList,
    paidSubscriptionsList,
    daysLeftIncludingToday,
    daysInCurrentMonth: dim,
    dayOfMonth: d,
    safeToSpendPerDay,
    isOverCommitted,
  };
}

/**
 * Month-End Forecast:
 * (Non-recurring spend so far ÷ day of month × days in month)
 * + all recurring expenses and unpaid subscriptions for that month.
 * Never counts any item twice.
 */
export function computeMonthEndForecast(
  transactions: Transaction[],
  subscriptions: Subscription[],
  safeToSpend: SafeToSpendResult,
  today: string
): ForecastResult {
  const ym = monthKey(today);
  const { y, m, d } = parseLocalDate(today);
  const dim = daysInMonth(y, m);
  const dayOfMonth = Math.max(1, d);

  const monthExpenses = transactions.filter(
    (t) => t.type === 'expense' && monthKey(t.date) === ym
  );

  const nonRecurringSpendSoFar = monthExpenses
    .filter((t) => !t.recurring && t.date <= today)
    .reduce((sum, t) => sum + t.amount, 0);

  const recurringExpensesThisMonth = monthExpenses
    .filter((t) => t.recurring)
    .reduce((sum, t) => sum + t.amount, 0);

  const projectedNonRecurring = Math.round((nonRecurringSpendSoFar / dayOfMonth) * dim);
  const unpaidSubscriptionsThisMonth = safeToSpend.unpaidSubscriptionsThisMonth;
  const allRecurringAndSubs = recurringExpensesThisMonth + unpaidSubscriptionsThisMonth;
  const projectedMonthEndTotal = projectedNonRecurring + allRecurringAndSubs;

  const availableBudget = safeToSpend.overallAvailable;
  const projectedVariance = availableBudget - projectedMonthEndTotal;

  return {
    nonRecurringSpendSoFar,
    projectedNonRecurring,
    recurringExpensesThisMonth,
    unpaidSubscriptionsThisMonth,
    allRecurringAndSubs,
    projectedMonthEndTotal,
    availableBudget,
    projectedVariance,
  };
}

export function computeMonthlySummaries(
  transactions: Transaction[],
  endYM: string,
  count = 6
): MonthlySummary[] {
  const months: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    months.push(addMonthsYM(endYM, -i));
  }

  return months.map((ym) => {
    const byCategory: Record<ExpenseCategory, number> = {
      Food: 0,
      Travel: 0,
      Rent: 0,
      Shopping: 0,
      Bills: 0,
      Other: 0,
    };
    let income = 0;
    let expense = 0;

    for (const tx of transactions) {
      if (monthKey(tx.date) !== ym) continue;
      if (tx.type === 'income') {
        income += tx.amount;
      } else {
        expense += tx.amount;
        if (tx.category !== 'Income') {
          byCategory[tx.category] += tx.amount;
        }
      }
    }

    return {
      ym,
      income,
      expense,
      net: income - expense,
      byCategory,
    };
  });
}

export function generateInsights(
  transactions: Transaction[],
  subscriptions: Subscription[],
  budgetHistory: BudgetHistoryMap,
  today: string,
  currency: CurrencyCode
): string[] {
  const currentYM = monthKey(today);
  const prevYM = addMonthsYM(currentYM, -1);
  const summaries = computeMonthlySummaries(transactions, currentYM, 2);
  const prev = summaries[0];
  const curr = summaries[1];
  const lines: string[] = [];

  if (curr.expense === 0 && curr.income === 0) {
    return ['Add transactions for this month to see spending comparisons and trends.'];
  }

  // Category deltas (handles zero previous month safely without NaN/Infinity)
  const deltas: { cat: ExpenseCategory; diff: number; currVal: number; prevVal: number }[] =
    EXPENSE_CATEGORIES.map((cat) => ({
      cat,
      diff: curr.byCategory[cat] - prev.byCategory[cat],
      currVal: curr.byCategory[cat],
      prevVal: prev.byCategory[cat],
    })).filter((d) => d.currVal > 0 || d.prevVal > 0);

  const biggestIncrease = [...deltas]
    .filter((d) => d.diff > 0)
    .sort((a, b) => b.diff - a.diff)[0];

  if (biggestIncrease) {
    if (biggestIncrease.prevVal === 0) {
      lines.push(
        `You spent ${formatMoney(biggestIncrease.currVal, currency)} on ${biggestIncrease.cat} this month (${formatMoney(0, currency)} last month).`
      );
    } else {
      const pct = Math.round((biggestIncrease.diff / biggestIncrease.prevVal) * 100);
      lines.push(
        `You spent ${pct}% more on ${biggestIncrease.cat} this month compared to last month (${formatMoney(biggestIncrease.currVal, currency)} vs ${formatMoney(biggestIncrease.prevVal, currency)}).`
      );
    }
  }

  const biggestDecrease = [...deltas]
    .filter((d) => d.diff < 0)
    .sort((a, b) => a.diff - b.diff)[0];

  if (biggestDecrease && biggestDecrease.prevVal > 0) {
    if (biggestDecrease.currVal === 0) {
      lines.push(
        `You have spent ${formatMoney(0, currency)} on ${biggestDecrease.cat} so far this month, down from ${formatMoney(biggestDecrease.prevVal, currency)} last month.`
      );
    } else {
      const pct = Math.round((Math.abs(biggestDecrease.diff) / biggestDecrease.prevVal) * 100);
      lines.push(
        `${biggestDecrease.cat} spending is down ${pct}% from last month (saving ${formatMoney(Math.abs(biggestDecrease.diff), currency)}).`
      );
    }
  }

  // Overall month-over-month spending comparison
  if (prev.expense === 0 && curr.expense > 0) {
    lines.push(
      `This month's total spending is ${formatMoney(curr.expense, currency)} with no recorded spending in ${prevYM}.`
    );
  } else if (prev.expense > 0) {
    const overallPct = Math.round(((curr.expense - prev.expense) / prev.expense) * 100);
    if (overallPct > 0) {
      lines.push(
        `Total expenses are ${overallPct}% higher than last month so far.`
      );
    } else if (overallPct < 0) {
      lines.push(
        `Total expenses are ${Math.abs(overallPct)}% lower than last month so far.`
      );
    } else {
      lines.push('Total expenses match last month exactly so far.');
    }
  }

  // Top category share
  if (curr.expense > 0) {
    const top = [...EXPENSE_CATEGORIES]
      .map((cat) => ({ cat, val: curr.byCategory[cat] }))
      .sort((a, b) => b.val - a.val)[0];
    if (top && top.val > 0) {
      const share = Math.round((top.val / curr.expense) * 100);
      lines.push(
        `${top.cat} accounts for ${share}% of your spending this month (${formatMoney(top.val, currency)}).`
      );
    }
  }

  // Savings rate
  if (curr.income > 0) {
    const rate = Math.round(((curr.income - curr.expense) / curr.income) * 100);
    lines.push(
      rate >= 0
        ? `Current savings rate is ${rate}% of this month's income.`
        : `You have spent ${Math.abs(rate)}% more than your income recorded this month.`
    );
  }

  // Budget warning note
  const monthBudgets = budgetHistory.byMonth[currentYM];
  if (monthBudgets) {
    const exceeded = EXPENSE_CATEGORIES.filter((c) => monthBudgets[c].status === 'exceeded');
    if (exceeded.length > 0) {
      lines.push(
        `Exceeded available budget in: ${exceeded.join(', ')}. Carry-over balances have been applied.`
      );
    }
  }

  // Subscriptions note
  const monthlyBurn = getActiveMonthlyBurn(subscriptions);
  if (monthlyBurn > 0 && curr.income > 0) {
    const burnShare = Math.round((monthlyBurn / curr.income) * 100);
    lines.push(
      `Active subscriptions average ${formatMoney(monthlyBurn, currency)}/month (${burnShare}% of this month's income).`
    );
  }

  return lines.slice(0, 5);
}

export function computeHealthScore(
  transactions: Transaction[],
  subscriptions: Subscription[],
  budgetHistory: BudgetHistoryMap,
  forecast: ForecastResult,
  today: string
): HealthScoreResult {
  const ym = monthKey(today);
  const monthSummary = computeMonthlySummaries(transactions, ym, 1)[0];
  const monthBudgets = budgetHistory.byMonth[ym];
  const monthlyBurn = getActiveMonthlyBurn(subscriptions);

  // 1. Budget Discipline (35 pts)
  let budgetScore = 20;
  let budgetSummary = 'Set monthly budgets to unlock full tracking.';
  if (monthBudgets && monthBudgets.overall.available > 0) {
    const overallPct = (monthBudgets.overall.spent / monthBudgets.overall.available) * 100;
    const basePts =
      overallPct <= 80 ? 25 : overallPct <= 100 ? Math.round(25 - ((overallPct - 80) / 20) * 12) : Math.max(0, Math.round(13 - (overallPct - 100) * 0.4));
    const configuredCats = EXPENSE_CATEGORIES.filter(
      (c) => monthBudgets[c].status !== 'unset'
    );
    const exceededCats = configuredCats.filter((c) => monthBudgets[c].status === 'exceeded').length;
    const catBonus =
      configuredCats.length > 0
        ? Math.round(((configuredCats.length - exceededCats) / configuredCats.length) * 10)
        : 10;
    budgetScore = Math.max(0, Math.min(35, basePts + catBonus));
    budgetSummary = `${Math.round(overallPct)}% of available overall budget used · ${exceededCats} exceeded category budget${exceededCats === 1 ? '' : 's'}.`;
  }

  // 2. Savings Rate (25 pts)
  let savingsScore = 10;
  let savingsSummary = 'Add income transactions to measure your savings rate.';
  if (monthSummary.income > 0) {
    const rate = (monthSummary.income - monthSummary.expense) / monthSummary.income;
    if (rate >= 0.25) savingsScore = 25;
    else if (rate >= 0) savingsScore = Math.round((rate / 0.25) * 25);
    else savingsScore = 0;
    savingsSummary = `${Math.round(rate * 100)}% saved this month (25 pts at ≥25% savings rate).`;
  }

  // 3. Subscription Load (20 pts)
  let subScore = 20;
  let subSummary = 'No active subscriptions.';
  if (monthlyBurn > 0) {
    const denom = monthSummary.income > 0 ? monthSummary.income : monthBudgets?.overall.baseBudget || 0;
    if (denom > 0) {
      const share = monthlyBurn / denom;
      if (share <= 0.1) subScore = 20;
      else if (share <= 0.25) subScore = Math.round(20 - ((share - 0.1) / 0.15) * 14);
      else subScore = Math.max(0, Math.round(6 - (share - 0.25) * 20));
      subSummary = `Monthly burn is ${Math.round(share * 100)}% of ${monthSummary.income > 0 ? 'income' : 'base budget'} (20 pts at ≤10%).`;
    } else {
      subScore = 12;
      subSummary = 'Add income or an overall budget to measure subscription load.';
    }
  }

  // 4. Forecast Safety (20 pts)
  let forecastScore = 10;
  let forecastSummary = 'Set an overall budget to score your month-end forecast.';
  if (forecast.availableBudget > 0) {
    const ratio = forecast.projectedMonthEndTotal / forecast.availableBudget;
    if (ratio <= 0.9) forecastScore = 20;
    else if (ratio <= 1.0) forecastScore = 16;
    else if (ratio <= 1.15) forecastScore = 8;
    else forecastScore = 0;
    forecastSummary =
      ratio <= 1
        ? `Projected spend is ${Math.round(ratio * 100)}% of available budget.`
        : `Projected spend exceeds available budget by ${Math.round((ratio - 1) * 100)}%.`;
  }

  const total = Math.max(0, Math.min(100, budgetScore + savingsScore + subScore + forecastScore));
  const label: HealthScoreResult['label'] =
    total >= 80 ? 'Strong' : total >= 60 ? 'Steady' : total >= 40 ? 'Needs Attention' : 'Critical';

  return {
    total,
    label,
    factors: [
      { id: 'budget', label: 'Budget Discipline', score: budgetScore, maxScore: 35, summary: budgetSummary },
      { id: 'savings', label: 'Savings Rate', score: savingsScore, maxScore: 25, summary: savingsSummary },
      { id: 'subs', label: 'Subscription Load', score: subScore, maxScore: 20, summary: subSummary },
      { id: 'forecast', label: 'Forecast Safety', score: forecastScore, maxScore: 20, summary: forecastSummary },
    ],
  };
}

export function estimateGoalFinishDate(goal: SavingsGoal, today: string): string | null {
  const remaining = goal.targetAmount - goal.currentAmount;
  if (remaining <= 0) return 'Completed';
  if (goal.monthlyContribution <= 0) return null;
  const monthsNeeded = Math.ceil(remaining / goal.monthlyContribution);
  const finishYMD = addMonthsClamped(today, monthsNeeded);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const { y, m } = parseLocalDate(finishYMD);
  return `${months[m - 1]} ${y} (~${monthsNeeded} mo)`;
}

/**
 * Natural language Quick Add parser.
 * Examples:
 * - "250 food lunch" -> ₹250, expense, Food, "lunch"
 * - "1200.50 travel uber airport" -> ₹1200.50, expense, Travel, "uber airport"
 * - "50000 income monthly salary" -> ₹50000, income, Income, "monthly salary"
 * - "coffee 180" -> ₹180, expense, Food, "coffee"
 */
export function parseQuickAdd(input: string): QuickAddParsed | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const tokens = trimmed.split(/\s+/);
  // Find first positive numeric token (ignoring leading currency symbols)
  let amountIdx = -1;
  let amountMinor: number | null = null;
  for (let i = 0; i < tokens.length; i += 1) {
    const cleaned = tokens[i].replace(/^[₹$€£¥]+/, '');
    const parsed = parseAmountToMinor(cleaned);
    if (parsed !== null && parsed > 0) {
      amountIdx = i;
      amountMinor = parsed;
      break;
    }
  }

  if (amountMinor === null || amountIdx === -1) return null;

  const rest = tokens.filter((_, idx) => idx !== amountIdx);
  const keywords: Record<string, { type: 'expense' | 'income'; category: Category }> = {
    income: { type: 'income', category: 'Income' },
    salary: { type: 'income', category: 'Income' },
    freelance: { type: 'income', category: 'Income' },
    bonus: { type: 'income', category: 'Income' },
    refund: { type: 'income', category: 'Income' },
    dividend: { type: 'income', category: 'Income' },
    food: { type: 'expense', category: 'Food' },
    lunch: { type: 'expense', category: 'Food' },
    dinner: { type: 'expense', category: 'Food' },
    breakfast: { type: 'expense', category: 'Food' },
    coffee: { type: 'expense', category: 'Food' },
    groceries: { type: 'expense', category: 'Food' },
    grocery: { type: 'expense', category: 'Food' },
    snack: { type: 'expense', category: 'Food' },
    restaurant: { type: 'expense', category: 'Food' },
    travel: { type: 'expense', category: 'Travel' },
    uber: { type: 'expense', category: 'Travel' },
    ola: { type: 'expense', category: 'Travel' },
    cab: { type: 'expense', category: 'Travel' },
    taxi: { type: 'expense', category: 'Travel' },
    metro: { type: 'expense', category: 'Travel' },
    train: { type: 'expense', category: 'Travel' },
    flight: { type: 'expense', category: 'Travel' },
    fuel: { type: 'expense', category: 'Travel' },
    petrol: { type: 'expense', category: 'Travel' },
    rent: { type: 'expense', category: 'Rent' },
    lease: { type: 'expense', category: 'Rent' },
    shopping: { type: 'expense', category: 'Shopping' },
    shop: { type: 'expense', category: 'Shopping' },
    amazon: { type: 'expense', category: 'Shopping' },
    clothes: { type: 'expense', category: 'Shopping' },
    shoes: { type: 'expense', category: 'Shopping' },
    bills: { type: 'expense', category: 'Bills' },
    bill: { type: 'expense', category: 'Bills' },
    electricity: { type: 'expense', category: 'Bills' },
    internet: { type: 'expense', category: 'Bills' },
    wifi: { type: 'expense', category: 'Bills' },
    phone: { type: 'expense', category: 'Bills' },
    water: { type: 'expense', category: 'Bills' },
    other: { type: 'expense', category: 'Other' },
  };

  let matchedType: 'expense' | 'income' = 'expense';
  let matchedCat: Category = 'Other';
  let consumedCategoryIdx = -1;

  for (let i = 0; i < rest.length; i += 1) {
    const low = rest[i].toLowerCase().replace(/[^a-z]/g, '');
    if (keywords[low]) {
      matchedType = keywords[low].type;
      matchedCat = keywords[low].category;
      // If user explicitly wrote exact category word, drop it from note if there are other words
      if (
        ['income', 'food', 'travel', 'rent', 'shopping', 'bills', 'other'].includes(low) &&
        rest.length > 1
      ) {
        consumedCategoryIdx = i;
      }
      break;
    }
  }

  let recurring = false;
  const noteTokens: string[] = [];
  for (let i = 0; i < rest.length; i += 1) {
    if (i === consumedCategoryIdx) continue;
    const low = rest[i].toLowerCase();
    if (low === 'recurring' || low === 'monthly') {
      recurring = true;
      continue;
    }
    noteTokens.push(rest[i]);
  }

  const rawNote = noteTokens.join(' ').trim();
  const note = rawNote
    ? rawNote.charAt(0).toUpperCase() + rawNote.slice(1)
    : matchedCat === 'Income'
      ? 'Income'
      : `${matchedCat} expense`;

  return {
    amountMinor,
    type: matchedType,
    category: matchedCat,
    note,
    recurring,
  };
}

export function getRenewalCountdownShort(today: string, renewalDate: string): string {
  const diff = diffDays(today, renewalDate);
  if (diff < 0) return `Overdue (${formatDayMonth(renewalDate)})`;
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff <= 7) return `In ${diff}d`;
  return formatDayMonth(renewalDate);
}
