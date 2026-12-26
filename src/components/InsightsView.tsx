import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CurrencyCode,
  EXPENSE_CATEGORIES,
  MonthlySummary,
  ThemeMode,
  isDarkTheme,
} from '../types/finance';
import { formatMonthLabel, monthKey } from '../lib/dates';
import { formatMoney } from '../lib/money';

interface InsightsViewProps {
  today: string;
  currency: CurrencyCode;
  theme: ThemeMode;
  monthlySummaries: MonthlySummary[];
  insightLines: string[];
}

const CATEGORY_COLORS: Record<string, string> = {
  Food: '#0F766E',
  Rent: '#334155',
  Shopping: '#D97706',
  Bills: '#2563EB',
  Travel: '#059669',
  Other: '#64748B',
};

const CATEGORY_COLORS_DARK: Record<string, string> = {
  Food: '#2DD4BF',
  Rent: '#94A3B8',
  Shopping: '#FBBF24',
  Bills: '#60A5FA',
  Travel: '#34D399',
  Other: '#CBD5E1',
};

export function InsightsView({
  today,
  currency,
  theme,
  monthlySummaries,
  insightLines,
}: InsightsViewProps) {
  const currentYM = monthKey(today);
  const currentSummary = monthlySummaries[monthlySummaries.length - 1];
  const isDark = isDarkTheme(theme);
  const palette = isDark ? CATEGORY_COLORS_DARK : CATEGORY_COLORS;
  const axisColor = isDark ? '#94A3B8' : '#64748B';
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tooltipBg = isDark ? '#111827' : '#FFFFFF';
  const tooltipBorder = isDark ? '#334155' : '#E2E8F0';

  const categoryData = useMemo(() => {
    if (!currentSummary) return [];
    return EXPENSE_CATEGORIES.map((cat) => ({
      name: cat,
      value: Math.round(currentSummary.byCategory[cat] / 100 * 100) / 100,
      minor: currentSummary.byCategory[cat],
      color: palette[cat],
    }))
      .filter((d) => d.minor > 0)
      .sort((a, b) => b.minor - a.minor);
  }, [currentSummary, palette]);

  const trendData = useMemo(() => {
    return monthlySummaries.map((s) => ({
      month: formatMonthLabel(s.ym, true).split(' ')[0],
      fullMonth: formatMonthLabel(s.ym, true),
      income: s.income / 100,
      expense: s.expense / 100,
      incomeMinor: s.income,
      expenseMinor: s.expense,
    }));
  }, [monthlySummaries]);

  const hasAnyData = monthlySummaries.some((s) => s.income > 0 || s.expense > 0);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Insights
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Spending breakdown for {formatMonthLabel(currentYM)} and 6-month cash flow trends.
        </p>
      </div>

      {/* Insight Lines */}
      <section className="glass-card p-5 sm:p-6">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-3">
          Highlights this month
        </h2>
        <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
          {insightLines.map((line, idx) => (
            <li key={idx} className="flex items-start gap-2.5">
              <span className="font-mono text-xs text-[#0F766E] dark:text-teal-300 mt-0.5 shrink-0">
                0{idx + 1}.
              </span>
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </section>

      {!hasAnyData ? (
        <div className="glass-card p-12 text-center">
          <p className="text-sm font-medium text-slate-900 dark:text-white">
            No chart data yet
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Add transactions or load demo data in Settings to visualize spending patterns.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Category Breakdown Donut */}
          <section className="glass-card p-5 sm:p-6">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Category breakdown
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {formatMonthLabel(currentYM)} expenses
            </p>

            {categoryData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-xs text-slate-500">
                No expenses recorded this month yet.
              </div>
            ) : (
              <div className="mt-4">
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={58}
                        outerRadius={92}
                        paddingAngle={2}
                        stroke="none"
                      >
                        {categoryData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: unknown) =>
                          formatMoney(Math.round(Number(value) * 100), currency)
                        }
                        contentStyle={{
                          backgroundColor: tooltipBg,
                          borderColor: tooltipBorder,
                          borderRadius: '0.75rem',
                          fontSize: '12px',
                          color: isDark ? '#F3F4F6' : '#111827',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  {categoryData.map((item) => {
                    const share =
                      currentSummary && currentSummary.expense > 0
                        ? Math.round((item.minor / currentSummary.expense) * 100)
                        : 0;
                    return (
                      <div key={item.name} className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 truncate text-slate-700 dark:text-slate-300">
                          <span
                            className="h-2.5 w-2.5 rounded-xs shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          {item.name}
                        </span>
                        <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400 shrink-0">
                          {share}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* Top Categories Bar */}
          <section className="glass-card p-5 sm:p-6">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Top categories
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Ranked by spend in {formatMonthLabel(currentYM)}
            </p>

            {categoryData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-xs text-slate-500">
                No expenses recorded this month yet.
              </div>
            ) : (
              <div className="h-72 w-full mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={categoryData}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                    <XAxis
                      type="number"
                      tick={{ fill: axisColor, fontSize: 11 }}
                      tickFormatter={(v) => formatMoney(Math.round(Number(v) * 100), currency, { compact: true })}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={70}
                      tick={{ fill: axisColor, fontSize: 12 }}
                    />
                    <Tooltip
                      formatter={(value: unknown) =>
                        formatMoney(Math.round(Number(value) * 100), currency)
                      }
                      contentStyle={{
                        backgroundColor: tooltipBg,
                        borderColor: tooltipBorder,
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                        color: isDark ? '#F3F4F6' : '#111827',
                      }}
                    />
                    <Bar dataKey="value" radius={[0, 6, 6, 0]} maxBarSize={26}>
                      {categoryData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* Monthly Income vs Expense Line */}
          <section className="lg:col-span-2 glass-card p-5 sm:p-6">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Monthly income vs expense
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              6-month trend ending {formatMonthLabel(currentYM)}
            </p>

            <div className="h-72 sm:h-80 w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData} margin={{ top: 8, right: 16, left: 4, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: axisColor, fontSize: 12 }} />
                  <YAxis
                    tick={{ fill: axisColor, fontSize: 11 }}
                    tickFormatter={(v) => formatMoney(Math.round(Number(v) * 100), currency, { compact: true })}
                    width={64}
                  />
                  <Tooltip
                    labelFormatter={(_, payload) =>
                      payload && payload[0]?.payload?.fullMonth
                        ? String(payload[0].payload.fullMonth)
                        : ''
                    }
                    formatter={(value: unknown, name: unknown) => [
                      formatMoney(Math.round(Number(value) * 100), currency),
                      String(name) === 'income' ? 'Income' : 'Expense',
                    ]}
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      borderColor: tooltipBorder,
                      borderRadius: '0.75rem',
                      fontSize: '12px',
                      color: isDark ? '#F3F4F6' : '#111827',
                    }}
                  />
                  <Legend
                    formatter={(value) => (value === 'income' ? 'Income' : 'Expense')}
                    wrapperStyle={{ fontSize: '12px' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="income"
                    stroke={isDark ? '#34D399' : '#059669'}
                    strokeWidth={2.5}
                    dot={{ r: 3.5 }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="expense"
                    stroke={isDark ? '#F87171' : '#B91C1C'}
                    strokeWidth={2.5}
                    dot={{ r: 3.5 }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
