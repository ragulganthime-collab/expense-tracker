import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Sun, Moon } from 'lucide-react';
import {
  AppPreferences,
  BackupPayload,
  CategoryBudget,
  CURRENCIES,
  CurrencyCode,
  RecurringItem,
  Transaction,
  ViewId,
} from './types';
import {
  createSampleData,
  DEFAULT_PREFERENCES,
  loadFromStorage,
  saveToStorage,
  STORAGE_KEYS,
} from './storage';
import {
  downloadFile,
  generateId,
  getCurrentMonthKey,
  getDaysInMonth,
  getTodayISO,
} from './utils/format';
import { Sidebar } from './components/Sidebar';
import { OverviewView } from './components/OverviewView';
import { TransactionsView } from './components/TransactionsView';
import { BudgetsView } from './components/BudgetsView';
import { RecurringView } from './components/RecurringView';
import { TransactionModal } from './components/TransactionModal';
import { RecurringModal } from './components/RecurringModal';
import { ConfirmModal } from './components/ConfirmModal';

const VIEW_TITLES: Record<ViewId, { title: string; subtitle: string }> = {
  overview: {
    title: 'Overview',
    subtitle: 'Track monthly spending, income, and budget progress.',
  },
  transactions: {
    title: 'Transactions',
    subtitle: 'Search, filter, edit, and back up your complete ledger.',
  },
  budgets: {
    title: 'Budgets',
    subtitle: 'Set overall and per-category monthly spending limits.',
  },
  recurring: {
    title: 'Recurring',
    subtitle: 'Manage fixed monthly bills and expected income templates.',
  },
};

function getInitialState(): {
  prefs: AppPreferences;
  transactions: Transaction[];
  budgets: CategoryBudget[];
  recurring: RecurringItem[];
} {
  const prefs = loadFromStorage<AppPreferences>(STORAGE_KEYS.prefs, DEFAULT_PREFERENCES);
  const hasStoredTx = localStorage.getItem(STORAGE_KEYS.transactions) !== null;
  const migratedKey = 'clearledger_inr_default_v1';
  const alreadyMigrated = localStorage.getItem(migratedKey) === '1';

  if (!hasStoredTx && !prefs.sampleDismissed) {
    localStorage.setItem(migratedKey, '1');
    const sample = createSampleData();
    return {
      prefs: { ...prefs, currency: 'INR', monthlyBudgetCap: 45000 },
      transactions: sample.transactions,
      budgets: sample.budgets,
      recurring: sample.recurring,
    };
  }

  const storedTx = loadFromStorage<Transaction[]>(STORAGE_KEYS.transactions, []);
  const storedBudgets = loadFromStorage<CategoryBudget[]>(STORAGE_KEYS.budgets, []);
  const storedRecurring = loadFromStorage<RecurringItem[]>(STORAGE_KEYS.recurring, []);

  if (!alreadyMigrated) {
    localStorage.setItem(migratedKey, '1');
    const isOnlySampleData =
      storedTx.length > 0 && storedTx.every((t) => t.id.startsWith('tx-'));
    if (isOnlySampleData) {
      const sample = createSampleData();
      return {
        prefs: { ...prefs, currency: 'INR', monthlyBudgetCap: 45000 },
        transactions: sample.transactions,
        budgets: sample.budgets,
        recurring: sample.recurring,
      };
    }
    return {
      prefs: { ...prefs, currency: 'INR' },
      transactions: storedTx,
      budgets: storedBudgets,
      recurring: storedRecurring,
    };
  }

  return {
    prefs,
    transactions: storedTx,
    budgets: storedBudgets,
    recurring: storedRecurring,
  };
}

