import { useEffect, useState } from 'react';
import { Check, ShieldAlert, X } from 'lucide-react';
import { apiRequest, formatCurrency } from '../api/client';
import type { AdminSummary, AdminUser, AuditLog, FraudAlert } from '../types';

export function AdminPage() {
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [alerts, setAlerts] = useState<FraudAlert[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadAll() {
    const [sumRes, usrRes, alertRes, auditRes] = await Promise.all([
      apiRequest<{ summary: AdminSummary }>('/api/admin/summary'),
      apiRequest<{ users: AdminUser[] }>('/api/admin/users'),
      apiRequest<{ alerts: FraudAlert[] }>('/api/fraud/alerts'),
      apiRequest<{ auditLogs: AuditLog[] }>('/api/admin/audit?limit=30'),
    ]);
    setSummary(sumRes.summary);
    setUsers(usrRes.users);
    setAlerts(alertRes.alerts);
    setAuditLogs(auditRes.auditLogs);
  }

  useEffect(() => {
    loadAll().catch((err) => setError(err instanceof Error ? err.message : 'Admin load failed'));
  }, []);

  async function reviewAlert(id: string, status: 'approved' | 'blocked') {
    setError('');
    setMessage('');
    try {
      await apiRequest(`/api/fraud/alerts/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setMessage(`Fraud alert marked ${status}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update alert');
    }
  }

  async function toggleUserActive(u: AdminUser) {
    setError('');
    setMessage('');
    try {
      await apiRequest(`/api/admin/users/${u.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !u.isActive }),
      });
      setMessage(`User ${u.email} ${u.isActive ? 'disabled' : 'enabled'}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user');
    }
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Administration &amp; Fraud Operations</h1>
          <p>Platform KPIs, fraud alert triage, user controls, and immutable audit logs.</p>
        </div>
      </header>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {summary && (
        <section className="kpi-grid">
          <div className="card kpi-card highlight">
            <div className="kpi-label">Platform Liquidity</div>
            <div className="kpi-value">{formatCurrency(summary.totalBalance)}</div>
            <div className="kpi-meta">{summary.accountsCount} accounts · {summary.usersCount} users</div>
          </div>
          <div className="card kpi-card">
            <div className="kpi-label">Transactions &amp; Payments</div>
            <div className="kpi-value">{summary.transactionsCount + summary.paymentsCount}</div>
            <div className="kpi-meta">{summary.transactionsCount} transfers · {summary.paymentsCount} payments</div>
          </div>
          <div className="card kpi-card">
            <div className="kpi-label">Open Fraud Alerts</div>
            <div className="kpi-value">{summary.openFraudAlerts}</div>
            <div className="kpi-meta">Requires compliance review</div>
          </div>
        </section>
      )}

      <section className="card">
        <div className="card-header">
          <h2><ShieldAlert size={18} /> Fraud Alerts Queue</h2>
        </div>
        {alerts.length === 0 ? (
          <p className="muted">No fraud alerts recorded.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Amount</th>
                <th>Score</th>
                <th>Reasons</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {alerts.map((a) => (
                <tr key={a.id}>
                  <td>{a.userEmail}</td>
                  <td className="mono">{formatCurrency(a.amount)}</td>
                  <td className="mono">{a.riskScore}/100</td>
                  <td>{Array.isArray(a.reasons) ? a.reasons.join(', ') : ''}</td>
                  <td><span className={`pill pill-${a.status}`}>{a.status}</span></td>
                  <td>
                    {a.status === 'open' ? (
                      <div className="btn-row">
                        <button type="button" className="btn btn-sm btn-primary" onClick={() => reviewAlert(a.id, 'approved')}>
                          <Check size={14} /> Approve
                        </button>
                        <button type="button" className="btn btn-sm btn-danger" onClick={() => reviewAlert(a.id, 'blocked')}>
                          <X size={14} /> Block
                        </button>
                      </div>
                    ) : (
                      <span className="muted">Reviewed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card">
        <h2>Users</h2>
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Accounts</th>
              <th>Total Balance</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.fullName}</td>
                <td>{u.email}</td>
                <td><span className="role-tag">{u.role}</span></td>
                <td>{u.accountCount}</td>
                <td className="mono">{formatCurrency(u.totalBalance)}</td>
                <td><span className={`pill pill-${u.isActive ? 'active' : 'frozen'}`}>{u.isActive ? 'active' : 'disabled'}</span></td>
                <td>
                  <button type="button" className="btn btn-sm btn-outline" onClick={() => toggleUserActive(u)}>
                    {u.isActive ? 'Disable' : 'Enable'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h2>Audit Trail</h2>
        <table className="data-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Actor</th>
              <th>Action</th>
              <th>Resource</th>
            </tr>
          </thead>
          <tbody>
            {auditLogs.map((log) => (
              <tr key={log.id}>
                <td>{new Date(log.createdAt).toLocaleString()}</td>
                <td>{log.actorEmail || 'system'}</td>
                <td className="mono">{log.action}</td>
                <td>{log.resourceType} {log.resourceId ? `(${log.resourceId.slice(0, 8)})` : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
