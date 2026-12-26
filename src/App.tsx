/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppView, Subscription, Transaction } from './types/finance';
import { addMonthsClamped } from './lib/dates';
import { useSpendWise } from './hooks/useSpendWise';
import { buildAllTopicAlerts, getMonthLast5DaysWindow } from './lib/topicAlerts';
import { Shell } from './components/Shell';
import { OverviewView } from './components/OverviewView';
import { TransactionsView } from './components/TransactionsView';
import { SubscriptionsView } from './components/SubscriptionsView';
import { BudgetsView } from './components/BudgetsView';
import { InsightsView } from './components/InsightsView';
import { SettingsView } from './components/SettingsView';
import { TransactionModal } from './components/TransactionModal';
import { SubscriptionModal } from './components/SubscriptionModal';
import { CsvImportModal } from './components/CsvImportModal';
import { ConfirmModal } from './components/ConfirmModal';
import { Toast } from './components/Toast';
import { SplashScreen } from './components/SplashScreen';
import { DailyAlertsModal } from './components/DailyAlertsModal';

const DAILY_ALERTS_KEY = 'batterlife_daily_alerts_v1';
const SPLASH_SEEN_KEY = 'batterlife_splash_seen_v1';

function hasSeenSplash(): boolean {
  try {
    return window.localStorage.getItem(SPLASH_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

interface DailyAlertsPref {
  lastShownDate: string;
  readDate: string;
  readIds: number[];
}

function loadDailyAlertsPref(): DailyAlertsPref {
  try {
    const raw = window.localStorage.getItem(DAILY_ALERTS_KEY);
    if (!raw) return { lastShownDate: '', readDate: '', readIds: [] };
    const parsed = JSON.parse(raw) as Partial<DailyAlertsPref>;
    return {
      lastShownDate: typeof parsed.lastShownDate === 'string' ? parsed.lastShownDate : '',
      readDate: typeof parsed.readDate === 'string' ? parsed.readDate : '',
      readIds: Array.isArray(parsed.readIds) ? parsed.readIds : [],
    };
  } catch {
    return { lastShownDate: '', readDate: '', readIds: [] };
  }
}

export default function App() {
  const sw = useSpendWise();
  const [showSplash, setShowSplash] = useState(() => !hasSeenSplash());
  const handleSplashFinish = useCallback(() => {
    try {
      window.localStorage.setItem(SPLASH_SEEN_KEY, '1');
    } catch {
      // ignore storage errors
    }
    setShowSplash(false);
  }, []);
  const [activeView, setActiveView] = useState<AppView>('overview');
  const [dailyAlertsOpen, setDailyAlertsOpen] = useState(false);
  const [alertsPref, setAlertsPref] = useState<DailyAlertsPref>(loadDailyAlertsPref);

  useEffect(() => {
    try {
      window.localStorage.setItem(DAILY_ALERTS_KEY, JSON.stringify(alertsPref));
    } catch {
      // ignore storage errors
    }
  }, [alertsPref]);

  const alertsWindow = useMemo(() => getMonthLast5DaysWindow(sw.today), [sw.today]);

  // Show daily alerts automatically once per app-wide `today` ONLY during the last 5 days of the month
  useEffect(() => {
    if (showSplash || !alertsWindow.isActive) return;
    if (alertsPref.lastShownDate !== sw.today) {
      setDailyAlertsOpen(true);
      setAlertsPref((prev) => ({
        lastShownDate: sw.today,
        readDate: prev.readDate === sw.today ? prev.readDate : sw.today,
        readIds: prev.readDate === sw.today ? prev.readIds : [],
      }));
    }
  }, [showSplash, alertsWindow.isActive, sw.today, alertsPref.lastShownDate]);

  const activeReadIds = alertsPref.readDate === sw.today ? alertsPref.readIds : [];

  const handleToggleAlertRead = useCallback(
    (topicNumber: number) => {
      setAlertsPref((prev) => {
        const currentIds = prev.readDate === sw.today ? prev.readIds : [];
        const nextIds = currentIds.includes(topicNumber)
          ? currentIds.filter((id) => id !== topicNumber)
          : [...currentIds, topicNumber];
        return {
          ...prev,
          readDate: sw.today,
          readIds: nextIds,
        };
      });
    },
    [sw.today]
  );

  const handleMarkAllAlertsRead = useCallback(() => {
    setAlertsPref((prev) => ({
      ...prev,
      readDate: sw.today,
      readIds: [1, 2, 3, 4, 5, 6, 7, 8],
    }));
  }, [sw.today]);

  const topicAlerts = useMemo(
    () =>
      alertsWindow.isActive
        ? buildAllTopicAlerts({
            today: sw.today,
            currency: sw.currency,
            transactions: sw.data.transactions,
            subscriptions: sw.data.subscriptions,
            budgetHistory: sw.budgetHistory,
            safeToSpend: sw.safeToSpend,
            forecast: sw.forecast,
            budgetAlerts: sw.budgetAlerts,
            insightLines: sw.insightLines,
          })
        : [],
    [
      alertsWindow.isActive,
      sw.today,
      sw.currency,
      sw.data.transactions,
      sw.data.subscriptions,
      sw.budgetHistory,
      sw.safeToSpend,
      sw.forecast,
      sw.budgetAlerts,
      sw.insightLines,
    ]
  );

  // Modal states
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [txPrefill, setTxPrefill] = useState<Partial<Omit<Transaction, 'id'>> | null>(null);

  const [subModalOpen, setSubModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<Subscription | null>(null);

  const [csvImportOpen, setCsvImportOpen] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const openAddTx = (prefill?: Partial<Omit<Transaction, 'id'>>) => {
    setEditingTx(null);
    setTxPrefill(prefill ?? null);
    setTxModalOpen(true);
  };

  const openEditTx = (tx: Transaction) => {
    setEditingTx(tx);
    setTxPrefill(null);
    setTxModalOpen(true);
  };

  const handleSaveTx = (payload: Omit<Transaction, 'id'>) => {
    if (editingTx) {
      sw.updateTransaction(editingTx.id, payload);
    } else {
      sw.addTransaction(payload);
    }
  };

  const openAddSub = () => {
    setEditingSub(null);
    setSubModalOpen(true);
  };

  const openEditSub = (sub: Subscription) => {
    setEditingSub(sub);
    setSubModalOpen(true);
  };

  const handleSaveSub = (payload: Omit<Subscription, 'id' | 'anchorDay'>) => {
    if (editingSub) {
      sw.updateSubscription(editingSub.id, payload);
    } else {
      sw.addSubscription(payload);
    }
  };

  const handleMarkSubRenewed = (sub: Subscription) => {
    // 1. Log recurring expense for this cycle
    sw.addTransaction({
      date: sw.today,
      type: 'expense',
      category: sub.category,
      amount: sub.amount,
      note: sub.name,
      recurring: true,
    });
    // 2. Advance nextRenewalDate safely while preserving anchorDay (31 Jan -> 28/29 Feb -> 31 Mar)
    const nextDate = addMonthsClamped(
      sub.nextRenewalDate,
      sub.cycle === 'Yearly' ? 12 : 1,
      sub.anchorDay
    );
    sw.updateSubscription(sub.id, {
      name: sub.name,
      amount: sub.amount,
      cycle: sub.cycle,
      category: sub.category,
      nextRenewalDate: nextDate,
      status: sub.status,
      anchorDay: sub.anchorDay,
    });
    sw.showToast(`Marked "${sub.name}" paid — next renewal ${nextDate}.`);
  };

  const handleBulkCsvImport = (imported: Transaction[]) => {
    sw.bulkAddTransactions(imported);
    if (imported.length > 0) {
      sw.showToast(`Imported ${imported.length} transaction${imported.length === 1 ? '' : 's'} from CSV.`);
    }
  };

  return (
    <>
      {showSplash && (
        <SplashScreen durationMs={5000} onFinish={handleSplashFinish} />
      )}
      <Shell
        activeView={activeView}
        onNavigate={setActiveView}
        today={sw.today}
        theme={sw.theme}
        onToggleTheme={sw.toggleTheme}
        onSetTheme={sw.setTheme}
        onQuickAddOpen={() => openAddTx()}
        alertCount={sw.budgetAlerts.length}
        renewalAlertCount={sw.upcomingRenewals.length + sw.overdueRenewals.length}
      >
        {activeView === 'overview' && (
          <OverviewView
            today={sw.today}
            currency={sw.currency}
            transactions={sw.data.transactions}
            subscriptions={sw.data.subscriptions}
            goals={sw.data.goals}
            budgetHistory={sw.budgetHistory}
            safeToSpend={sw.safeToSpend}
            forecast={sw.forecast}
            monthlyBurn={sw.monthlyBurn}
            upcomingRenewals={sw.upcomingRenewals}
            overdueRenewals={sw.overdueRenewals}
            budgetAlerts={sw.budgetAlerts}
            healthScore={sw.healthScore}
            onQuickAdd={sw.addTransaction}
            onOpenAddModal={openAddTx}
            onLoadDemo={sw.loadDemoData}
            onNavigate={setActiveView}
            onOpenCsvImport={() => setCsvImportOpen(true)}
            topicAlerts={topicAlerts}
            alertsWindow={alertsWindow}
            onOpenDailyAlerts={() => setDailyAlertsOpen(true)}
          />
        )}

        {activeView === 'transactions' && (
          <TransactionsView
            today={sw.today}
            currency={sw.currency}
            transactions={sw.data.transactions}
            onQuickAdd={sw.addTransaction}
            onAddOpen={() => openAddTx()}
            onEdit={openEditTx}
            onDelete={sw.deleteTransaction}
            onOpenCsvImport={() => setCsvImportOpen(true)}
          />
        )}

        {activeView === 'subscriptions' && (
          <SubscriptionsView
            today={sw.today}
            currency={sw.currency}
            subscriptions={sw.data.subscriptions}
            monthlyBurn={sw.monthlyBurn}
            upcomingRenewals={sw.upcomingRenewals}
            onAddOpen={openAddSub}
            onEdit={openEditSub}
            onToggleStatus={sw.toggleSubscriptionStatus}
            onDelete={sw.deleteSubscription}
            onMarkRenewed={handleMarkSubRenewed}
          />
        )}

        {activeView === 'budgets' && (
          <BudgetsView
            today={sw.today}
            currency={sw.currency}
            budgets={sw.data.budgets}
            budgetHistory={sw.budgetHistory}
            goals={sw.data.goals}
            onSaveBudgets={sw.updateBudgets}
            onAddGoal={sw.addGoal}
            onUpdateGoal={sw.updateGoal}
            onContributeGoal={sw.contributeToGoal}
            onDeleteGoal={sw.deleteGoal}
          />
        )}

        {activeView === 'insights' && (
          <InsightsView
            today={sw.today}
            currency={sw.currency}
            theme={sw.theme}
            monthlySummaries={sw.monthlySummaries}
            insightLines={sw.insightLines}
          />
        )}

        {activeView === 'settings' && (
          <SettingsView
            data={sw.data}
            today={sw.today}
            currency={sw.currency}
            theme={sw.theme}
            onSetToday={sw.setToday}
            onSetCurrency={sw.setCurrency}
            onSetTheme={sw.setTheme}
            onLoadDemo={sw.loadDemoData}
            onRequestClearAll={() => setClearConfirmOpen(true)}
            onRestoreJson={sw.restoreFromJson}
          />
        )}
      </Shell>

      <TransactionModal
        open={txModalOpen}
        today={sw.today}
        currency={sw.currency}
        initial={editingTx}
        prefill={txPrefill}
        onSave={handleSaveTx}
        onClose={() => setTxModalOpen(false)}
      />

      <SubscriptionModal
        open={subModalOpen}
        today={sw.today}
        currency={sw.currency}
        initial={editingSub}
        onSave={handleSaveSub}
        onClose={() => setSubModalOpen(false)}
      />

      <CsvImportModal
        open={csvImportOpen}
        existingTransactions={sw.data.transactions}
        onImport={handleBulkCsvImport}
        onClose={() => setCsvImportOpen(false)}
      />

      <ConfirmModal
        open={clearConfirmOpen}
        title="Clear all Batterlife data?"
        description="This permanently removes all transactions, subscriptions, budgets, and savings goals stored in your browser. Your reference date, currency, and theme settings will stay intact."
        confirmLabel="Clear all data"
        destructive
        onConfirm={() => {
          sw.clearAllData();
          setClearConfirmOpen(false);
        }}
        onCancel={() => setClearConfirmOpen(false)}
      />

      <DailyAlertsModal
        open={dailyAlertsOpen}
        today={sw.today}
        alerts={topicAlerts}
        alertsWindow={alertsWindow}
        readIds={activeReadIds}
        onToggleRead={handleToggleAlertRead}
        onMarkAllRead={handleMarkAllAlertsRead}
        onNavigate={setActiveView}
        onClose={() => setDailyAlertsOpen(false)}
      />

      <Toast toast={sw.toast} onDismiss={sw.dismissToast} />
    </>
  );
}
