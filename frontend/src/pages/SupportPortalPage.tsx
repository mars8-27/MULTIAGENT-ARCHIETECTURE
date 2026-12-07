import React, { useState } from 'react';
import { AnalyticsDashboard } from '../components/AnalyticsDashboard';
import { ApprovalQueue } from '../components/ApprovalQueue';
import { ChatWidget } from '../components/ChatWidget';
import { HandoffInbox } from '../components/HandoffInbox';
import { supportApi } from '../services/supportApi';
import { AuthSession } from '../types/support';

export const SupportPortalPage: React.FC = () => {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const auth = await supportApi.login(email.trim(), password);
      setSession(auth);
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setLoading(false);
    }
  }

  if (!session) {
    return (
      <main className="page-container">
        <form className="card login-card" onSubmit={handleLogin}>
          <h1>Multi-Agent Support Console</h1>
          <p className="muted">Sign in with your customer, approver, agent, or admin account.</p>
          {error && <div className="alert-error">{error}</div>}
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
            />
          </label>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="page-container">
      <header className="top-bar">
        <div>
          <h1>Multi-Agent Support System</h1>
          <span className="muted">
            Signed in as {session.full_name} ({session.role})
          </span>
        </div>
        <button type="button" className="btn-secondary" onClick={() => setSession(null)}>
          Sign Out
        </button>
      </header>

      <div className="portal-grid">
        <ChatWidget token={session.access_token} />
        {(session.role === 'refund_approver' || session.role === 'admin') && (
          <ApprovalQueue token={session.access_token} />
        )}
        {(session.role === 'support_agent' || session.role === 'admin') && (
          <HandoffInbox token={session.access_token} />
        )}
        {session.role !== 'customer' && <AnalyticsDashboard token={session.access_token} />}
      </div>
    </main>
  );
};
