import { useState } from 'react';
import { supportApi } from '../services/supportApi';
import { ChatMessageItem } from '../types/support';

export function useChatSession(token: string | null) {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || !token) return;

    setError(null);
    setLoading(true);
    const userMsg: ChatMessageItem = {
      id: `local-${Date.now()}`,
      sender: 'customer',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const response = await supportApi.sendMessage(token, {
        message: trimmed,
        conversation_id: conversationId,
      });
      setConversationId(response.conversation_id);
      setMessages((prev) => [
        ...prev,
        {
          id: response.trace_id,
          sender: 'assistant',
          text: response.reply,
          meta: `${response.agent_name} · ${response.intent} · step ${response.checkpoint_step}`,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setLoading(false);
    }
  }

  function resetSession() {
    setConversationId(null);
    setMessages([]);
    setError(null);
  }

  return { conversationId, messages, loading, error, send, resetSession };
}
