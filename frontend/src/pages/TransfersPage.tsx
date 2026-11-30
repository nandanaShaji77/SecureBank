import React, { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { apiRequest, formatCurrency } from '../api/client';
import type { Account, Transaction } from '../types';

export function TransfersPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [fromAccountId, setFromAccountId] = useState('');
  const [toAccountNumber, setToAccountNumber] = useState('SB1000000003');
  const [amount, setAmount] = useState('100');
  const [description, setDescription] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function loadData() {
    const [accRes, txRes] = await Promise.all([
      apiRequest<{ accounts: Account[] }>('/api/accounts'),
      apiRequest<{ transactions: Transaction[] }>('/api/transactions?limit=30'),
    ]);
    setAccounts(accRes.accounts);
    setTransactions(txRes.transactions);
    if (!fromAccountId && accRes.accounts.length > 0) {
      setFromAccountId(accRes.accounts[0].id);
    }
  }

  useEffect(() => {
    loadData().catch((err) => setError(err instanceof Error ? err.message : 'Failed to load transfers'));
  }, []);

  async function handleTransfer(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const res = await apiRequest<{ transaction: Transaction }>('/api/transactions/transfer', {
        method: 'POST',
        idempotencyKey: crypto.randomUUID(),
        body: JSON.stringify({
          fromAccountId,
          toAccountNumber,
          amount: Number(amount),
          description: description || 'Online transfer',
        }),
      });
      setMessage(
        `Transfer ${res.transaction.status.toUpperCase()} (${formatCurrency(res.transaction.amount)}) — Fraud score: ${res.transaction.fraudScore}`
      );
      setDescription('');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transfer failed');
    }
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Fund Transfers</h1>
          <p>ACID-compliant inter-account transfers protected by idempotency keys and real-time fraud scoring.</p>
        </div>
      </header>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <section className="card">
        <h2>New Transfer</h2>
        <form onSubmit={handleTransfer} className="form-grid">
          <label className="field">
            <span>From Account</span>
            <select value={fromAccountId} onChange={(e) => setFromAccountId(e.target.value)} required>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.accountNumber} ({acc.accountType}) — {formatCurrency(acc.balance)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Recipient Account Number</span>
            <input
              type="text"
              required
              value={toAccountNumber}
              onChange={(e) => setToAccountNumber(e.target.value)}
              placeholder="SB1000000003"
            />
          </label>
          <label className="field">
            <span>Amount (USD)</span>
            <input
              type="number"
              min="0.01"
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>
          <label className="field">
            <span>Memo / Description</span>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Invoice / Rent / Family"
            />
          </label>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={!fromAccountId}>
              <Send size={16} />
              <span>Execute Transfer</span>
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <h2>Transaction History</h2>
        <table className="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Type</th>
              <th>From</th>
              <th>To</th>
              <th>Description</th>
              <th>Fraud Score</th>
              <th>Status</th>
              <th className="right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((tx) => (
              <tr key={tx.id}>
                <td>{new Date(tx.createdAt).toLocaleString()}</td>
                <td className="cap">{tx.type}</td>
                <td className="mono">{tx.fromAccountNumber || '—'}</td>
                <td className="mono">{tx.toAccountNumber || '—'}</td>
                <td>{tx.description}</td>
                <td className="mono">{tx.fraudScore}</td>
                <td><span className={`pill pill-${tx.status}`}>{tx.status}</span></td>
                <td className="right mono">{formatCurrency(tx.amount, tx.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
