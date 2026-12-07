import React, { useEffect, useState } from 'react';
import { supportApi } from '../services/supportApi';
import { AnalyticsSummary } from '../types/support';

interface AnalyticsDashboardProps {
  token: string;
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({ token }) => {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supportApi
      .getAnalyticsSummary(token)
      .then(setSummary)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load metrics.'));
  }, [token]);

  return (
    <section className="card">
      <h2>Operations Analytics</h2>
      {error && <div className="alert-error">{error}</div>}
      {summary ? (
        <div className="kpi-grid">
          <div className="kpi-tile">
            <span className="kpi-label">AI Resolution Rate</span>
            <strong>{summary.ai_resolution_rate_pct}%</strong>
          </div>
          <div className="kpi-tile">
            <span className="kpi-label">Cost / Resolved Ticket</span>
            <strong>${summary.cost_per_resolved_ticket_usd.toFixed(5)}</strong>
          </div>
          <div className="kpi-tile">
            <span className="kpi-label">Pending Refund Approvals</span>
            <strong>{summary.pending_refund_approvals}</strong>
          </div>
          <div className="kpi-tile">
            <span className="kpi-label">Open Human Handoffs</span>
            <strong>{summary.open_handoffs}</strong>
          </div>
          <div className="kpi-tile">
            <span className="kpi-label">Cache Hit Rate</span>
            <strong>{summary.cache_hit_rate_pct}%</strong>
          </div>
          <div className="kpi-tile">
            <span className="kpi-label">Blocked Security Events</span>
            <strong>{summary.blocked_security_events}</strong>
          </div>
        </div>
      ) : (
        <p className="muted">Loading metrics...</p>
      )}
    </section>
  );
};
