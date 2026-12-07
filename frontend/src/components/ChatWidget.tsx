import React, { useState } from 'react';
import { useChatSession } from '../hooks/useChatSession';

interface ChatWidgetProps {
  token: string;
}

export const ChatWidget: React.FC<ChatWidgetProps> = ({ token }) => {
  const { conversationId, messages, loading, error, send, resetSession } =
    useChatSession(token);
  const [draft, setDraft] = useState('');

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!draft.trim() || loading) return;
    const current = draft;
    setDraft('');
    await send(current);
  }

  return (
    <section className="card chat-widget" aria-label="Customer Support Chat">
      <header className="card-header">
        <div>
          <h2>Support Chat Widget</h2>
          <p className="muted">
            {conversationId ? `Conversation: ${conversationId}` : 'Start a new support session'}
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={resetSession}>
          New Chat
        </button>
      </header>

      <div className="chat-thread" role="log" aria-live="polite">
        {messages.length === 0 && (
          <p className="muted">
            Try asking: &ldquo;Where is my order ORD-1002?&rdquo;, &ldquo;I need a refund for
            ORD-1001&rdquo;, or &ldquo;How do I fix API 429 rate limits?&rdquo;
          </p>
        )}
        {messages.map((msg) => (
          <div key={msg.id} className={`bubble bubble-${msg.sender}`}>
            <p>{msg.text}</p>
            {msg.meta && <span className="bubble-meta">{msg.meta}</span>}
          </div>
        ))}
      </div>

      {error && (
        <div className="alert-error" role="alert">
          {error}
        </div>
      )}

      <form className="chat-form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Describe your order, refund, or technical issue..."
          maxLength={2000}
          disabled={loading}
          aria-label="Support message"
        />
        <button type="submit" className="btn-primary" disabled={loading || !draft.trim()}>
          {loading ? 'Sending...' : 'Send'}
        </button>
      </form>
    </section>
  );
};
