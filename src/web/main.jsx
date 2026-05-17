import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowDownRight,
  ArrowUpRight,
  BadgeDollarSign,
  BarChart3,
  CalendarDays,
  Download,
  Filter,
  LogIn,
  LogOut,
  PieChart,
  Plus,
  ReceiptText,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  WalletCards,
} from 'lucide-react';
import './styles.css';

const SESSION_KEY = 'finance-tracker:session';
const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

const today = new Date().toISOString().slice(0, 10);

const categoryDefaults = {
  Income: ['Salary', 'Freelance', 'Investments', 'Refunds', 'Bonus'],
  Expense: ['Rent', 'Food', 'Transport', 'Utilities', 'Shopping', 'Healthcare'],
};

const demoTransactions = [
  {
    id: 'demo-1',
    type: 'Income',
    category: 'Salary',
    amount: 4200,
    description: 'Monthly salary',
    date: '2026-05-01',
  },
  {
    id: 'demo-2',
    type: 'Expense',
    category: 'Rent',
    amount: 1280,
    description: 'Apartment rent',
    date: '2026-05-03',
  },
  {
    id: 'demo-3',
    type: 'Expense',
    category: 'Food',
    amount: 246.75,
    description: 'Groceries and dining',
    date: '2026-05-08',
  },
  {
    id: 'demo-4',
    type: 'Income',
    category: 'Freelance',
    amount: 780,
    description: 'Design contract',
    date: '2026-05-11',
  },
  {
    id: 'demo-5',
    type: 'Expense',
    category: 'Transport',
    amount: 92.4,
    description: 'Fuel and ride share',
    date: '2026-05-14',
  },
  {
    id: 'demo-6',
    type: 'Expense',
    category: 'Utilities',
    amount: 184.1,
    description: 'Electricity and internet',
    date: '2026-04-25',
  },
  {
    id: 'demo-7',
    type: 'Income',
    category: 'Investments',
    amount: 320.5,
    description: 'Dividend payout',
    date: '2026-04-21',
  },
];

function readJson(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const text = await response.text();
  let payload = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = { error: text };
    }
  }

  if (!response.ok) {
    throw new Error(payload?.error || payload?.message || 'The Java API request failed.');
  }

  return payload;
}

function getErrorMessage(error) {
  return error instanceof Error ? error.message : 'Something went wrong.';
}

function normalizeAmount(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function summarize(transactions) {
  return transactions.reduce(
    (acc, transaction) => {
      const amount = normalizeAmount(transaction.amount);
      if (transaction.type === 'Income') {
        acc.income += amount;
      } else {
        acc.expenses += amount;
      }
      acc.balance = acc.income - acc.expenses;
      return acc;
    },
    { income: 0, expenses: 0, balance: 0 },
  );
}

function byCategory(transactions) {
  const expenseMap = transactions
    .filter((transaction) => transaction.type === 'Expense')
    .reduce((acc, transaction) => {
      acc[transaction.category] = (acc[transaction.category] || 0) + normalizeAmount(transaction.amount);
      return acc;
    }, {});

  return Object.entries(expenseMap)
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);
}

function monthlyTrend(transactions) {
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date();
    date.setMonth(date.getMonth() - (5 - index));
    return {
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
      label: date.toLocaleString('en-US', { month: 'short' }),
      income: 0,
      expenses: 0,
    };
  });

  const map = new Map(months.map((month) => [month.key, month]));

  transactions.forEach((transaction) => {
    const key = transaction.date?.slice(0, 7);
    const bucket = map.get(key);
    if (!bucket) {
      return;
    }
    if (transaction.type === 'Income') {
      bucket.income += normalizeAmount(transaction.amount);
    } else {
      bucket.expenses += normalizeAmount(transaction.amount);
    }
  });

  return months;
}