export default function App() {
  const [initial] = useState(getInitialState);
  const [activeView, setActiveView] = useState<ViewId>('overview');
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonthKey);
  const [transactions, setTransactions] = useState<Transaction[]>(initial.transactions);
  const [budgets, setBudgets] = useState<CategoryBudget[]>(initial.budgets);
  const [recurring, setRecurring] = useState<RecurringItem[]>(initial.recurring);
  const [preferences, setPreferences] = useState<AppPreferences>(initial.prefs);

  // Navigation cross-link filter
  const [pendingCategoryFilter, setPendingCategoryFilter] = useState('');

  // Modal states
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [recModalOpen, setRecModalOpen] = useState(false);
  const [editingRec, setEditingRec] = useState<RecurringItem | null>(null);

  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    destructive: boolean;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    confirmLabel: 'Confirm',
    destructive: false,
    onConfirm: () => {},
  });

  // Subtle toast notification
  const [toast, setToast] = useState<{ message: string; tone: 'default' | 'error' } | null>(null);

  const showToast = useCallback((message: string, tone: 'default' | 'error' = 'default') => {
    setToast({ message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Persist changes to localStorage
  useEffect(() => {
    saveToStorage(STORAGE_KEYS.transactions, transactions);
  }, [transactions]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.budgets, budgets);
  }, [budgets]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.recurring, recurring);
  }, [recurring]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.prefs, preferences);
  }, [preferences]);

  // Sync Tailwind dark class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', preferences.theme === 'dark');
  }, [preferences.theme]);

  // Handlers
  const openAddTransaction = () => {
    setEditingTx(null);
    setTxModalOpen(true);
  };

  const openEditTransaction = (tx: Transaction) => {
    setEditingTx(tx);
    setTxModalOpen(true);
  };

  const handleSaveTransaction = (
    payload: Omit<Transaction, 'id' | 'createdAt'>,
    options?: { id?: string; alsoSaveRecurring?: boolean }
  ) => {
    if (options?.id) {
      setTransactions((prev) =>
        prev.map((tx) => (tx.id === options.id ? { ...tx, ...payload } : tx))
      );
      showToast('Transaction updated.');
      return;
    }

    let linkedRecurringId: string | undefined = payload.recurringId;
    if (options?.alsoSaveRecurring) {
      const recId = generateId();
      linkedRecurringId = recId;
      const dueDay = Math.min(31, Math.max(1, parseInt(payload.date.slice(8, 10), 10) || 1));
      const newRec: RecurringItem = {
        id: recId,
        name: payload.description,
        type: payload.type,
        amount: payload.amount,
        category: payload.category,
        dueDay,
        paymentMethod: payload.paymentMethod,
        note: payload.note,
      };
      setRecurring((prev) => [...prev, newRec]);
    }

    const newTx: Transaction = {
      ...payload,
      id: generateId(),
      recurringId: linkedRecurringId,
      createdAt: new Date().toISOString(),
    };
    setTransactions((prev) => [newTx, ...prev]);
    setSelectedMonth(payload.date.slice(0, 7));
    showToast(
      options?.alsoSaveRecurring
        ? 'Transaction and recurring template saved.'
        : 'Transaction added.'
    );
  };

  const handleDuplicateTransaction = (tx: Transaction) => {
    const today = getTodayISO();
    const copy: Transaction = {
      id: generateId(),
      type: tx.type,
      amount: tx.amount,
      description: tx.description,
      category: tx.category,
      date: today,
      paymentMethod: tx.paymentMethod,
      note: tx.note,
      createdAt: new Date().toISOString(),
    };
    setTransactions((prev) => [copy, ...prev]);
    showToast(`Duplicated "${tx.description}" to today.`);
  };

  const requestDeleteTransaction = (tx: Transaction) => {
    setConfirmState({
      isOpen: true,
      title: 'Delete transaction?',
      message: `Remove "${tx.description}" from your ledger? This cannot be undone unless you have a backup.`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: () => {
        setTransactions((prev) => prev.filter((item) => item.id !== tx.id));
        showToast('Transaction deleted.');
      },
    });
  };

  const handleUpdateOverallCap = (amount: number) => {
    setPreferences((prev) => ({ ...prev, monthlyBudgetCap: amount }));
    showToast('Monthly budget cap updated.');
  };

  const handleUpsertCategoryBudget = (category: string, limit: number) => {
    setBudgets((prev) => {
      const exists = prev.some((b) => b.category === category);
      if (exists) {
        return prev.map((b) => (b.category === category ? { ...b, limit } : b));
      }
      return [...prev, { category, limit }];
    });
    showToast(`Budget for ${category} saved.`);
  };

  const handleDeleteCategoryBudget = (category: string) => {
    setBudgets((prev) => prev.filter((b) => b.category !== category));
    showToast(`Removed budget for ${category}.`);
  };

  const handleSaveRecurring = (item: Omit<RecurringItem, 'id'>, id?: string) => {
    if (id) {
      setRecurring((prev) => prev.map((r) => (r.id === id ? { ...r, ...item } : r)));
      showToast('Recurring template updated.');
    } else {
      setRecurring((prev) => [...prev, { ...item, id: generateId() }]);
      showToast('Recurring template created.');
    }
  };

  const requestDeleteRecurring = (item: RecurringItem) => {
    setConfirmState({
      isOpen: true,
      title: 'Delete recurring template?',
      message: `Remove "${item.name}" from your recurring schedule? Past transactions will remain in your ledger.`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: () => {
        setRecurring((prev) => prev.filter((r) => r.id !== item.id));
        showToast('Recurring template deleted.');
      },
    });
  };

  const handleLogRecurring = (item: RecurringItem) => {
    const maxDay = getDaysInMonth(selectedMonth);
    const day = String(Math.min(Math.max(1, item.dueDay), maxDay)).padStart(2, '0');
    const date = `${selectedMonth}-${day}`;
    const newTx: Transaction = {
      id: generateId(),
      type: item.type,
      amount: item.amount,
      description: item.name,
      category: item.category,
      date,
      paymentMethod: item.paymentMethod,
      note: item.note,
      recurringId: item.id,
      createdAt: new Date().toISOString(),
    };
    setTransactions((prev) => [newTx, ...prev]);
    showToast(`Logged "${item.name}" into ${selectedMonth}.`);
  };

  const handleExportBackup = () => {
    const payload: BackupPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      transactions,
      budgets,
      recurring,
      preferences,
    };
    downloadFile(
      JSON.stringify(payload, null, 2),
      `clearledger-backup-${getTodayISO()}.json`,
      'application/json'
    );
    showToast('Backup file downloaded.');
  };

  const handleImportBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<BackupPayload>;
        if (!Array.isArray(parsed.transactions)) {
          showToast('Invalid backup file format.', 'error');
          return;
        }
        const importedTransactions = parsed.transactions as Transaction[];
        setConfirmState({
          isOpen: true,
          title: 'Replace current data?',
          message: `Import ${importedTransactions.length} transactions from "${file.name}"? This replaces your current browser data.`,
          confirmLabel: 'Import backup',
          destructive: false,
          onConfirm: () => {
            setTransactions(importedTransactions);
            if (Array.isArray(parsed.budgets)) setBudgets(parsed.budgets);
            if (Array.isArray(parsed.recurring)) setRecurring(parsed.recurring);
            if (parsed.preferences) {
              setPreferences((prev) => ({ ...prev, ...parsed.preferences }));
            }
            showToast(`Imported ${importedTransactions.length} transactions.`);
          },
        });
      } catch {
        showToast('Could not read JSON backup file.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const requestClearAll = () => {
    setConfirmState({
      isOpen: true,
      title: 'Clear all data?',
      message:
        'This removes all transactions, budgets, and recurring templates stored in this browser. Download a JSON backup first if you want to keep a copy.',
      confirmLabel: 'Clear all data',
      destructive: true,
      onConfirm: () => {
        setTransactions([]);
        setBudgets([]);
        setRecurring([]);
        setPreferences((prev) => ({ ...prev, sampleDismissed: true }));
        showToast('All local data cleared.');
      },
    });
  };

  const handleLoadSampleData = () => {
    const sample = createSampleData();
    setTransactions(sample.transactions);
    setBudgets(sample.budgets);
    setRecurring(sample.recurring);
    setPreferences((prev) => ({ ...prev, sampleDismissed: false }));
    setSelectedMonth(getCurrentMonthKey());
    showToast('Sample data loaded.');
  };

  const handleJumpToCategory = (category: string) => {
    setPendingCategoryFilter(category);
    setActiveView('transactions');
  };

  const viewMeta = VIEW_TITLES[activeView];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Sidebar
        activeView={activeView}
        onChangeView={setActiveView}
        currency={preferences.currency}
        onChangeCurrency={(currency: CurrencyCode) =>
          setPreferences((prev) => ({ ...prev, currency }))
        }
        theme={preferences.theme}
        onToggleTheme={() =>
          setPreferences((prev) => ({
            ...prev,
            theme: prev.theme === 'light' ? 'dark' : 'light',
          }))
        }
      />

      <div className="lg:pl-60 flex flex-col min-h-screen">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 lg:px-8 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="min-w-0 flex items-center gap-3">
            <span className="lg:hidden font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
              Clearledger
            </span>
            <h1 className="hidden lg:block text-lg font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap truncate">
              {viewMeta.title}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Compact mobile currency & theme controls */}
            <select
              aria-label="Currency"
              value={preferences.currency}
              onChange={(e) =>
                setPreferences((prev) => ({
                  ...prev,
                  currency: e.target.value as CurrencyCode,
                }))
              }
              className="lg:hidden px-2 py-1.5 text-xs font-medium bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() =>
                setPreferences((prev) => ({
                  ...prev,
                  theme: prev.theme === 'light' ? 'dark' : 'light',
                }))
              }
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Toggle theme"
            >
              {preferences.theme === 'light' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={openAddTransaction}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Transaction</span>
            </button>
          </div>
        </header>

        {/* Main content viewport */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-20 lg:pb-10">
          <div className="mb-6 lg:mb-5">
            <h2 className="lg:hidden text-xl font-semibold text-slate-900 dark:text-slate-100">
              {viewMeta.title}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {viewMeta.subtitle}
            </p>
          </div>

          {activeView === 'overview' && (
            <OverviewView
              transactions={transactions}
              selectedMonth={selectedMonth}
              onChangeMonth={setSelectedMonth}
              monthlyBudgetCap={preferences.monthlyBudgetCap}
              currency={preferences.currency}
              theme={preferences.theme}
              onAddTransaction={openAddTransaction}
              onEditTransaction={openEditTransaction}
              onDeleteTransaction={requestDeleteTransaction}
              onJumpToCategory={handleJumpToCategory}
              onViewAllTransactions={() => setActiveView('transactions')}
              onLoadSampleData={handleLoadSampleData}
            />
          )}

          {activeView === 'transactions' && (
            <TransactionsView
              transactions={transactions}
              currency={preferences.currency}
              initialCategoryFilter={pendingCategoryFilter}
              onClearInitialCategory={() => setPendingCategoryFilter('')}
              onAddTransaction={openAddTransaction}
              onEditTransaction={openEditTransaction}
              onDuplicateTransaction={handleDuplicateTransaction}
              onDeleteTransaction={requestDeleteTransaction}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onClearAllData={requestClearAll}
              onLoadSampleData={handleLoadSampleData}
            />
          )}

          {activeView === 'budgets' && (
            <BudgetsView
              transactions={transactions}
              budgets={budgets}
              monthlyBudgetCap={preferences.monthlyBudgetCap}
              selectedMonth={selectedMonth}
              onChangeMonth={setSelectedMonth}
              currency={preferences.currency}
              onUpdateOverallCap={handleUpdateOverallCap}
              onUpsertCategoryBudget={handleUpsertCategoryBudget}
              onDeleteCategoryBudget={handleDeleteCategoryBudget}
            />
          )}

          {activeView === 'recurring' && (
            <RecurringView
              recurring={recurring}
              transactions={transactions}
              selectedMonth={selectedMonth}
              onChangeMonth={setSelectedMonth}
              currency={preferences.currency}
              onAddTemplate={() => {
                setEditingRec(null);
                setRecModalOpen(true);
              }}
              onEditTemplate={(item) => {
                setEditingRec(item);
                setRecModalOpen(true);
              }}
              onDeleteTemplate={requestDeleteRecurring}
              onLogTemplate={handleLogRecurring}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <TransactionModal
        isOpen={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        onSave={handleSaveTransaction}
        currency={preferences.currency}
        initialTransaction={editingTx}
        defaultMonthKey={selectedMonth}
      />

      <RecurringModal
        isOpen={recModalOpen}
        onClose={() => setRecModalOpen(false)}
        onSave={handleSaveRecurring}
        currency={preferences.currency}
        initialItem={editingRec}
      />

      <ConfirmModal
        isOpen={confirmState.isOpen}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        destructive={confirmState.destructive}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* Transient Feedback Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-18 lg:bottom-6 right-4 sm:right-6 z-50 px-4 py-2.5 text-sm font-medium rounded-lg shadow-lg border transition-opacity ${
            toast.tone === 'error'
              ? 'bg-rose-700 border-rose-800 text-white'
              : 'bg-slate-900 dark:bg-slate-100 border-slate-800 dark:border-slate-200 text-white dark:text-slate-900'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
