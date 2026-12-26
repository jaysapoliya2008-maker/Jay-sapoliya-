import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  Info,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AppView } from '../types/finance';
import { MonthLast5Window, TopicAlert, TopicAlertSeverity } from '../lib/topicAlerts';
import { formatShortDate } from '../lib/dates';

interface DailyAlertsModalProps {
  open: boolean;
  today: string;
  alerts: TopicAlert[];
  alertsWindow: MonthLast5Window;
  readIds: number[];
  onToggleRead: (topicNumber: number) => void;
  onMarkAllRead: () => void;
  onNavigate: (view: AppView) => void;
  onClose: () => void;
}

function severityStyles(severity: TopicAlertSeverity) {
  switch (severity) {
    case 'urgent':
      return {
        text: 'text-red-700 dark:text-red-400',
        bg: 'bg-red-50/80 dark:bg-red-950/30 border-red-200/80 dark:border-red-900/60',
        Icon: AlertTriangle,
      };
    case 'warning':
      return {
        text: 'text-amber-800 dark:text-amber-300',
        bg: 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-200/80 dark:border-amber-900/60',
        Icon: AlertTriangle,
      };
    case 'reminder':
      return {
        text: 'text-sky-800 dark:text-sky-300',
        bg: 'bg-sky-50/80 dark:bg-sky-950/30 border-sky-200/80 dark:border-sky-900/60',
        Icon: Info,
      };
    default:
      return {
        text: 'text-emerald-800 dark:text-emerald-300',
        bg: 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200/70 dark:border-emerald-900/50',
        Icon: ShieldCheck,
      };
  }
}

export function DailyAlertsModal({
  open,
  today,
  alerts,
  alertsWindow,
  readIds,
  onToggleRead,
  onMarkAllRead,
  onNavigate,
  onClose,
}: DailyAlertsModalProps) {
  if (!open) return null;

  const unreadCount = alerts.filter((a) => !readIds.includes(a.topicNumber)).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 sm:p-4 backdrop-blur-xs animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-alerts-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-[#141C27] shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 sm:px-6 pt-3 sm:pt-4 pb-4 border-b border-slate-200/75 dark:border-slate-800 bg-[#2E223A] text-white">
          <div className="w-10 h-1.5 bg-white/30 rounded-full mx-auto mb-3 sm:hidden" />
          <div className="flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E8A2E8]">
              <Bell className="h-3.5 w-3.5" />
              <span>Last 5 Days Alerts</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{formatShortDate(today)}</span>
            </div>
            <h2
              id="daily-alerts-title"
              className="mt-1 text-lg sm:text-xl font-bold tracking-tight text-white"
            >
              {alertsWindow.isActive
                ? `All 8 Alerts (${alertsWindow.windowLabel})`
                : 'No Alerts Until Last 5 Days'}
            </h2>
            <p className="mt-0.5 text-xs text-purple-100/80">
              {alertsWindow.isActive
                ? `Shown daily during the last 5 days of the month. ${unreadCount} unread today.`
                : `Active window this month: ${alertsWindow.windowLabel} (starts in ${alertsWindow.daysUntilStart} day${alertsWindow.daysUntilStart === 1 ? '' : 's'}).`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-full text-purple-100 hover:bg-white/15 cursor-pointer shrink-0 active:scale-95 transition-all"
            aria-label="Close daily alerts"
          >
            <X className="h-4 w-4" />
          </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-3">
          {!alertsWindow.isActive ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/60 p-6 text-center space-y-3">
              <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#B84CB8] to-[#8C308C] text-white ring-2 ring-white shadow-sm">
                <Bell className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Alerts start on {formatShortDate(alertsWindow.startDate)}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                Batterlife only sends daily alerts during the last 5 days of each month ({alertsWindow.windowLabel}). Change today&apos;s date in Settings to preview them early.
              </p>
              <button
                type="button"
                onClick={() => {
                  onNavigate('settings');
                  onClose();
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full bg-[#2E223A] hover:bg-[#3E2E4E] px-5 text-xs font-semibold text-white cursor-pointer transition-colors"
              >
                Open Settings
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : alerts.map((alert) => {
            const meta = severityStyles(alert.severity);
            const Icon = meta.Icon;
            const isRead = readIds.includes(alert.topicNumber);

            return (
              <div
                key={alert.topicNumber}
                className={`rounded-2xl border p-4 transition-opacity ${meta.bg} ${
                  isRead ? 'opacity-65' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#B84CB8] to-[#8C308C] text-white font-display text-sm font-bold tabular-nums ring-2 ring-white shadow-sm mt-0.5">
                      {alert.topicNumber}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {alert.topicTitle}
                        </span>
                        <span className={`inline-flex items-center gap-1 text-xs font-semibold ${meta.text}`}>
                          <Icon className="h-3.5 w-3.5" />
                          {alert.severityLabel}
                        </span>
                      </div>
                      <p className="mt-1 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                        {alert.message}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                        <span className="font-mono tabular-nums">{alert.startedLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>Shown {alert.cadence.toLowerCase()}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-black/5 dark:border-white/10 flex items-center justify-between gap-2 pl-8">
                  <button
                    type="button"
                    onClick={() => onToggleRead(alert.topicNumber)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:underline cursor-pointer"
                  >
                    <CheckCircle2 className={`h-3.5 w-3.5 ${isRead ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`} />
                    {isRead ? 'Reviewed today' : 'Mark reviewed'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onNavigate(alert.targetView);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] dark:text-teal-300 hover:underline cursor-pointer"
                  >
                    {alert.actionLabel}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/80 dark:bg-slate-900/50">
          {alertsWindow.isActive ? (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="min-h-[40px] text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Mark all reviewed
            </button>
          ) : (
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              Next window: {alertsWindow.windowLabel}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-full bg-[#2E223A] hover:bg-[#3E2E4E] px-6 text-xs font-semibold text-white shadow-xs active:scale-[0.97] transition-all cursor-pointer"
          >
            {alertsWindow.isActive ? 'Done for today' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