function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const isSignup = mode === 'signup';

  async function createDemoAccount() {
    setError('');
    setIsLoading(true);
    try {
      let user;
      try {
        user = await apiRequest('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ username: 'demo', password: 'demo123' }),
        });
      } catch {
        user = await apiRequest('/api/auth/signup', {
          method: 'POST',
          body: JSON.stringify({ username: 'demo', password: 'demo123' }),
        });
      }

      const existingTransactions = await apiRequest(`/api/transactions?userId=${user.id}`);
      if (!existingTransactions.length) {
        await Promise.all(
          demoTransactions.map((transaction) =>
            apiRequest('/api/transactions', {
              method: 'POST',
              body: JSON.stringify({ ...transaction, userId: user.id }),
            }),
          ),
        );
      }

      onAuth(user);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const cleanedUsername = username.trim();

    if (!cleanedUsername || !password) {
      setError('Enter a username and password.');
      return;
    }

    setError('');
    setIsLoading(true);
    try {
      const user = await apiRequest(isSignup ? '/api/auth/signup' : '/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username: cleanedUsername, password }),
      });
      onAuth(user);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-panel" aria-label="Finance Tracker sign in">
        <div className="brand-lockup">
          <span className="brand-mark">
            <WalletCards size={28} aria-hidden="true" />
          </span>
          <div>
            <p className="eyebrow">Finance Tracker</p>
            <h1>Track money with a clearer daily view.</h1>
          </div>
        </div>

        <div className="auth-switch" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            className={!isSignup ? 'active' : ''}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            <LogIn size={18} aria-hidden="true" />
            Login
          </button>
          <button
            type="button"
            className={isSignup ? 'active' : ''}
            onClick={() => {
              setMode('signup');
              setError('');
            }}
          >
            <UserPlus size={18} aria-hidden="true" />
            Sign up
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            Username
            <input
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="jatin"
            />
          </label>
          <label>
            Password
            <input
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
            />
          </label>

          {error ? <p className="form-error">{error}</p> : null}

          <button className="primary-action" type="submit" disabled={isLoading}>
            {isSignup ? <UserPlus size={18} aria-hidden="true" /> : <LogIn size={18} aria-hidden="true" />}
            {isLoading ? 'Connecting...' : isSignup ? 'Create account' : 'Login'}
          </button>
          <button className="secondary-action" type="button" onClick={createDemoAccount} disabled={isLoading}>
            <Sparkles size={18} aria-hidden="true" />
            Use MySQL demo
          </button>
        </form>
      </section>

      <aside className="auth-preview" aria-label="Finance snapshot preview">
        <div className="preview-topbar">
          <span></span>
          <span></span>
          <span></span>
        </div>
        <div className="preview-balance">
          <p>Current balance</p>
          <strong>$3,497.25</strong>
        </div>
        <div className="preview-stats">
          <div>
            <ArrowUpRight size={20} aria-hidden="true" />
            <span>Income</span>
            <strong>$5,300</strong>
          </div>
          <div>
            <ArrowDownRight size={20} aria-hidden="true" />
            <span>Expenses</span>
            <strong>$1,802.75</strong>
          </div>
        </div>
        <div className="preview-bars" aria-hidden="true">
          <span style={{ height: '42%' }}></span>
          <span style={{ height: '78%' }}></span>
          <span style={{ height: '58%' }}></span>
          <span style={{ height: '86%' }}></span>
          <span style={{ height: '64%' }}></span>
          <span style={{ height: '92%' }}></span>
        </div>
      </aside>
    </main>
  );
}

