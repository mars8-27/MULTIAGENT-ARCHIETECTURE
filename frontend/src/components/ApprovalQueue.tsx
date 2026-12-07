import React, { useEffect, useState } from 'react';
import { supportApi } from '../services/supportApi';
import { RefundItem } from '../types/support';

interface ApprovalQueueProps {
  token: string;
}

export const ApprovalQueue: React.FC<ApprovalQueueProps> = ({ token }) => {
  const [items, setItems] = useState<RefundItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const data = await supportApi.listApprovals(token, 'pending_approval');
      setItems(data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load approvals.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, [token]);

  async function handleDecision(refundId: string, decision: 'approve' | 'reject') {
    setError(null);
    try {
      await supportApi.decideRefund(
        token,
        refundId,
        decision,
        decision === 'approve' ? 'Verified and approved in console' : 'Rejected by reviewer'
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit decision.');
    }
  }

  return (
    <section className="card">
      <header className="card-header">
        <h2>Human Refund Approval Gate</h2>
        <button type="button" className="btn-secondary" onClick={refresh} disabled={loading}>
          Refresh
        </button>
      </header>
      {error && <div className="alert-error">{error}</div>}
      {items.length === 0 ? (
        <p className="muted">No pending refund requests.</p>
      ) : (
        <ul className="queue-list">
          {items.map((ref) => (
            <li key={ref.id} className="queue-item">
              <div>
                <strong>
                  {ref.order_id} · ${(ref.amount_cents / 100).toFixed(2)}
                </strong>
                <p>{ref.reason}</p>
                <span className="muted">
                  ID: {ref.id} · Policy: {ref.policy_notes}
                </span>
              </div>
              <div className="action-row">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => handleDecision(ref.id, 'approve')}
                >
                  Approve
                </button>
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => handleDecision(ref.id, 'reject')}
                >
                  Reject
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
