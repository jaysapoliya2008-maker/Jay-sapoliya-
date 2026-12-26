import { BudgetsConfig, SavingsGoal, SpendWiseData, Subscription, Transaction } from '../types/finance';
import { addDays, addMonthsClamped, addMonthsYM, daysInMonth, formatYMD, parseLocalDate, parseYM } from './dates';

const R = (rupees: number) => Math.round(rupees * 100);

function clampedDate(ym: string, day: number): string {
  const { y, m } = parseYM(ym);
  return formatYMD(y, m, Math.min(day, daysInMonth(y, m)));
}

/**
 * Generates 6 months of realistic demo data anchored strictly to `today`.
 * Guarantees:
 * - One category budget in WARNING (80–99%): Shopping (~88%)
 * - One category budget EXCEEDED (100%+): Food (~109%)
 * - Active subscriptions renewing within 7 days (e.g. +2d and +5d)
 * - Yearly subscription renewing in the current month (counted in full in forecast)
 * - Yearly subscription renewing in another month (NOT counted in this month's forecast)
 * - Paused subscription (excluded from burn and forecast)
 * - 31st-of-month subscription (clamped safely on Feb/Apr/etc.)
 * - Meaningful carry-over balances across all 6 months
 */
export function buildDemoData(today: string): Pick<SpendWiseData, 'transactions' | 'subscriptions' | 'budgets' | 'goals'> {
  const { y, m, d } = parseLocalDate(today);
  const currentYM = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}`;

  const budgets: BudgetsConfig = {
    overall: R(45000),
    Food: R(8000),
    Travel: R(4500),
    Rent: R(18000),
    Shopping: R(6000),
    Bills: R(4500),
    Other: R(4000),
  };

  const transactions: Transaction[] = [];
  let seq = 1;
  const pushTx = (
    date: string,
    type: 'expense' | 'income',
    category: Transaction['category'],
    rupees: number,
    note: string,
    recurring = false
  ) => {
    transactions.push({
      id: `demo_tx_${seq++}`,
      date,
      type,
      category,
      amount: R(rupees),
      note,
      recurring,
    });
  };

  // Historical 5 months (m-5 .. m-1)
  const monthlyProfiles = [
    { food: [2100, 1850, 1900, 1450], travel: [900, 1200, 1100], shopping: [2400, 1800], bills: [1950, 1100, 699], other: [1400, 1200], salary: 74000, side: 4500 },
    { food: [2200, 2000, 1750, 1300], travel: [1400, 950, 800], shopping: [3100, 2200], bills: [2050, 1100, 699], other: [1900, 900], salary: 74000, side: 0 },
    { food: [2400, 1950, 2250, 1650], travel: [1100, 1350, 1500], shopping: [2600, 1500], bills: [2200, 1100, 699], other: [1300, 1100], salary: 76000, side: 8000 },
    { food: [1900, 1750, 1800, 1400], travel: [850, 1150, 900], shopping: [2900, 2100], bills: [1880, 1100, 699], other: [1100, 1300], salary: 76000, side: 0 },
    { food: [2050, 1800, 1650, 1450], travel: [1050, 1250, 950], shopping: [2300, 1900], bills: [1980, 1100, 699], other: [1500, 850], salary: 78000, side: 5500 },
  ];

  for (let offset = 5; offset >= 1; offset -= 1) {
    const ym = addMonthsYM(currentYM, -offset);
    const p = monthlyProfiles[5 - offset];

    // Income
    pushTx(clampedDate(ym, 1), 'income', 'Income', p.salary, 'Monthly salary', true);
    if (p.side > 0) {
      pushTx(clampedDate(ym, 18), 'income', 'Income', p.side, 'Freelance design sprint', false);
    }

    // Rent (recurring)
    pushTx(clampedDate(ym, 3), 'expense', 'Rent', 18000, 'Apartment rent', true);

    // Bills
    pushTx(clampedDate(ym, 6), 'expense', 'Bills', p.bills[0], 'Electricity bill', false);
    pushTx(clampedDate(ym, 10), 'expense', 'Bills', p.bills[1], 'Fiber broadband', true);
    pushTx(clampedDate(ym, 14), 'expense', 'Bills', p.bills[2], 'Mobile postpaid plan', true);

    // Already paid subscriptions in history
    pushTx(clampedDate(ym, 12), 'expense', 'Bills', 649, 'Netflix Standard', true);
    pushTx(clampedDate(ym, 20), 'expense', 'Bills', 119, 'Spotify Individual', true);

    // Food
    pushTx(clampedDate(ym, 4), 'expense', 'Food', p.food[0], 'Weekly groceries', false);
    pushTx(clampedDate(ym, 11), 'expense', 'Food', p.food[1], 'Fresh market & pantry', false);
    pushTx(clampedDate(ym, 19), 'expense', 'Food', p.food[2], 'Weekend dining out', false);
    pushTx(clampedDate(ym, 25), 'expense', 'Food', p.food[3], 'Cafes and weekday lunches', false);

    // Travel
    pushTx(clampedDate(ym, 5), 'expense', 'Travel', p.travel[0], 'Metro pass reload', false);
    pushTx(clampedDate(ym, 15), 'expense', 'Travel', p.travel[1], 'Fuel refill', false);
    pushTx(clampedDate(ym, 24), 'expense', 'Travel', p.travel[2], 'Airport cab rides', false);

    // Shopping
    pushTx(clampedDate(ym, 9), 'expense', 'Shopping', p.shopping[0], 'Household essentials', false);
    pushTx(clampedDate(ym, 22), 'expense', 'Shopping', p.shopping[1], 'Clothing & accessories', false);

    // Other
    pushTx(clampedDate(ym, 13), 'expense', 'Other', p.other[0], 'Pharmacy & wellness', false);
    pushTx(clampedDate(ym, 27), 'expense', 'Other', p.other[1], 'Books and stationery', false);
  }

  // Current month (m) — calculate carry-ins in rupees so Food is reliably EXCEEDED (~109%) and Shopping is WARNING (~88%)
  const foodBudgetR = budgets.Food / 100;
  const shopBudgetR = budgets.Shopping / 100;
  const prevFoodCarryR =
    foodBudgetR * 5 -
    monthlyProfiles.reduce((s, p) => s + p.food.reduce((a, b) => a + b, 0), 0);
  const prevShopCarryR =
    shopBudgetR * 5 -
    monthlyProfiles.reduce((s, p) => s + p.shopping.reduce((a, b) => a + b, 0), 0);
  const currFoodAvailR = foodBudgetR + prevFoodCarryR;
  const currShopAvailR = shopBudgetR + prevShopCarryR;

  const targetFoodSpend = Math.round((currFoodAvailR * 1.09) / 100) * 100;
  const targetShopSpend = Math.round((currShopAvailR * 0.88) / 100) * 100;

  // Keep dates <= today when possible
  const safeDay = (desired: number) => Math.max(1, Math.min(desired, d));

  pushTx(clampedDate(currentYM, safeDay(1)), 'income', 'Income', 78000, 'Monthly salary', true);
  pushTx(clampedDate(currentYM, safeDay(3)), 'expense', 'Rent', 18000, 'Apartment rent', true);
  pushTx(clampedDate(currentYM, safeDay(4)), 'expense', 'Bills', 1100, 'Fiber broadband', true);
  pushTx(clampedDate(currentYM, safeDay(6)), 'expense', 'Bills', 1840, 'Electricity bill', false);

  // Food (EXCEEDED ~109% of available!)
  const f1 = Math.round(targetFoodSpend * 0.34);
  const f2 = Math.round(targetFoodSpend * 0.28);
  const f3 = Math.round(targetFoodSpend * 0.22);
  const f4 = Math.max(200, targetFoodSpend - f1 - f2 - f3);
  pushTx(clampedDate(currentYM, safeDay(2)), 'expense', 'Food', f1, 'Supermarket monthly stock-up', false);
  pushTx(clampedDate(currentYM, safeDay(7)), 'expense', 'Food', f2, 'Team dinner & celebration', false);
  pushTx(clampedDate(currentYM, safeDay(14)), 'expense', 'Food', f3, 'Takeaway & weekday lunches', false);
  pushTx(clampedDate(currentYM, safeDay(21)), 'expense', 'Food', f4, 'Artisan bakery & coffee run', false);

  // Shopping (WARNING ~88% of available!)
  const s1 = Math.round(targetShopSpend * 0.58);
  const s2 = Math.max(100, targetShopSpend - s1);
  pushTx(clampedDate(currentYM, safeDay(8)), 'expense', 'Shopping', s1, 'Winter jacket & shoes', false);
  pushTx(clampedDate(currentYM, safeDay(16)), 'expense', 'Shopping', s2, 'Desk lamp & home organizer', false);

  // Travel & Other (normal / healthy)
  pushTx(clampedDate(currentYM, safeDay(5)), 'expense', 'Travel', 1200, 'Metro & city commute', false);
  pushTx(clampedDate(currentYM, safeDay(12)), 'expense', 'Travel', 980, 'Airport cab', false);
  pushTx(clampedDate(currentYM, safeDay(18)), 'expense', 'Other', 850, 'Pharmacy & personal care', false);

  // Mark Netflix as already paid earlier this month if today > 12, so it shows Paid and isn't double counted!
  const netflixRenewal = d >= 12 ? addMonthsClamped(clampedDate(currentYM, 12), 1, 12) : clampedDate(currentYM, 12);
  if (d >= 12) {
    pushTx(clampedDate(currentYM, 12), 'expense', 'Bills', 649, 'Netflix Standard', true);
  }

  // Subscriptions:
  // 1) Renewal due in 2 days (within 7 days!)
  const dueSoon2 = addDays(today, 2);
  // 2) Yearly renewal due in 5 days (within 7 days & counted in full in current month's forecast)
  const dueSoon5 = addDays(today, 5);
  // 3) Yearly renewal 4 months from now (NOT counted in current month's forecast)
  const yearlyLater = addMonthsClamped(today, 4, Math.min(d, 15));
  // 4) 31st-of-month subscription (clamped safely on shorter months)
  const dimCurr = daysInMonth(y, m);
  const endOfMonthDate =
    d < dimCurr
      ? formatYMD(y, m, dimCurr)
      : addMonthsClamped(formatYMD(y, m, dimCurr), 1, 31);

  const subscriptions: Subscription[] = [
    {
      id: 'demo_sub_1',
      name: 'Spotify Individual',
      amount: R(119),
      cycle: 'Monthly',
      category: 'Bills',
      nextRenewalDate: dueSoon2,
      status: 'Active',
      anchorDay: parseLocalDate(dueSoon2).d,
    },
    {
      id: 'demo_sub_2',
      name: 'Amazon Prime Annual',
      amount: R(1499),
      cycle: 'Yearly',
      category: 'Shopping',
      nextRenewalDate: dueSoon5,
      status: 'Active',
      anchorDay: parseLocalDate(dueSoon5).d,
    },
    {
      id: 'demo_sub_3',
      name: 'Netflix Standard',
      amount: R(649),
      cycle: 'Monthly',
      category: 'Bills',
      nextRenewalDate: netflixRenewal,
      status: 'Active',
      anchorDay: 12,
    },
    {
      id: 'demo_sub_4',
      name: 'iCloud+ 200GB',
      amount: R(219),
      cycle: 'Monthly',
      category: 'Bills',
      nextRenewalDate: endOfMonthDate,
      status: 'Active',
      anchorDay: 31, // Demonstrates 31 Jan -> 28/29 Feb clamping!
    },
    {
      id: 'demo_sub_5',
      name: 'Domain & Cloud Backup',
      amount: R(2400),
      cycle: 'Yearly',
      category: 'Other',
      nextRenewalDate: yearlyLater,
      status: 'Active',
      anchorDay: parseLocalDate(yearlyLater).d,
    },
    {
      id: 'demo_sub_6',
      name: 'Gym Membership',
      amount: R(1800),
      cycle: 'Monthly',
      category: 'Other',
      nextRenewalDate: addMonthsClamped(today, 1, 1),
      status: 'Paused',
      anchorDay: 1,
    },
  ];

  const goals: SavingsGoal[] = [
    {
      id: 'demo_goal_1',
      name: 'Emergency Fund',
      targetAmount: R(180000),
      currentAmount: R(112500),
      monthlyContribution: R(12000),
    },
    {
      id: 'demo_goal_2',
      name: 'Laptop Upgrade',
      targetAmount: R(95000),
      currentAmount: R(38000),
      monthlyContribution: R(8000),
    },
  ];

  return { transactions, subscriptions, budgets, goals };
}
