import React, { useEffect, useState } from 'react';
import { supportApi } from '../services/supportApi';
import { HandoffItem } from '../types/support';

interface HandoffInboxProps {
  token: string;
}

export const HandoffInbox: React.FC<HandoffInboxProps> = ({ token }) => {
  const [items, setItems] = useState<HandoffItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    setError(null);
    try {
      const data = await supportApi.listHandoffs(token, 'open');
      setItems(data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load handoffs.');
    }
  }

  useEffect(() => {
    void refresh();
  }, [token]);

  async function handleResolve(handoffId: string) {
    try {
      await supportApi.resolveHandoff(
        token,
        handoffId,
        'Resolved by human support specialist via handoff inbox.'
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to resolve handoff.');
    }
  }

  return (
    <section className="card">
      <header className="card-header">
        <h2>Human Handoff Inbox</h2>
        <button type="button" className="btn-secondary" onClick={refresh}>
          Refresh
        </button>
      </header>
      {error && <div className="alert-error">{error}</div>}
      {items.length === 0 ? (
        <p className="muted">No open escalations in the inbox.</p>
      ) : (
        <ul className="queue-list">
          {items.map((item) => (
            <li key={item.id} className="queue-item">
              <div>
                <strong>
                  [{item.priority.toUpperCase()}] {item.reason}
                </strong>
                <p>{item.summary}</p>
                <span className="muted">
                  Handoff: {item.id} · Conversation: {item.conversation_id}
                </span>
              </div>
              <button
                type="button"
                className="btn-primary"
                onClick={() => handleResolve(item.id)}
              >
                Mark Resolved
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