function App() {
  const [session, setSession] = useState(() => readJson(SESSION_KEY, null));
  const [transactions, setTransactions] = useState([]);
  const [activeView, setActiveView] = useState('overview');
  const [filters, setFilters] = useState({ search: '', type: 'All' });
  const [isLoadingTransactions, setIsLoadingTransactions] = useState(false);
  const [appError, setAppError] = useState('');

  useEffect(() => {
    if (!session?.id) {
      setTransactions([]);
      return;
    }

    let isMounted = true;
    setIsLoadingTransactions(true);
    setAppError('');

    apiRequest(`/api/transactions?userId=${session.id}`)
      .then((data) => {
        if (isMounted) {
          setTransactions(data);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setAppError(getErrorMessage(err));
          setTransactions([]);
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingTransactions(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [session]);

  async function refreshTransactions(userId = session?.id) {
    if (!userId) {
      return;
    }
    const data = await apiRequest(`/api/transactions?userId=${userId}`);
    setTransactions(data);
  }

  function handleAuth(user) {
    setSession(user);
    writeJson(SESSION_KEY, user);
  }

  function handleLogout() {
    localStorage.removeItem(SESSION_KEY);
    setSession(null);
    setActiveView('overview');
  }

  async function addTransaction(transaction) {
    setAppError('');
    const created = await apiRequest('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({ ...transaction, userId: session.id }),
    });
    setTransactions((current) => [created, ...current]);
    setActiveView('history');
  }

  async function deleteTransaction(transactionId) {
    setAppError('');
    try {
      await apiRequest(`/api/transactions/${transactionId}?userId=${session.id}`, {
        method: 'DELETE',
      });
      setTransactions((current) => current.filter((transaction) => transaction.id !== transactionId));
    } catch (err) {
      setAppError(getErrorMessage(err));
      await refreshTransactions();
    }
  }

  const summary = useMemo(() => summarize(transactions), [transactions]);
  const categories = useMemo(() => byCategory(transactions), [transactions]);
  const trend = useMemo(() => monthlyTrend(transactions), [transactions]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      const matchesType = filters.type === 'All' || transaction.type === filters.type;
      const haystack = `${transaction.category} ${transaction.description} ${transaction.date}`.toLowerCase();
      const matchesSearch = haystack.includes(filters.search.toLowerCase());
      return matchesType && matchesSearch;
    });
  }, [filters, transactions]);

  if (!session) {
    return <AuthScreen onAuth={handleAuth} />;
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-lockup compact">
          <span className="brand-mark">
            <WalletCards size={24} aria-hidden="true" />
          </span>
          <div>
            <p className="eyebrow">Finance Tracker</p>
            <h1>Dashboard</h1>
          </div>
        </div>

        <nav className="view-tabs" aria-label="Dashboard views">
          {[
            ['overview', BarChart3, 'Overview'],
            ['add', Plus, 'Add'],
            ['history', ReceiptText, 'History'],
          ].map(([view, Icon, label]) => (
            <button
              key={view}
              type="button"
              className={activeView === view ? 'active' : ''}
              onClick={() => setActiveView(view)}
            >
              <Icon size={18} aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>

        <div className="user-menu">
          <span>{session.username}</span>
          <button type="button" aria-label="Logout" title="Logout" onClick={handleLogout}>
            <LogOut size={18} aria-hidden="true" />
          </button>
        </div>
      </header>

      <section className="content-shell">
        {appError ? <p className="app-alert">{appError}</p> : null}
        {isLoadingTransactions ? <p className="loading-panel">Loading transactions from Java + MySQL...</p> : null}

        {activeView === 'overview' ? (
          <Overview summary={summary} categories={categories} trend={trend} transactions={transactions} />
        ) : null}

        {activeView === 'add' ? <TransactionForm onAdd={addTransaction} /> : null}

        {activeView === 'history' ? (
          <TransactionHistory
            filters={filters}
            onFilterChange={setFilters}
            transactions={filteredTransactions}
            onDelete={deleteTransaction}
          />
        ) : null}
      </section>
    </main>
  );
}

function Overview({ summary, categories, trend, transactions }) {
  const maxTrendValue = Math.max(1, ...trend.flatMap((month) => [month.income, month.expenses]));
  const topTransaction = transactions[0];

  return (
    <div className="overview-layout">
      <section className="stat-grid" aria-label="Account summary">
        <SummaryCard
          title="Balance"
          value={summary.balance}
          tone="balance"
          icon={<BadgeDollarSign size={24} aria-hidden="true" />}
        />
        <SummaryCard
          title="Income"
          value={summary.income}
          tone="income"
          icon={<ArrowUpRight size={24} aria-hidden="true" />}
        />
        <SummaryCard
          title="Expenses"
          value={summary.expenses}
          tone="expense"
          icon={<ArrowDownRight size={24} aria-hidden="true" />}
        />
      </section>

      <section className="panel trend-panel" aria-label="Six month cash flow">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Cash flow</p>
            <h2>Six month trend</h2>
          </div>
          <BarChart3 size={22} aria-hidden="true" />
        </div>
        <div className="trend-chart">
          {trend.map((month) => (
            <div className="trend-month" key={month.key}>
              <div className="trend-bars">
                <span
                  className="income-bar"
                  title={`Income ${currencyFormatter.format(month.income)}`}
                  style={{ height: `${Math.max(6, (month.income / maxTrendValue) * 100)}%` }}
                ></span>
                <span
                  className="expense-bar"
                  title={`Expenses ${currencyFormatter.format(month.expenses)}`}
                  style={{ height: `${Math.max(6, (month.expenses / maxTrendValue) * 100)}%` }}
                ></span>
              </div>
              <span>{month.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="panel category-panel" aria-label="Top spending categories">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Spending</p>
            <h2>Top categories</h2>
          </div>
          <PieChart size={22} aria-hidden="true" />
        </div>
        <div className="category-list">
          {categories.length ? (
            categories.map((item) => (
              <div className="category-row" key={item.category}>
                <div>
                  <span>{item.category}</span>
                  <strong>{currencyFormatter.format(item.amount)}</strong>
                </div>
                <div className="category-meter">
                  <span style={{ width: `${Math.min(100, (item.amount / Math.max(...categories.map((cat) => cat.amount))) * 100)}%` }}></span>
                </div>
              </div>
            ))
          ) : (
            <p className="empty-state">No expenses yet.</p>
          )}
        </div>
      </section>

      <section className="panel insight-panel" aria-label="Recent activity">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Recent</p>
            <h2>Latest transaction</h2>
          </div>
          <CalendarDays size={22} aria-hidden="true" />
        </div>
        {topTransaction ? (
          <div className="recent-transaction">
            <span className={`type-pill ${topTransaction.type.toLowerCase()}`}>{topTransaction.type}</span>
            <strong>{topTransaction.category}</strong>
            <p>{topTransaction.description || 'No description'}</p>
            <div>
              <span>{topTransaction.date}</span>
              <strong>{currencyFormatter.format(normalizeAmount(topTransaction.amount))}</strong>
            </div>
          </div>
        ) : (
          <p className="empty-state">No transactions yet.</p>
        )}
      </section>
    </div>
  );
}

function SummaryCard({ title, value, tone, icon }) {
  return (
    <article className={`stat-card ${tone}`}>
      <div className="stat-icon">{icon}</div>
      <div>
        <span>{title}</span>
        <strong>{currencyFormatter.format(value)}</strong>
      </div>
    </article>
  );
}

function TransactionForm({ onAdd }) {
  const [form, setForm] = useState({
    type: 'Expense',
    category: 'Food',
    amount: '',
    date: today,
    description: '',
  });
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  function updateField(field, value) {
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (field === 'type') {
        next.category = categoryDefaults[value][0];
      }
      return next;
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const amount = normalizeAmount(form.amount);
    if (!amount || amount <= 0) {
      setError('Enter an amount above 0.');
      return;
    }

    if (!form.category.trim()) {
      setError('Choose a category.');
      return;
    }

    setIsSaving(true);
    setError('');
    try {
      await onAdd({
        ...form,
        category: form.category.trim(),
        amount,
        description: form.description.trim(),
      });

      setForm({
        type: 'Expense',
        category: 'Food',
        amount: '',
        date: today,
        description: '',
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="form-layout">
      <div className="panel form-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Transaction</p>
            <h2>Add new entry</h2>
          </div>
          <Plus size={22} aria-hidden="true" />
        </div>

        <form className="transaction-form" onSubmit={handleSubmit}>
          <div className="type-toggle" role="radiogroup" aria-label="Transaction type">
            {['Income', 'Expense'].map((type) => (
              <button
                key={type}
                type="button"
                className={form.type === type ? 'active' : ''}
                onClick={() => updateField('type', type)}
              >
                {type === 'Income' ? (
                  <ArrowUpRight size={18} aria-hidden="true" />
                ) : (
                  <ArrowDownRight size={18} aria-hidden="true" />
                )}
                {type}
              </button>
            ))}
          </div>

          <label>
            Category
            <select value={form.category} onChange={(event) => updateField('category', event.target.value)}>
              {categoryDefaults[form.type].map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>

          <label>
            Amount
            <input
              inputMode="decimal"
              min="0"
              step="0.01"
              type="number"
              value={form.amount}
              onChange={(event) => updateField('amount', event.target.value)}
              placeholder="0.00"
            />
          </label>

          <label>
            Date
            <input type="date" value={form.date} onChange={(event) => updateField('date', event.target.value)} />
          </label>

          <label className="wide-field">
            Description
            <input
              value={form.description}
              onChange={(event) => updateField('description', event.target.value)}
              placeholder="Optional note"
            />
          </label>

          {error ? <p className="form-error wide-field">{error}</p> : null}

          <button className="primary-action wide-field" type="submit" disabled={isSaving}>
            <Plus size={18} aria-hidden="true" />
            {isSaving ? 'Saving to MySQL...' : 'Add transaction'}
          </button>
        </form>
      </div>

      <aside className="entry-guide" aria-label="Entry status">
        <ShieldCheck size={32} aria-hidden="true" />
        <strong>MySQL saved</strong>
        <span>Java API workspace</span>
      </aside>
    </section>
  );
}

function TransactionHistory({ filters, onFilterChange, transactions, onDelete }) {
  function exportCsv() {
    const rows = [
      ['Date', 'Type', 'Category', 'Amount', 'Description'],
      ...transactions.map((transaction) => [
        transaction.date,
        transaction.type,
        transaction.category,
        transaction.amount,
        transaction.description,
      ]),
    ];
    const csv = rows
      .map((row) => row.map((cell) => `"${String(cell ?? '').replaceAll('"', '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'finance-transactions.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="history-layout">
      <div className="history-toolbar">
        <label className="search-field">
          <Search size={18} aria-hidden="true" />
          <input
            value={filters.search}
            onChange={(event) => onFilterChange((current) => ({ ...current, search: event.target.value }))}
            placeholder="Search category, note, date"
          />
        </label>

        <label className="filter-field">
          <Filter size={18} aria-hidden="true" />
          <select
            value={filters.type}
            onChange={(event) => onFilterChange((current) => ({ ...current, type: event.target.value }))}
          >
            <option>All</option>
            <option>Income</option>
            <option>Expense</option>
          </select>
        </label>

        <button className="secondary-action compact-action" type="button" onClick={exportCsv}>
          <Download size={18} aria-hidden="true" />
          CSV
        </button>
      </div>

      <div className="transaction-list">
        {transactions.length ? (
          transactions.map((transaction) => (
            <article className="transaction-row" key={transaction.id}>
              <div className="transaction-date">
                <CalendarDays size={18} aria-hidden="true" />
                <span>{transaction.date}</span>
              </div>
              <div className="transaction-main">
                <span className={`type-pill ${transaction.type.toLowerCase()}`}>{transaction.type}</span>
                <strong>{transaction.category}</strong>
                <p>{transaction.description || 'No description'}</p>
              </div>
              <strong className={transaction.type === 'Income' ? 'amount income-text' : 'amount expense-text'}>
                {transaction.type === 'Income' ? '+' : '-'}
                {currencyFormatter.format(normalizeAmount(transaction.amount))}
              </strong>
              <button
                className="icon-button danger"
                type="button"
                aria-label={`Delete ${transaction.category} transaction`}
                title="Delete"
                onClick={() => onDelete(transaction.id)}
              >
                <Trash2 size={18} aria-hidden="true" />
              </button>
            </article>
          ))
        ) : (
          <p className="empty-state panel">No matching transactions.</p>
        )}
      </div>
    </section>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
