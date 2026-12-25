export type TransactionType = 'expense' | 'income';

export type PaymentMethod = 'UPI' | 'Card' | 'Bank' | 'Cash' | 'Transfer';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  description: string;
  category: string;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  note?: string;
  recurringId?: string;
  createdAt: string;
}

export interface CategoryBudget {
  category: string;
  limit: number;
}

export interface RecurringItem {
  id: string;
  name: string;
  type: TransactionType;
  amount: number;
  category: string;
  dueDay: number; // 1-31
  paymentMethod: PaymentMethod;
  note?: string;
}

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'JPY' | 'CAD' | 'AUD';

export type ThemeMode = 'light' | 'dark';

export interface AppPreferences {
  currency: CurrencyCode;
  theme: ThemeMode;
  monthlyBudgetCap: number;
  sampleDismissed: boolean;
}

export type ViewId = 'overview' | 'transactions' | 'budgets' | 'recurring';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
  decimals: number;
}

export const CURRENCIES: CurrencyConfig[] = [
  { code: 'INR', symbol: '₹', label: 'INR (₹)', decimals: 2 },
  { code: 'USD', symbol: '$', label: 'USD ($)', decimals: 2 },
  { code: 'EUR', symbol: '€', label: 'EUR (€)', decimals: 2 },
  { code: 'GBP', symbol: '£', label: 'GBP (£)', decimals: 2 },
  { code: 'JPY', symbol: '¥', label: 'JPY (¥)', decimals: 0 },
  { code: 'CAD', symbol: 'C$', label: 'CAD (C$)', decimals: 2 },
  { code: 'AUD', symbol: 'A$', label: 'AUD (A$)', decimals: 2 },
];

export const EXPENSE_CATEGORIES = [
  'Housing',
  'Groceries',
  'Food & Dining',
  'Transport',
  'Utilities',
  'Subscriptions',
  'Health',
  'Shopping',
  'Travel',
  'Entertainment',
  'Education',
  'Other',
] as const;

export const INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Investments',
  'Reimbursement',
  'Gift',
  'Other Income',
] as const;

export const PAYMENT_METHODS: PaymentMethod[] = ['UPI', 'Card', 'Bank', 'Cash', 'Transfer'];

export const CATEGORY_COLORS: Record<string, string> = {
  Housing: '#0f766e',
  Groceries: '#0284c7',
  'Food & Dining': '#d97706',
  Transport: '#475569',
  Utilities: '#6366f1',
  Subscriptions: '#7c3aed',
  Health: '#059669',
  Shopping: '#be123c',
  Travel: '#0891b2',
  Entertainment: '#c026d3',
  Education: '#2563eb',
  Other: '#64748b',
  Salary: '#15803d',
  Freelance: '#0d9488',
  Investments: '#0369a1',
  Reimbursement: '#4f46e5',
  Gift: '#b45309',
  'Other Income': '#64748b',
};

export interface BackupPayload {
  version: 1;
  exportedAt: string;
  transactions: Transaction[];
  budgets: CategoryBudget[];
  recurring: RecurringItem[];
  preferences: AppPreferences;
}
