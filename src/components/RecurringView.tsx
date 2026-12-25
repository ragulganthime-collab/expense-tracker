import React, { useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { CurrencyCode, RecurringItem, Transaction } from '../types';
import {
  formatCurrency,
  formatMonthLabel,
  formatOrdinal,
  getCurrentMonthKey,
  shiftMonthKey,
} from '../utils/format';

interface RecurringViewProps {
  recurring: RecurringItem[];
  transactions: Transaction[];
  selectedMonth: string;
  onChangeMonth: (monthKey: string) => void;
  currency: CurrencyCode;
  onAddTemplate: () => void;
  onEditTemplate: (item: RecurringItem) => void;
  onDeleteTemplate: (item: RecurringItem) => void;
  onLogTemplate: (item: RecurringItem) => void;
}

export function RecurringView({
  recurring,
  transactions,
  selectedMonth,
  onChangeMonth,
  currency,
  onAddTemplate,
  onEditTemplate,
  onDeleteTemplate,
  onLogTemplate,
}: RecurringViewProps) {
  const currentMonthKey = getCurrentMonthKey();
  const todayDay = new Date().getDate();

  const loggedIds = useMemo(() => {
    const set = new Set<string>();
    for (const tx of transactions) {
      if (tx.date.startsWith(selectedMonth) && tx.recurringId) {
        set.add(tx.recurringId);
      }
    }
    return set;
  }, [transactions, selectedMonth]);

  const sorted = useMemo(
    () =>
      [...recurring].sort((a, b) => {
        if (a.type !== b.type) return a.type === 'expense' ? -1 : 1;
        return a.dueDay - b.dueDay;
      }),
    [recurring]
  );

  const summary = useMemo(() => {
    let monthlyBills = 0;
    let monthlyIncome = 0;
    for (const item of recurring) {
      if (item.type === 'expense') monthlyBills += item.amount;
      else monthlyIncome += item.amount;
    }
    return { monthlyBills, monthlyIncome };
  }, [recurring]);

  const getStatusLabel = (item: RecurringItem, isLogged: boolean) => {
    if (isLogged) return { text: `Logged in ${formatMonthLabel(selectedMonth, true)}`, tone: 'logged' as const };
    if (selectedMonth < currentMonthKey) return { text: `Unlogged · Due ${formatOrdinal(item.dueDay)}`, tone: 'overdue' as const };
    if (selectedMonth === currentMonthKey && item.dueDay < todayDay) {
      return { text: `Due ${formatOrdinal(item.dueDay)} · Unlogged`, tone: 'overdue' as const };
    }
    return { text: `Due on the ${formatOrdinal(item.dueDay)}`, tone: 'upcoming' as const };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-1">
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonthKey(selectedMonth, -1))}
            className="p-1.5 rounded-md text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-3 text-sm font-medium text-slate-900 dark:text-slate-100 min-w-[140px] text-center whitespace-nowrap">
            {formatMonthLabel(selectedMonth)}
          </span>
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonthKey(selectedMonth, 1))}
            className="p-1.5 rounded-md text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onAddTemplate}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New recurring item</span>
        </button>
      </div>

      {/* Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Fixed Monthly Bills
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {formatCurrency(summary.monthlyBills, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {recurring.filter((r) => r.type === 'expense').length} recurring expense templates
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Expected Recurring Income
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
            +{formatCurrency(summary.monthlyIncome, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {recurring.filter((r) => r.type === 'income').length} recurring income templates
          </p>
        </div>
      </div>

      {/* List */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Monthly Schedule
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Log any recurring bill or paycheck directly into {formatMonthLabel(selectedMonth)} with one click.
          </p>
        </div>

        {sorted.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No recurring templates yet. Add rent, subscriptions, or your salary to log them faster every month.
            </p>
            <button
              type="button"
              onClick={onAddTemplate}
              className="mt-4 px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
            >
              Add recurring item
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {sorted.map((item) => {
              const isLogged = loggedIds.has(item.id);
              const status = getStatusLabel(item, isLogged);
              return (
                <div
                  key={item.id}
                  className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {item.name}
                      </span>
                      <span className="text-xs text-slate-400 dark:text-slate-500">·</span>
                      <span className="text-xs text-slate-600 dark:text-slate-400">
                        {item.category}
                      </span>
                      <span className="text-xs text-slate-400 dark:text-slate-500">·</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {item.paymentMethod}
                      </span>
                    </div>
                    <p
                      className={`mt-1 text-xs ${
                        status.tone === 'logged'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : status.tone === 'overdue'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {status.text}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <span
                      className={`font-mono text-sm font-semibold tabular-nums whitespace-nowrap ${
                        item.type === 'income'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {item.type === 'income' ? '+' : '−'}
                      {formatCurrency(item.amount, currency)}
                    </span>

                    {isLogged ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 min-w-[76px] justify-end">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Logged</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onLogTemplate(item)}
                        className="px-3 py-1.5 text-xs font-medium text-teal-800 dark:text-teal-200 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 rounded-lg transition-colors whitespace-nowrap"
                      >
                        Log now
                      </button>
                    )}

                    <div className="inline-flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => onEditTemplate(item)}
                        className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        aria-label={`Edit ${item.name}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTemplate(item)}
                        className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        aria-label={`Delete ${item.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
