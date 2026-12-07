export type UserRole = 'customer' | 'support_agent' | 'refund_approver' | 'admin';

export interface AuthSession {
  access_token: string;
  user_id: string;
  email: string;
  full_name: string;
  role: UserRole;
}

export interface ChatTurnResponse {
  conversation_id: string;
  trace_id: string;
  intent: string;
  agent_name: string;
  status: string;
  reply: string;
  requires_human_approval: boolean;
  refund_id?: string | null;
  handoff_id?: string | null;
  checkpoint_step: number;
}

export interface ChatMessageItem {
  id: string;
  sender: 'customer' | 'assistant';
  text: string;
  meta?: string;
}

export interface RefundItem {
  id: string;
  order_id: string;
  customer_id: string;
  amount_cents: number;
  reason: string;
  status: string;
  idempotency_key: string;
  policy_check_passed: boolean;
  policy_notes?: string | null;
  payment_reference?: string | null;
  approved_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface HandoffItem {
  id: string;
  conversation_id: string;
  customer_id: string;
  reason: string;
  priority: 'normal' | 'high' | 'urgent';
  summary: string;
  status: 'open' | 'assigned' | 'resolved';
  assigned_agent_id?: string | null;
  resolution_notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface AnalyticsSummary {
  total_conversations: number;
  ai_resolved_conversations: number;
  handed_off_conversations: number;
  awaiting_approval_conversations: number;
  ai_resolution_rate_pct: number;
  pending_refund_approvals: number;
  open_handoffs: number;
  total_cost_usd: number;
  cost_per_resolved_ticket_usd: number;
  avg_span_latency_ms: number;
  cache_hit_rate_pct: number;
  blocked_security_events: number;
}
