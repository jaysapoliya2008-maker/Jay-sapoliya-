import {
  AppView,
  BudgetHistoryMap,
  CurrencyCode,
  ForecastResult,
  HealthScoreResult,
  MonthBudgetState,
  SafeToSpendResult,
  SavingsGoal,
  Subscription,
  Transaction,
} from '../types/finance';
import { HomeShowcaseSections } from './HomeShowcaseSections';
import { MonthLast5Window, TopicAlert } from '../lib/topicAlerts';

interface OverviewViewProps {
  today: string;
  currency: CurrencyCode;
  transactions: Transaction[];
  subscriptions: Subscription[];
  goals: SavingsGoal[];
  budgetHistory: BudgetHistoryMap;
  safeToSpend: SafeToSpendResult;
  forecast: ForecastResult;
  monthlyBurn: number;
  upcomingRenewals: { subscription: Subscription; daysUntil: number }[];
  overdueRenewals: { subscription: Subscription; daysUntil: number }[];
  budgetAlerts: MonthBudgetState[];
  healthScore: HealthScoreResult;
  onQuickAdd: (tx: Omit<Transaction, 'id'>) => void;
  onOpenAddModal: (prefill?: Partial<Omit<Transaction, 'id'>>) => void;
  onLoadDemo: () => void;
  onNavigate: (view: AppView) => void;
  onOpenCsvImport: () => void;
  topicAlerts: TopicAlert[];
  alertsWindow: MonthLast5Window;
  onOpenDailyAlerts: () => void;
}

export function OverviewView({
  today,
  currency,
  safeToSpend,
  forecast,
  monthlyBurn,
  onLoadDemo,
  onNavigate,
  onOpenCsvImport,
  topicAlerts,
  alertsWindow,
  onOpenDailyAlerts,
}: OverviewViewProps) {
  return (
    <div className="animate-fade-in">
      <HomeShowcaseSections
        today={today}
        currency={currency}
        safeToSpendPerDay={safeToSpend.safeToSpendPerDay}
        monthlyBurn={monthlyBurn}
        projectedMonthEndTotal={forecast.projectedMonthEndTotal}
        topicAlerts={topicAlerts}
        alertsWindow={alertsWindow}
        onOpenDailyAlerts={onOpenDailyAlerts}
        onNavigate={onNavigate}
        onLoadDemo={onLoadDemo}
        onOpenCsvImport={onOpenCsvImport}
      />
    </div>
  );
}
