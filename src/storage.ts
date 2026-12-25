import {
  AppPreferences,
  CategoryBudget,
  RecurringItem,
  Transaction,
} from './types';
import { getCurrentMonthKey, getDaysInMonth, shiftMonthKey } from './utils/format';

export const STORAGE_KEYS = {
  transactions: 'clearledger_transactions_v1',
  budgets: 'clearledger_budgets_v1',
  recurring: 'clearledger_recurring_v1',
  prefs: 'clearledger_prefs_v1',
} as const;

export const DEFAULT_PREFERENCES: AppPreferences = {
  currency: 'INR',
  theme: 'light',
  monthlyBudgetCap: 45000,
  sampleDismissed: false,
};

function clampDay(monthKey: string, day: number): string {
  const max = getDaysInMonth(monthKey);
  const clamped = Math.min(Math.max(1, day), max);
  return `${monthKey}-${String(clamped).padStart(2, '0')}`;
}

export function createSampleData(): {
  transactions: Transaction[];
  budgets: CategoryBudget[];
  recurring: RecurringItem[];
} {
  const cur = getCurrentMonthKey();
  const prev1 = shiftMonthKey(cur, -1);
  const prev2 = shiftMonthKey(cur, -2);
  const prev3 = shiftMonthKey(cur, -3);
  const nowIso = new Date().toISOString();

  const recurring: RecurringItem[] = [
    {
      id: 'rec-rent',
      name: 'Apartment Rent',
      type: 'expense',
      amount: 20000,
      category: 'Housing',
      dueDay: 1,
      paymentMethod: 'Bank',
      note: 'Monthly house rent',
    },
    {
      id: 'rec-internet',
      name: 'Fiber Broadband',
      type: 'expense',
      amount: 999,
      category: 'Utilities',
      dueDay: 8,
      paymentMethod: 'UPI',
      note: 'Home broadband plan',
    },
    {
      id: 'rec-streaming',
      name: 'Music & Cloud Storage',
      type: 'expense',
      amount: 349,
      category: 'Subscriptions',
      dueDay: 14,
      paymentMethod: 'Card',
    },
    {
      id: 'rec-gym',
      name: 'Fitness Club Membership',
      type: 'expense',
      amount: 1500,
      category: 'Health',
      dueDay: 18,
      paymentMethod: 'UPI',
    },
    {
      id: 'rec-salary',
      name: 'Monthly Salary',
      type: 'income',
      amount: 75000,
      category: 'Salary',
      dueDay: 1,
      paymentMethod: 'Bank',
      note: 'Direct deposit',
    },
  ];

  const budgets: CategoryBudget[] = [
    { category: 'Housing', limit: 20000 },
    { category: 'Groceries', limit: 7500 },
    { category: 'Food & Dining', limit: 4500 },
    { category: 'Transport', limit: 3500 },
    { category: 'Utilities', limit: 3200 },
    { category: 'Subscriptions', limit: 1000 },
    { category: 'Shopping', limit: 4000 },
    { category: 'Health', limit: 2500 },
  ];

  const transactions: Transaction[] = [
    // Current month
    { id: 'tx-c1', type: 'income', amount: 75000, description: 'Monthly Salary', category: 'Salary', date: clampDay(cur, 1), paymentMethod: 'Bank', recurringId: 'rec-salary', createdAt: nowIso },
    { id: 'tx-c2', type: 'expense', amount: 20000, description: 'Apartment Rent', category: 'Housing', date: clampDay(cur, 1), paymentMethod: 'Bank', recurringId: 'rec-rent', createdAt: nowIso },
    { id: 'tx-c3', type: 'expense', amount: 1840, description: 'Supermarket Groceries', category: 'Groceries', date: clampDay(cur, 3), paymentMethod: 'UPI', note: 'Vegetables and staples', createdAt: nowIso },
    { id: 'tx-c4', type: 'expense', amount: 650, description: 'Metro Card Recharge', category: 'Transport', date: clampDay(cur, 4), paymentMethod: 'UPI', createdAt: nowIso },
    { id: 'tx-c5', type: 'expense', amount: 480, description: 'Cafe Lunch', category: 'Food & Dining', date: clampDay(cur, 6), paymentMethod: 'UPI', createdAt: nowIso },
    { id: 'tx-c6', type: 'expense', amount: 999, description: 'Fiber Broadband', category: 'Utilities', date: clampDay(cur, 8), paymentMethod: 'UPI', recurringId: 'rec-internet', createdAt: nowIso },
    { id: 'tx-c7', type: 'expense', amount: 1760, description: 'Electricity Bill', category: 'Utilities', date: clampDay(cur, 9), paymentMethod: 'UPI', createdAt: nowIso },
    { id: 'tx-c8', type: 'expense', amount: 2295, description: 'Fresh Produce & Pantry', category: 'Groceries', date: clampDay(cur, 11), paymentMethod: 'UPI', createdAt: nowIso },
    { id: 'tx-c9', type: 'income', amount: 8500, description: 'Freelance UI Sprint', category: 'Freelance', date: clampDay(cur, 12), paymentMethod: 'Transfer', createdAt: nowIso },
    { id: 'tx-c10', type: 'expense', amount: 1120, description: 'Dinner at Dakshin Kitchen', category: 'Food & Dining', date: clampDay(cur, 13), paymentMethod: 'Card', createdAt: nowIso },
    { id: 'tx-c11', type: 'expense', amount: 349, description: 'Music & Cloud Storage', category: 'Subscriptions', date: clampDay(cur, 14), paymentMethod: 'Card', recurringId: 'rec-streaming', createdAt: nowIso },
    { id: 'tx-c12', type: 'expense', amount: 2890, description: 'Running Shoes & Apparel', category: 'Shopping', date: clampDay(cur, 15), paymentMethod: 'Card', createdAt: nowIso },
    { id: 'tx-c13', type: 'expense', amount: 1500, description: 'Fitness Club Membership', category: 'Health', date: clampDay(cur, 18), paymentMethod: 'UPI', recurringId: 'rec-gym', createdAt: nowIso },
    { id: 'tx-c14', type: 'expense', amount: 780, description: 'Pharmacy & Checkup', category: 'Health', date: clampDay(cur, 19), paymentMethod: 'UPI', createdAt: nowIso },
    { id: 'tx-c15', type: 'expense', amount: 1620, description: 'Weekly Groceries', category: 'Groceries', date: clampDay(cur, 20), paymentMethod: 'UPI', createdAt: nowIso },
    { id: 'tx-c16', type: 'expense', amount: 950, description: 'Dinner with Friends', category: 'Food & Dining', date: clampDay(cur, 21), paymentMethod: 'Cash', createdAt: nowIso },
    { id: 'tx-c17', type: 'expense', amount: 1200, description: 'Petrol Refill', category: 'Transport', date: clampDay(cur, 22), paymentMethod: 'UPI', createdAt: nowIso },
    { id: 'tx-c18', type: 'expense', amount: 640, description: 'Movie Tickets', category: 'Entertainment', date: clampDay(cur, 23), paymentMethod: 'UPI', createdAt: nowIso },

    // Previous month (prev1)
    { id: 'tx-p1-1', type: 'income', amount: 75000, description: 'Monthly Salary', category: 'Salary', date: clampDay(prev1, 1), paymentMethod: 'Bank', createdAt: nowIso },
    { id: 'tx-p1-2', type: 'expense', amount: 20000, description: 'Apartment Rent', category: 'Housing', date: clampDay(prev1, 1), paymentMethod: 'Bank', createdAt: nowIso },
    { id: 'tx-p1-3', type: 'expense', amount: 6850, description: 'Monthly Groceries', category: 'Groceries', date: clampDay(prev1, 10), paymentMethod: 'UPI', createdAt: nowIso },
    { id: 'tx-p1-4', type: 'expense', amount: 3940, description: 'Restaurants & Cafes', category: 'Food & Dining', date: clampDay(prev1, 14), paymentMethod: 'UPI', createdAt: nowIso },
    { id: 'tx-p1-5', type: 'expense', amount: 2890, description: 'Electricity & Broadband', category: 'Utilities', date: clampDay(prev1, 15), paymentMethod: 'UPI', createdAt: nowIso },
    { id: 'tx-p1-6', type: 'expense', amount: 2450, description: 'Fuel & Cab Rides', category: 'Transport', date: clampDay(prev1, 19), paymentMethod: 'UPI', createdAt: nowIso },
    { id: 'tx-p1-7', type: 'expense', amount: 4600, description: 'Desk Lamp & Books', category: 'Shopping', date: clampDay(prev1, 22), paymentMethod: 'Card', createdAt: nowIso },
    { id: 'tx-p1-8', type: 'expense', amount: 1500, description: 'Fitness Club Membership', category: 'Health', date: clampDay(prev1, 18), paymentMethod: 'UPI', createdAt: nowIso },
    { id: 'tx-p1-9', type: 'expense', amount: 349, description: 'Music & Cloud Storage', category: 'Subscriptions', date: clampDay(prev1, 14), paymentMethod: 'Card', createdAt: nowIso },
    { id: 'tx-p1-10', type: 'income', amount: 12000, description: 'Design Audit Project', category: 'Freelance', date: clampDay(prev1, 24), paymentMethod: 'Transfer', createdAt: nowIso },

    // Two months ago (prev2)
    { id: 'tx-p2-1', type: 'income', amount: 75000, description: 'Monthly Salary', category: 'Salary', date: clampDay(prev2, 1), paymentMethod: 'Bank', createdAt: nowIso },
    { id: 'tx-p2-2', type: 'expense', amount: 20000, description: 'Apartment Rent', category: 'Housing', date: clampDay(prev2, 1), paymentMethod: 'Bank', createdAt: nowIso },
    { id: 'tx-p2-3', type: 'expense', amount: 6420, description: 'Groceries Total', category: 'Groceries', date: clampDay(prev2, 12), paymentMethod: 'UPI', createdAt: nowIso },
    { id: 'tx-p2-4', type: 'expense', amount: 3150, description: 'Dining Out', category: 'Food & Dining', date: clampDay(prev2, 16), paymentMethod: 'UPI', createdAt: nowIso },
    { id: 'tx-p2-5', type: 'expense', amount: 5400, description: 'Weekend Train Trip', category: 'Travel', date: clampDay(prev2, 20), paymentMethod: 'Card', createdAt: nowIso },
    { id: 'tx-p2-6', type: 'expense', amount: 2650, description: 'Electricity & Broadband', category: 'Utilities', date: clampDay(prev2, 15), paymentMethod: 'UPI', createdAt: nowIso },
    { id: 'tx-p2-7', type: 'expense', amount: 1500, description: 'Fitness Club Membership', category: 'Health', date: clampDay(prev2, 18), paymentMethod: 'UPI', createdAt: nowIso },

    // Three months ago (prev3)
    { id: 'tx-p3-1', type: 'income', amount: 75000, description: 'Monthly Salary', category: 'Salary', date: clampDay(prev3, 1), paymentMethod: 'Bank', createdAt: nowIso },
    { id: 'tx-p3-2', type: 'expense', amount: 20000, description: 'Apartment Rent', category: 'Housing', date: clampDay(prev3, 1), paymentMethod: 'Bank', createdAt: nowIso },
    { id: 'tx-p3-3', type: 'expense', amount: 6180, description: 'Groceries Total', category: 'Groceries', date: clampDay(prev3, 11), paymentMethod: 'UPI', createdAt: nowIso },
    { id: 'tx-p3-4', type: 'expense', amount: 4200, description: 'Restaurants & Takeout', category: 'Food & Dining', date: clampDay(prev3, 17), paymentMethod: 'UPI', createdAt: nowIso },
    { id: 'tx-p3-5', type: 'expense', amount: 2790, description: 'Electricity & Broadband', category: 'Utilities', date: clampDay(prev3, 15), paymentMethod: 'UPI', createdAt: nowIso },
    { id: 'tx-p3-6', type: 'expense', amount: 3499, description: 'Wireless Earphones', category: 'Shopping', date: clampDay(prev3, 21), paymentMethod: 'Card', createdAt: nowIso },
    { id: 'tx-p3-7', type: 'income', amount: 4200, description: 'Mutual Fund Dividend', category: 'Investments', date: clampDay(prev3, 26), paymentMethod: 'Bank', createdAt: nowIso },
  ];

  return { transactions, budgets, recurring };
}

export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
