import {
  AnalyticsSummary,
  AuthSession,
  ChatTurnResponse,
  HandoffItem,
  RefundItem,
} from '../types/support';

const API_BASE_URL =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE_URL ||
  'http://localhost:8000';

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let detail = `Request failed with status ${response.status}`;
    try {
      const errBody = await response.json();
      if (errBody?.detail) {
        detail = String(errBody.detail);
      }
    } catch {
      // Keep default status error when body is non-JSON.
    }
    throw new Error(detail);
  }

  return (await response.json()) as T;
}

export const supportApi = {
  login(email: string, password: string): Promise<AuthSession> {
    return apiRequest<AuthSession>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  sendMessage(
    token: string,
    payload: { message: string; conversation_id?: string | null }
  ): Promise<ChatTurnResponse> {
    return apiRequest<ChatTurnResponse>(
      '/api/v1/chat',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  listApprovals(
    token: string,
    status = 'pending_approval'
  ): Promise<{ items: RefundItem[]; total: number }> {
    return apiRequest(`/api/v1/approvals?status=${encodeURIComponent(status)}`, {}, token);
  },

  decideRefund(
    token: string,
    refundId: string,
    decision: 'approve' | 'reject',
    notes: string
  ): Promise<RefundItem> {
    return apiRequest<RefundItem>(
      `/api/v1/approvals/${encodeURIComponent(refundId)}/decision`,
      { method: 'POST', body: JSON.stringify({ decision, notes }) },
      token
    );
  },

  listHandoffs(
    token: string,
    status = 'open'
  ): Promise<{ items: HandoffItem[]; total: number }> {
    return apiRequest(`/api/v1/handoffs?status=${encodeURIComponent(status)}`, {}, token);
  },

  resolveHandoff(
    token: string,
    handoffId: string,
    resolutionNotes: string
  ): Promise<HandoffItem> {
    return apiRequest<HandoffItem>(
      `/api/v1/handoffs/${encodeURIComponent(handoffId)}/resolve`,
      { method: 'POST', body: JSON.stringify({ resolution_notes: resolutionNotes }) },
      token
    );
  },

  getAnalyticsSummary(token: string): Promise<AnalyticsSummary> {
    return apiRequest<AnalyticsSummary>('/api/v1/analytics/summary', {}, token);
  },
};
