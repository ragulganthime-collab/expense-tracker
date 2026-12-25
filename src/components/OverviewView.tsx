import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { ChevronLeft, ChevronRight, ArrowRight, Pencil, Trash2 } from 'lucide-react';
import {
  CATEGORY_COLORS,
  CurrencyCode,
  ThemeMode,
  Transaction,
} from '../types';
import {
  formatCurrency,
  formatMonthLabel,
  formatShortDate,
  getDaysInMonth,
  shiftMonthKey,
} from '../utils/format';

type ChartMode = 'cumulative' | 'daily' | 'cashflow';

interface OverviewViewProps {
  transactions: Transaction[];
  selectedMonth: string;
  onChangeMonth: (monthKey: string) => void;
  monthlyBudgetCap: number;
  currency: CurrencyCode;
  theme: ThemeMode;
  onAddTransaction: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (tx: Transaction) => void;
  onJumpToCategory: (category: string) => void;
  onViewAllTransactions: () => void;
  onLoadSampleData: () => void;
}

export function OverviewView({
  transactions,
  selectedMonth,
  onChangeMonth,
  monthlyBudgetCap,
  currency,
  theme,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
  onJumpToCategory,
  onViewAllTransactions,
  onLoadSampleData,
}: OverviewViewProps) {
  const [chartMode, setChartMode] = useState<ChartMode>('cumulative');

  const prevMonth = useMemo(() => shiftMonthKey(selectedMonth, -1), [selectedMonth]);

  const monthTransactions = useMemo(
    () =>
      transactions
        .filter((tx) => tx.date.startsWith(selectedMonth))
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [transactions, selectedMonth]
  );

  const prevMonthTransactions = useMemo(
    () => transactions.filter((tx) => tx.date.startsWith(prevMonth)),
    [transactions, prevMonth]
  );

  const stats = useMemo(() => {
    const spent = monthTransactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
    const income = monthTransactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    const prevSpent = prevMonthTransactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
    const prevIncome = prevMonthTransactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const net = income - spent;
    const prevNet = prevIncome - prevSpent;
    const budgetRemaining = monthlyBudgetCap - spent;
    const budgetPct = monthlyBudgetCap > 0 ? Math.round((spent / monthlyBudgetCap) * 100) : 0;

    const spentDeltaPct =
      prevSpent > 0 ? Math.round(((spent - prevSpent) / prevSpent) * 1000) / 10 : null;
    const incomeDeltaPct =
      prevIncome > 0 ? Math.round(((income - prevIncome) / prevIncome) * 1000) / 10 : null;

    return {
      spent,
      income,
      net,
      prevSpent,
      prevNet,
      budgetRemaining,
      budgetPct,
      spentDeltaPct,
      incomeDeltaPct,
      savingsRate: income > 0 ? Math.round((net / income) * 100) : null,
    };
  }, [monthTransactions, prevMonthTransactions, monthlyBudgetCap]);

  const dailySeries = useMemo(() => {
    const days = getDaysInMonth(selectedMonth);
    const dailyTotals = new Map<number, number>();
    for (const tx of monthTransactions) {
      if (tx.type !== 'expense') continue;
      const day = parseInt(tx.date.slice(8, 10), 10);
      dailyTotals.set(day, (dailyTotals.get(day) ?? 0) + tx.amount);
    }

    let running = 0;
    const points: { day: string; daily: number; cumulative: number }[] = [];
    for (let d = 1; d <= days; d++) {
      const val = Math.round((dailyTotals.get(d) ?? 0) * 100) / 100;
      running = Math.round((running + val) * 100) / 100;
      points.push({
        day: String(d),
        daily: val,
        cumulative: running,
      });
    }
    return points;
  }, [monthTransactions, selectedMonth]);

  const cashflowSeries = useMemo(() => {
    const months: string[] = [];
    for (let i = 5; i >= 0; i--) {
      months.push(shiftMonthKey(selectedMonth, -i));
    }
    return months.map((mk) => {
      const slice = transactions.filter((t) => t.date.startsWith(mk));
      const inc = slice
        .filter((t) => t.type === 'income')
        .reduce((s, t) => s + t.amount, 0);
      const exp = slice
        .filter((t) => t.type === 'expense')
        .reduce((s, t) => s + t.amount, 0);
      return {
        label: formatMonthLabel(mk, true).split(' ')[0],
        fullLabel: formatMonthLabel(mk),
        income: Math.round(inc * 100) / 100,
        expenses: Math.round(exp * 100) / 100,
      };
    });
  }, [transactions, selectedMonth]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of monthTransactions) {
      if (tx.type !== 'expense') continue;
      map.set(tx.category, (map.get(tx.category) ?? 0) + tx.amount);
    }
    const entries = Array.from(map.entries())
      .map(([category, total]) => ({
        category,
        total,
        share: stats.spent > 0 ? Math.round((total / stats.spent) * 100) : 0,
        color: CATEGORY_COLORS[category] ?? '#64748b',
      }))
      .sort((a, b) => b.total - a.total);
    return entries.slice(0, 6);
  }, [monthTransactions, stats.spent]);

  const recentTransactions = monthTransactions.slice(0, 6);

  const gridStroke = theme === 'dark' ? '#1e293b' : '#e2e8f0';
  const axisColor = theme === 'dark' ? '#94a3b8' : '#64748b';
  const tooltipBg = theme === 'dark' ? '#0f172a' : '#ffffff';
  const tooltipBorder = theme === 'dark' ? '#334155' : '#e2e8f0';

  const prevMonthShort = formatMonthLabel(prevMonth, true).split(' ')[0];

  const isGlobalEmpty = transactions.length === 0;

  return (
    <div className="space-y-6">
      {/* Month selector bar */}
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
          {monthTransactions.length}{' '}
          {monthTransactions.length === 1 ? 'transaction' : 'transactions'} recorded in{' '}
          {formatMonthLabel(selectedMonth, true)}
        </p>
      </div>

      {/* KPI Strip — 4 columns */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Spent
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
            {formatCurrency(stats.spent, currency)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {stats.spentDeltaPct !== null ? (
              <>
                <span
                  className={
                    stats.spentDeltaPct > 0
                      ? 'text-rose-700 dark:text-rose-400 font-medium'
                      : 'text-emerald-700 dark:text-emerald-400 font-medium'
                  }
                >
                  {stats.spentDeltaPct > 0 ? `+${stats.spentDeltaPct}%` : `${stats.spentDeltaPct}%`}
                </span>{' '}
                vs {prevMonthShort}
              </>
            ) : (
              `No spend logged in ${prevMonthShort}`
            )}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Income
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
            {formatCurrency(stats.income, currency)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {stats.incomeDeltaPct !== null ? (
              <>
                <span
                  className={
                    stats.incomeDeltaPct >= 0
                      ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                      : 'text-rose-700 dark:text-rose-400 font-medium'
                  }
                >
                  {stats.incomeDeltaPct > 0
                    ? `+${stats.incomeDeltaPct}%`
                    : `${stats.incomeDeltaPct}%`}
                </span>{' '}
                vs {prevMonthShort}
              </>
            ) : (
              `No income logged in ${prevMonthShort}`
            )}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Net Cash Flow
          </p>
          <p
            className={`mt-2 font-mono text-2xl font-semibold tracking-tight tabular-nums ${
              stats.net > 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : stats.net < 0
                ? 'text-rose-700 dark:text-rose-400'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {formatCurrency(stats.net, currency, { signed: stats.net !== 0 })}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {stats.savingsRate !== null
              ? `${stats.savingsRate}% savings rate`
              : 'Add income to see savings rate'}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Monthly Budget
            </p>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {stats.budgetPct}% used
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
            {stats.budgetRemaining >= 0
              ? formatCurrency(stats.budgetRemaining, currency)
              : formatCurrency(Math.abs(stats.budgetRemaining), currency)}
          </p>
          <div className="mt-2 h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                stats.budgetPct > 100
                  ? 'bg-rose-600'
                  : stats.budgetPct >= 80
                  ? 'bg-amber-500'
                  : 'bg-teal-700 dark:bg-teal-500'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, stats.budgetPct))}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {stats.budgetRemaining >= 0
              ? `Remaining of ${formatCurrency(monthlyBudgetCap, currency)}`
              : `Over limit of ${formatCurrency(monthlyBudgetCap, currency)}`}
          </p>
        </div>
      </div>

      {/* Empty state if brand new / cleared */}
      {isGlobalEmpty ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-6 py-14 text-center">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Start tracking your spending
          </h3>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Log your first expense or income to unlock spending charts, category
            breakdowns, and budget tracking. Everything stays privately in your browser.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onAddTransaction}
              className="px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg transition-colors whitespace-nowrap"
            >
              Add first transaction
            </button>
            <button
              type="button"
              onClick={onLoadSampleData}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
            >
              Load sample data
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Chart + Category Breakdown */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-stretch">
            <div className="xl:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {chartMode === 'cumulative'
                      ? 'Cumulative Spending'
                      : chartMode === 'daily'
                      ? 'Daily Expenses'
                      : 'Six-Month Cash Flow'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {chartMode === 'cumulative'
                      ? `Month-to-date pace against your ${formatCurrency(monthlyBudgetCap, currency)} cap`
                      : chartMode === 'daily'
                      ? `Total spent each day in ${formatMonthLabel(selectedMonth)}`
                      : 'Income compared against expenses across the last six months'}
                  </p>
                </div>

                <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  {(
                    [
                      ['cumulative', 'Cumulative'],
                      ['daily', 'Daily'],
                      ['cashflow', '6 Months'],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setChartMode(mode)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        chartMode === mode
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {chartMode === 'cumulative' ? (
                    <AreaChart
                      data={dailySeries}
                      margin={{ top: 10, right: 8, left: 0, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="spendAreaGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0f766e" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#0f766e" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                      <XAxis
                        dataKey="day"
                        tick={{ fontSize: 11, fill: axisColor }}
                        tickLine={false}
                        axisLine={{ stroke: gridStroke }}
                        interval={4}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: axisColor }}
                        tickLine={false}
                        axisLine={false}
                        width={56}
                        tickFormatter={(val: number) =>
                          formatCurrency(val, currency, { compact: true })
                        }
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: tooltipBg,
                          borderColor: tooltipBorder,
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                        labelFormatter={(label) => `Day ${label}`}
                        formatter={(value: unknown) => [
                          formatCurrency(Number(value), currency),
                          'Cumulative spend',
                        ]}
                      />
                      {monthlyBudgetCap > 0 && (
                        <ReferenceLine
                          y={monthlyBudgetCap}
                          stroke="#d97706"
                          strokeDasharray="4 4"
                          label={{
                            value: 'Budget',
                            position: 'insideTopRight',
                            fill: '#b45309',
                            fontSize: 11,
                          }}
                        />
                      )}
                      <Area
                        type="monotone"
                        dataKey="cumulative"
                        stroke="#0f766e"
                        strokeWidth={2}
                        fill="url(#spendAreaGrad)"
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  ) : chartMode === 'daily' ? (
                    <BarChart
                      data={dailySeries}
                      margin={{ top: 10, right: 8, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                      <XAxis
                        dataKey="day"
                        tick={{ fontSize: 11, fill: axisColor }}
                        tickLine={false}
                        axisLine={{ stroke: gridStroke }}
                        interval={2}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: axisColor }}
                        tickLine={false}
                        axisLine={false}
                        width={56}
                        tickFormatter={(val: number) =>
                          formatCurrency(val, currency, { compact: true })
                        }
                      />
                      <Tooltip
                        cursor={{ fill: theme === 'dark' ? '#1e293b' : '#f1f5f9' }}
                        contentStyle={{
                          backgroundColor: tooltipBg,
                          borderColor: tooltipBorder,
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                        labelFormatter={(label) => `Day ${label}`}
                        formatter={(value: unknown) => [
                          formatCurrency(Number(value), currency),
                          'Spent',
                        ]}
                      />
                      <Bar
                        dataKey="daily"
                        fill="#0f766e"
                        radius={[4, 4, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  ) : (
                    <BarChart
                      data={cashflowSeries}
                      margin={{ top: 10, right: 8, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: axisColor }}
                        tickLine={false}
                        axisLine={{ stroke: gridStroke }}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: axisColor }}
                        tickLine={false}
                        axisLine={false}
                        width={56}
                        tickFormatter={(val: number) =>
                          formatCurrency(val, currency, { compact: true })
                        }
                      />
                      <Tooltip
                        cursor={{ fill: theme === 'dark' ? '#1e293b' : '#f1f5f9' }}
                        contentStyle={{
                          backgroundColor: tooltipBg,
                          borderColor: tooltipBorder,
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                        labelFormatter={(_, payload) =>
                          payload?.[0]?.payload?.fullLabel ?? ''
                        }
                        formatter={(value: unknown, name: unknown) => [
                          formatCurrency(Number(value), currency),
                          name === 'income' ? 'Income' : 'Expenses',
                        ]}
                      />
                      <Bar
                        dataKey="income"
                        fill="#0f766e"
                        radius={[4, 4, 0, 0]}
                        isAnimationActive={false}
                      />
                      <Bar
                        dataKey="expenses"
                        fill="#64748b"
                        radius={[4, 4, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>

            {/* Category breakdown */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-5">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Spending by Category
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Top {categoryBreakdown.length || 0}
                </span>
              </div>

              {categoryBreakdown.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    No expenses logged in {formatMonthLabel(selectedMonth, true)}.
                  </p>
                </div>
              ) : (
                <div className="space-y-4 flex-1">
                  {categoryBreakdown.map((item) => (
                    <button
                      key={item.category}
                      type="button"
                      onClick={() => onJumpToCategory(item.category)}
                      className="w-full text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/40 rounded-md"
                    >
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="font-medium text-slate-800 dark:text-slate-200 group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors truncate">
                          {item.category}
                        </span>
                        <span className="font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300 shrink-0">
                          {formatCurrency(item.total, currency)}{' '}
                          <span className="text-slate-400 dark:text-slate-500">
                            · {item.share}%
                          </span>
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.max(3, item.share)}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent Transactions */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Recent Activity
              </h2>
              <button
                type="button"
                onClick={onViewAllTransactions}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap"
              >
                <span>View all transactions</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {recentTransactions.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No transactions recorded for {formatMonthLabel(selectedMonth)}.
                </p>
                <button
                  type="button"
                  onClick={onAddTransaction}
                  className="mt-3 text-sm font-medium text-teal-700 dark:text-teal-400 hover:underline"
                >
                  Add a transaction for this month
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                      <th className="py-3 pl-5 pr-3">Description</th>
                      <th className="py-3 px-3 hidden sm:table-cell">Category</th>
                      <th className="py-3 px-3 hidden md:table-cell">Date</th>
                      <th className="py-3 px-3 text-right">Amount</th>
                      <th className="py-3 pl-3 pr-5 text-right w-20">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {recentTransactions.map((tx) => (
                      <tr
                        key={tx.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 pl-5 pr-3">
                          <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                            {tx.description}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 sm:hidden">
                            {tx.category} · {formatShortDate(tx.date)}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-400 hidden sm:table-cell">
                          {tx.category}
                          <span className="text-slate-300 dark:text-slate-600 mx-1.5">·</span>
                          {tx.paymentMethod}
                        </td>
                        <td className="py-3 px-3 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 hidden md:table-cell whitespace-nowrap">
                          {formatShortDate(tx.date)}
                        </td>
                        <td
                          className={`py-3 px-3 text-right font-mono text-sm font-medium tabular-nums whitespace-nowrap ${
                            tx.type === 'income'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : '−'}
                          {formatCurrency(tx.amount, currency)}
                        </td>
                        <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditTransaction(tx)}
                              className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                              aria-label={`Edit ${tx.description}`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteTransaction(tx)}
                              className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                              aria-label={`Delete ${tx.description}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
