import React, { useEffect, useState } from 'react';
import { CreditCard } from 'lucide-react';
import { apiRequest, formatCurrency } from '../api/client';
import type { Account, Payment } from '../types';

export function PaymentsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [accountId, setAccountId] = useState('');
  const [billerName, setBillerName] = useState('City Power & Electric');
  const [billerReference, setBillerReference] = useState('INV-2026-8841');
  const [amount, setAmount] = useState('145.50');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function loadData() {
    const [accRes, payRes] = await Promise.all([
      apiRequest<{ accounts: Account[] }>('/api/accounts'),
      apiRequest<{ payments: Payment[] }>('/api/payments'),
    ]);
    setAccounts(accRes.accounts);
    setPayments(payRes.payments);
    if (!accountId && accRes.accounts.length > 0) {
      setAccountId(accRes.accounts[0].id);
    }
  }

  useEffect(() => {
    loadData().catch((err) => setError(err instanceof Error ? err.message : 'Failed to load payments'));
  }, []);

  async function handlePayment(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const res = await apiRequest<{ payment: Payment }>('/api/payments', {
        method: 'POST',
        idempotencyKey: crypto.randomUUID(),
        body: JSON.stringify({
          accountId,
          billerName,
          billerReference,
          amount: Number(amount),
        }),
      });
      setMessage(`Payment to ${res.payment.billerName} recorded (${res.payment.status}).`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed');
    }
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Bill &amp; Merchant Payments</h1>
          <p>Idempotent payment processing with automated fraud evaluation.</p>
        </div>
      </header>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <section className="card">
        <h2>Make a Payment</h2>
        <form onSubmit={handlePayment} className="form-grid">
          <label className="field">
            <span>Pay From Account</span>
            <select value={accountId} onChange={(e) => setAccountId(e.target.value)} required>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.accountNumber} — {formatCurrency(acc.balance)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Biller / Merchant</span>
            <input
              type="text"
              required
              value={billerName}
              onChange={(e) => setBillerName(e.target.value)}
            />
          </label>
          <label className="field">
            <span>Reference / Invoice ID</span>
            <input
              type="text"
              required
              value={billerReference}
              onChange={(e) => setBillerReference(e.target.value)}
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
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={!accountId}>
              <CreditCard size={16} />
              <span>Submit Payment</span>
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <h2>Payment History</h2>
        <table className="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Account</th>
              <th>Biller</th>
              <th>Reference</th>
              <th>Status</th>
              <th className="right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p.id}>
                <td>{new Date(p.createdAt).toLocaleString()}</td>
                <td className="mono">{p.accountNumber || p.accountId}</td>
                <td>{p.billerName}</td>
                <td className="mono">{p.billerReference}</td>
                <td><span className={`pill pill-${p.status}`}>{p.status}</span></td>
                <td className="right mono">{formatCurrency(p.amount, p.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
