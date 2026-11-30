import React, { useEffect, useState } from 'react';
import { PlusCircle, Wallet } from 'lucide-react';
import { apiRequest, formatCurrency } from '../api/client';
import type { Account } from '../types';

export function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountType, setAccountType] = useState<'checking' | 'savings'>('checking');
  const [initialDeposit, setInitialDeposit] = useState('500');
  const [depositAccountId, setDepositAccountId] = useState('');
  const [depositAmount, setDepositAmount] = useState('250');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function loadAccounts() {
    const data = await apiRequest<{ accounts: Account[] }>('/api/accounts');
    setAccounts(data.accounts);
    if (!depositAccountId && data.accounts.length > 0) {
      setDepositAccountId(data.accounts[0].id);
    }
  }

  useEffect(() => {
    loadAccounts().catch((err) => setError(err instanceof Error ? err.message : 'Failed to load accounts'));
  }, []);

  async function handleCreateAccount(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const res = await apiRequest<{ account: Account }>('/api/accounts', {
        method: 'POST',
        body: JSON.stringify({
          accountType,
          initialDeposit: Number(initialDeposit || 0),
        }),
      });
      setMessage(`Opened ${res.account.accountType} account ${res.account.accountNumber}`);
      await loadAccounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create account');
    }
  }

  async function handleDeposit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await apiRequest('/api/transactions/deposit', {
        method: 'POST',
        idempotencyKey: crypto.randomUUID(),
        body: JSON.stringify({
          accountId: depositAccountId,
          amount: Number(depositAmount),
          description: 'Portal deposit',
        }),
      });
      setMessage(`Deposited ${formatCurrency(Number(depositAmount))} successfully.`);
      await loadAccounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Deposit failed');
    }
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Accounts</h1>
          <p>Manage checking &amp; savings accounts and fund deposits.</p>
        </div>
      </header>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <div className="two-col">
        <section className="card">
          <h2>Open New Account</h2>
          <form onSubmit={handleCreateAccount} className="form-stack">
            <label className="field">
              <span>Account Type</span>
              <select value={accountType} onChange={(e) => setAccountType(e.target.value as 'checking' | 'savings')}>
                <option value="checking">Checking Account</option>
                <option value="savings">Savings Account</option>
              </select>
            </label>
            <label className="field">
              <span>Initial Deposit (USD)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={initialDeposit}
                onChange={(e) => setInitialDeposit(e.target.value)}
              />
            </label>
            <button type="submit" className="btn btn-primary">
              <PlusCircle size={16} />
              <span>Create Account</span>
            </button>
          </form>
        </section>

        <section className="card">
          <h2>Quick Deposit</h2>
          <form onSubmit={handleDeposit} className="form-stack">
            <label className="field">
              <span>Target Account</span>
              <select value={depositAccountId} onChange={(e) => setDepositAccountId(e.target.value)}>
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.accountNumber} ({acc.accountType}) — {formatCurrency(acc.balance)}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Amount (USD)</span>
              <input
                type="number"
                min="1"
                step="0.01"
                required
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
              />
            </label>
            <button type="submit" className="btn btn-outline" disabled={!depositAccountId}>
              <Wallet size={16} />
              <span>Deposit Funds</span>
            </button>
          </form>
        </section>
      </div>

      <section className="card">
        <h2>Your Accounts</h2>
        <table className="data-table">
          <thead>
            <tr>
              <th>Account Number</th>
              <th>Type</th>
              <th>Status</th>
              <th className="right">Balance</th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((acc) => (
              <tr key={acc.id}>
                <td className="mono">{acc.accountNumber}</td>
                <td className="cap">{acc.accountType}</td>
                <td><span className={`pill pill-${acc.status}`}>{acc.status}</span></td>
                <td className="right mono">{formatCurrency(acc.balance, acc.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
