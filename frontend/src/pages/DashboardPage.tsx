import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Bell, CreditCard, Wallet } from 'lucide-react';
import { apiRequest, formatCurrency } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { Account, NotificationItem, Transaction } from '../types';

export function DashboardPage() {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      apiRequest<{ accounts: Account[] }>('/api/accounts'),
      apiRequest<{ transactions: Transaction[] }>('/api/transactions?limit=8'),
      apiRequest<{ notifications: NotificationItem[] }>('/api/notifications'),
    ])
      .then(([accRes, txRes, notifRes]) => {
        setAccounts(accRes.accounts);
        setTransactions(txRes.transactions);
        setNotifications(notifRes.notifications.slice(0, 5));
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  const totalBalance = accounts.reduce((sum, a) => sum + a.balance, 0);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Welcome back, {user?.fullName}</h1>
          <p>Real-time overview of your balances, recent activity, and security alerts.</p>
        </div>
        <div className="header-actions">
          <Link to="/transfers" className="btn btn-primary">
            <ArrowUpRight size={16} />
            <span>Send Money</span>
          </Link>
          <Link to="/payments" className="btn btn-outline">
            <CreditCard size={16} />
            <span>Pay Bill</span>
          </Link>
        </div>
      </header>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <div className="muted">Loading financial summary...</div>}

      {!loading && (
        <>
          <section className="kpi-grid">
            <div className="card kpi-card highlight">
              <div className="kpi-label">Total Net Balance</div>
              <div className="kpi-value">{formatCurrency(totalBalance)}</div>
              <div className="kpi-meta">{accounts.length} active profile account(s)</div>
            </div>
            {accounts.slice(0, 2).map((acc) => (
              <div className="card kpi-card" key={acc.id}>
                <div className="kpi-label">
                  <Wallet size={14} /> {acc.accountType.toUpperCase()} · {acc.accountNumber}
                </div>
                <div className="kpi-value">{formatCurrency(acc.balance, acc.currency)}</div>
                <div className="kpi-meta">
                  Status: <span className={`pill pill-${acc.status}`}>{acc.status}</span>
                </div>
              </div>
            ))}
          </section>

          <div className="two-col">
            <section className="card">
              <div className="card-header">
                <h2>Recent Transactions</h2>
                <Link to="/transfers" className="text-link">View all</Link>
              </div>
              {transactions.length === 0 ? (
                <p className="muted">No transactions recorded yet.</p>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>Description</th>
                      <th>Status</th>
                      <th className="right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((tx) => (
                      <tr key={tx.id}>
                        <td className="cap">{tx.type}</td>
                        <td>{tx.description || '—'}</td>
                        <td>
                          <span className={`pill pill-${tx.status}`}>{tx.status}</span>
                        </td>
                        <td className="right mono">{formatCurrency(tx.amount, tx.currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>

            <section className="card">
              <div className="card-header">
                <h2>
                  <Bell size={18} /> Security &amp; Alerts
                </h2>
              </div>
              {notifications.length === 0 ? (
                <p className="muted">No recent notifications.</p>
              ) : (
                <ul className="notif-list">
                  {notifications.map((n) => (
                    <li key={n.id} className="notif-item">
                      <div className="notif-subject">{n.subject}</div>
                      <div className="notif-body">{n.body}</div>
                      <div className="notif-meta">
                        {n.channel.toUpperCase()} · {new Date(n.created_at).toLocaleString()}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
