import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2, Check } from 'lucide-react';
import {
  CategoryBudget,
  CURRENCIES,
  CurrencyCode,
  EXPENSE_CATEGORIES,
  Transaction,
} from '../types';
import { formatCurrency, formatMonthLabel, shiftMonthKey } from '../utils/format';

interface BudgetsViewProps {
  transactions: Transaction[];
  budgets: CategoryBudget[];
  monthlyBudgetCap: number;
  selectedMonth: string;
  onChangeMonth: (monthKey: string) => void;
  currency: CurrencyCode;
  onUpdateOverallCap: (amount: number) => void;
  onUpsertCategoryBudget: (category: string, limit: number) => void;
  onDeleteCategoryBudget: (category: string) => void;
}

export function BudgetsView({
  transactions,
  budgets,
  monthlyBudgetCap,
  selectedMonth,
  onChangeMonth,
  currency,
  onUpdateOverallCap,
  onUpsertCategoryBudget,
  onDeleteCategoryBudget,
}: BudgetsViewProps) {
  const [editingOverall, setEditingOverall] = useState(false);
  const [overallDraft, setOverallDraft] = useState(String(monthlyBudgetCap));
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [categoryDraft, setCategoryDraft] = useState('');
  const [newCategory, setNewCategory] = useState<string>('');
  const [newLimit, setNewLimit] = useState('');

  const currencySymbol = CURRENCIES.find((c) => c.code === currency)?.symbol ?? '₹';

  const spendingByCategory = useMemo(() => {
    const map = new Map<string, number>();
    let total = 0;
    for (const tx of transactions) {
      if (tx.type !== 'expense' || !tx.date.startsWith(selectedMonth)) continue;
      map.set(tx.category, (map.get(tx.category) ?? 0) + tx.amount);
      total += tx.amount;
    }
    return { map, total };
  }, [transactions, selectedMonth]);

  const unbudgetedCategories = useMemo(() => {
    const used = new Set(budgets.map((b) => b.category));
    return EXPENSE_CATEGORIES.filter((c) => !used.has(c));
  }, [budgets]);

  const allocatedTotal = useMemo(
    () => budgets.reduce((sum, b) => sum + b.limit, 0),
    [budgets]
  );

  const overallPct =
    monthlyBudgetCap > 0 ? Math.round((spendingByCategory.total / monthlyBudgetCap) * 100) : 0;

  const overallRemaining = monthlyBudgetCap - spendingByCategory.total;

  const handleSaveOverall = () => {
    const val = parseFloat(overallDraft);
    if (Number.isFinite(val) && val >= 0) {
      onUpdateOverallCap(Math.round(val * 100) / 100);
    }
    setEditingOverall(false);
  };

  const handleSaveCategoryLimit = (category: string) => {
    const val = parseFloat(categoryDraft);
    if (Number.isFinite(val) && val > 0) {
      onUpsertCategoryBudget(category, Math.round(val * 100) / 100);
    }
    setEditingCategory(null);
  };

  const handleAddCategoryBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const cat = newCategory || unbudgetedCategories[0];
    const val = parseFloat(newLimit);
    if (!cat || !Number.isFinite(val) || val <= 0) return;
    onUpsertCategoryBudget(cat, Math.round(val * 100) / 100);
    setNewCategory('');
    setNewLimit('');
  };

  return (
    <div className="space-y-6">
      {/* Month selector */}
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

        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          Category caps total: {formatCurrency(allocatedTotal, currency)}
        </p>
      </div>

      {/* Overall Monthly Cap */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Overall Monthly Spending Cap
            </p>
            {editingOverall ? (
              <div className="mt-2 flex items-center gap-2">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-slate-500">
                    {currencySymbol}
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="10"
                    value={overallDraft}
                    onChange={(e) => setOverallDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveOverall();
                      if (e.key === 'Escape') setEditingOverall(false);
                    }}
                    autoFocus
                    className="w-40 pl-8 pr-3 py-1.5 font-mono text-lg font-semibold bg-slate-50 dark:bg-slate-950 border border-teal-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-700/30"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSaveOverall}
                  className="px-3 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditingOverall(false)}
                  className="px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="mt-1 flex items-baseline gap-3">
                <span className="font-mono text-3xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatCurrency(spendingByCategory.total, currency)}
                </span>
                <span className="text-sm text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  of {formatCurrency(monthlyBudgetCap, currency)}
                </span>
              </div>
            )}
          </div>

          {!editingOverall && (
            <button
              type="button"
              onClick={() => {
                setOverallDraft(String(monthlyBudgetCap));
                setEditingOverall(true);
              }}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Edit monthly cap
            </button>
          )}
        </div>

        <div className="mt-5 h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              overallPct > 100
                ? 'bg-rose-600'
                : overallPct >= 80
                ? 'bg-amber-500'
                : 'bg-teal-700 dark:bg-teal-500'
            }`}
            style={{ width: `${Math.min(100, Math.max(0, overallPct))}%` }}
          />
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
          <span
            className={
              overallPct > 100
                ? 'font-medium text-rose-700 dark:text-rose-400'
                : overallPct >= 80
                ? 'font-medium text-amber-700 dark:text-amber-400'
                : 'font-medium text-emerald-700 dark:text-emerald-400'
            }
          >
            {overallPct > 100
              ? `Over limit by ${formatCurrency(Math.abs(overallRemaining), currency)}`
              : overallPct >= 80
              ? `Near limit · ${formatCurrency(overallRemaining, currency)} remaining`
              : `On track · ${formatCurrency(overallRemaining, currency)} remaining`}
          </span>
          <span className="font-mono text-slate-500 dark:text-slate-400">
            {overallPct}% of cap used
          </span>
        </div>
      </div>

      {/* Category Budgets List */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Category Budgets
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Click any limit amount to update it inline.
            </p>
          </div>
        </div>

        {budgets.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No category budgets set yet. Add one below to track specific spending areas.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {budgets.map((b) => {
              const spent = spendingByCategory.map.get(b.category) ?? 0;
              const pct = b.limit > 0 ? Math.round((spent / b.limit) * 100) : 0;
              const diff = b.limit - spent;
              const statusText =
                pct > 100
                  ? `Over by ${formatCurrency(Math.abs(diff), currency)}`
                  : pct >= 80
                  ? `Near limit · ${formatCurrency(diff, currency)} left`
                  : `On track · ${formatCurrency(diff, currency)} left`;

              const isEditing = editingCategory === b.category;

              return (
                <div key={b.category} className="px-6 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {b.category}
                      </span>
                      <span
                        className={`ml-2.5 text-xs ${
                          pct > 100
                            ? 'text-rose-700 dark:text-rose-400 font-medium'
                            : pct >= 80
                            ? 'text-amber-700 dark:text-amber-400 font-medium'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {statusText}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      {isEditing ? (
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs text-slate-500">
                            {currencySymbol}
                          </span>
                          <input
                            type="number"
                            min="1"
                            step="5"
                            value={categoryDraft}
                            onChange={(e) => setCategoryDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveCategoryLimit(b.category);
                              if (e.key === 'Escape') setEditingCategory(null);
                            }}
                            autoFocus
                            className="w-24 px-2 py-1 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-teal-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveCategoryLimit(b.category)}
                            className="p-1 text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/50 rounded-md"
                            aria-label="Save limit"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCategory(b.category);
                            setCategoryDraft(String(b.limit));
                          }}
                          className="font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-400 transition-colors"
                          title="Click to edit limit"
                        >
                          <strong className="text-slate-900 dark:text-slate-100">
                            {formatCurrency(spent, currency)}
                          </strong>{' '}
                          / {formatCurrency(b.limit, currency)} ({pct}%)
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onDeleteCategoryBudget(b.category)}
                        className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        aria-label={`Remove ${b.category} budget`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-2.5 h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        pct > 100
                          ? 'bg-rose-600'
                          : pct >= 80
                          ? 'bg-amber-500'
                          : 'bg-teal-700 dark:bg-teal-500'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Add Category Budget Form */}
        {unbudgetedCategories.length > 0 && (
          <form
            onSubmit={handleAddCategoryBudget}
            className="px-6 py-4 bg-slate-50/70 dark:bg-slate-950/40 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-3"
          >
            <select
              value={newCategory || unbudgetedCategories[0]}
              onChange={(e) => setNewCategory(e.target.value)}
              aria-label="Category to budget"
              className="px-3 py-2 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-700/30"
            >
              {unbudgetedCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-500">
                {currencySymbol}
              </span>
              <input
                type="number"
                min="1"
                step="5"
                placeholder="Monthly limit"
                value={newLimit}
                onChange={(e) => setNewLimit(e.target.value)}
                className="w-36 pl-7 pr-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700/30"
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add budget cap</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
