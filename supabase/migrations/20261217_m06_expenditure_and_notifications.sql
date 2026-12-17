-- INBOX360 M06 — ATOMIC AI EXPENDITURE CONTROLS & OPERATIONAL NOTIFICATIONS
-- Local unexecuted additive migration preserving all historical M00-M05 tables and RLS.

BEGIN;

-- 1. Single-row spend policy for Inbox360 internal operations
CREATE TABLE IF NOT EXISTS public.inbox360_ai_spend_policy (
  id TEXT PRIMARY KEY DEFAULT 'default' CHECK (id = 'default'),
  active_model TEXT NOT NULL DEFAULT 'gemini-3.5-flash-lite',
  daily_budget_paise INTEGER NOT NULL DEFAULT 5000 CHECK (daily_budget_paise BETWEEN 0 AND 10000000),
  monthly_budget_paise INTEGER NOT NULL DEFAULT 50000 CHECK (monthly_budget_paise BETWEEN 0 AND 100000000),
  daily_token_limit INTEGER NOT NULL DEFAULT 250000 CHECK (daily_token_limit BETWEEN 0 AND 50000000),
  ai_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.inbox360_ai_spend_policy (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;

-- 2. Daily atomic usage ledger (date keyed in IST by caller)
CREATE TABLE IF NOT EXISTS public.inbox360_ai_usage_daily (
  usage_date DATE PRIMARY KEY,
  request_count INTEGER NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  total_tokens BIGINT NOT NULL DEFAULT 0 CHECK (total_tokens >= 0),
  reserved_tokens BIGINT NOT NULL DEFAULT 0 CHECK (reserved_tokens >= 0),
  estimated_cost_paise BIGINT NOT NULL DEFAULT 0 CHECK (estimated_cost_paise >= 0),
  reserved_cost_paise BIGINT NOT NULL DEFAULT 0 CHECK (reserved_cost_paise >= 0),
  ambiguous_count INTEGER NOT NULL DEFAULT 0 CHECK (ambiguous_count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Idempotent per-request accounting events (prevents duplicate webhook charge)
CREATE TABLE IF NOT EXISTS public.inbox360_ai_usage_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_key TEXT NOT NULL UNIQUE,
  usage_date DATE NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('website', 'whatsapp')),
  conversation_id UUID REFERENCES public.receptionist_conversations(id) ON DELETE SET NULL,
  model TEXT NOT NULL,
  reserved_tokens BIGINT NOT NULL DEFAULT 0 CHECK (reserved_tokens >= 0),
  reserved_paise BIGINT NOT NULL DEFAULT 0 CHECK (reserved_paise >= 0),
  actual_tokens BIGINT NOT NULL DEFAULT 0 CHECK (actual_tokens >= 0),
  actual_paise BIGINT NOT NULL DEFAULT 0 CHECK (actual_paise >= 0),
  status TEXT NOT NULL CHECK (status IN ('reserved', 'reconciled', 'ambiguous', 'released')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Operational founder notifications (admin-only, deduplicated by event_key)
CREATE TABLE IF NOT EXISTS public.inbox360_operational_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_key TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL CHECK (
    category IN (
      'new_qualified_enquiry',
      'human_handover',
      'ai_failure',
      'whatsapp_dispatch_failure',
      'expenditure_limit_reached'
    )
  ),
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'critical')),
  conversation_id UUID REFERENCES public.receptionist_conversations(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  acknowledged BOOLEAN NOT NULL DEFAULT FALSE,
  acknowledged_by TEXT,
  acknowledged_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inbox360_notifications_created
  ON public.inbox360_operational_notifications (acknowledged, created_at DESC);

-- 5. Strict RLS: no anon or ordinary user access
ALTER TABLE public.inbox360_ai_spend_policy ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inbox360_ai_usage_daily ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inbox360_ai_usage_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inbox360_operational_notifications ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.inbox360_ai_spend_policy FROM anon, PUBLIC;
REVOKE ALL ON public.inbox360_ai_usage_daily FROM anon, PUBLIC;
REVOKE ALL ON public.inbox360_ai_usage_events FROM anon, PUBLIC;
REVOKE ALL ON public.inbox360_operational_notifications FROM anon, PUBLIC;

GRANT SELECT ON public.inbox360_ai_spend_policy TO authenticated;
GRANT SELECT ON public.inbox360_ai_usage_daily TO authenticated;
GRANT SELECT ON public.inbox360_ai_usage_events TO authenticated;
GRANT SELECT, UPDATE ON public.inbox360_operational_notifications TO authenticated;

CREATE POLICY "Admins can view AI spend policy"
  ON public.inbox360_ai_spend_policy FOR SELECT TO authenticated USING (is_creator_admin());

CREATE POLICY "Admins can view AI usage daily"
  ON public.inbox360_ai_usage_daily FOR SELECT TO authenticated USING (is_creator_admin());

CREATE POLICY "Admins can view AI usage events"
  ON public.inbox360_ai_usage_events FOR SELECT TO authenticated USING (is_creator_admin());

CREATE POLICY "Admins can view operational notifications"
  ON public.inbox360_operational_notifications FOR SELECT TO authenticated USING (is_creator_admin());

CREATE POLICY "Admins can acknowledge operational notifications"
  ON public.inbox360_operational_notifications FOR UPDATE TO authenticated
  USING (is_admin_or_superadmin()) WITH CHECK (is_admin_or_superadmin());

-- 6. Atomic Pre-Request Budget Reservation RPC (FOR UPDATE row lock prevents concurrent bypass)
CREATE OR REPLACE FUNCTION public.inbox360_reserve_ai_budget(
  p_usage_date DATE,
  p_event_key TEXT,
  p_channel TEXT,
  p_conversation_id UUID,
  p_model TEXT,
  p_estimated_tokens BIGINT,
  p_estimated_paise BIGINT
)
RETURNS TABLE (
  allowed BOOLEAN,
  deduped BOOLEAN,
  daily_tokens_used BIGINT,
  daily_token_limit INTEGER,
  daily_cost_paise BIGINT,
  daily_budget_paise INTEGER,
  monthly_cost_paise BIGINT,
  monthly_budget_paise INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_month_start DATE := date_trunc('month', p_usage_date)::date;
  v_policy RECORD;
  v_daily RECORD;
  v_monthly_cost BIGINT := 0;
  v_monthly_reserved BIGINT := 0;
  v_existing RECORD;
BEGIN
  SELECT * INTO v_policy FROM public.inbox360_ai_spend_policy WHERE id = 'default';
  IF NOT FOUND OR NOT v_policy.ai_enabled THEN
    RETURN QUERY SELECT FALSE, FALSE, 0::BIGINT, COALESCE(v_policy.daily_token_limit, 0),
                        0::BIGINT, COALESCE(v_policy.daily_budget_paise, 0),
                        0::BIGINT, COALESCE(v_policy.monthly_budget_paise, 0);
    RETURN;
  END IF;

  SELECT * INTO v_existing FROM public.inbox360_ai_usage_events WHERE event_key = p_event_key;
  IF FOUND THEN
    RETURN QUERY SELECT FALSE, TRUE, 0::BIGINT, v_policy.daily_token_limit,
                        0::BIGINT, v_policy.daily_budget_paise,
                        0::BIGINT, v_policy.monthly_budget_paise;
    RETURN;
  END IF;

  INSERT INTO public.inbox360_ai_usage_daily (usage_date)
  VALUES (p_usage_date)
  ON CONFLICT (usage_date) DO NOTHING;

  SELECT * INTO v_daily
  FROM public.inbox360_ai_usage_daily
  WHERE usage_date = p_usage_date
  FOR UPDATE;

  SELECT COALESCE(SUM(estimated_cost_paise), 0), COALESCE(SUM(reserved_cost_paise), 0)
  INTO v_monthly_cost, v_monthly_reserved
  FROM public.inbox360_ai_usage_daily
  WHERE usage_date >= v_month_start AND usage_date <= p_usage_date;

  IF (v_daily.total_tokens + v_daily.reserved_tokens + GREATEST(0, p_estimated_tokens)) > v_policy.daily_token_limit
     OR (v_daily.estimated_cost_paise + v_daily.reserved_cost_paise + GREATEST(0, p_estimated_paise)) > v_policy.daily_budget_paise
     OR (v_monthly_cost + v_monthly_reserved + GREATEST(0, p_estimated_paise)) > v_policy.monthly_budget_paise THEN
    RETURN QUERY SELECT FALSE, FALSE,
                        v_daily.total_tokens + v_daily.reserved_tokens, v_policy.daily_token_limit,
                        v_daily.estimated_cost_paise + v_daily.reserved_cost_paise, v_policy.daily_budget_paise,
                        v_monthly_cost + v_monthly_reserved, v_policy.monthly_budget_paise;
    RETURN;
  END IF;

  UPDATE public.inbox360_ai_usage_daily
  SET reserved_tokens = reserved_tokens + GREATEST(0, p_estimated_tokens),
      reserved_cost_paise = reserved_cost_paise + GREATEST(0, p_estimated_paise),
      updated_at = NOW()
  WHERE usage_date = p_usage_date;

  INSERT INTO public.inbox360_ai_usage_events (
    event_key, usage_date, channel, conversation_id, model, reserved_tokens, reserved_paise, status
  ) VALUES (
    p_event_key, p_usage_date, p_channel, p_conversation_id, p_model,
    GREATEST(0, p_estimated_tokens), GREATEST(0, p_estimated_paise), 'reserved'
  );

  RETURN QUERY SELECT TRUE, FALSE,
                      v_daily.total_tokens + v_daily.reserved_tokens + GREATEST(0, p_estimated_tokens),
                      v_policy.daily_token_limit,
                      v_daily.estimated_cost_paise + v_daily.reserved_cost_paise + GREATEST(0, p_estimated_paise),
                      v_policy.daily_budget_paise,
                      v_monthly_cost + v_monthly_reserved + GREATEST(0, p_estimated_paise),
                      v_policy.monthly_budget_paise;
END;
$$;

-- 7. Atomic Post-Request Reconciliation RPC (commits conservative cost on ambiguous outcomes)
CREATE OR REPLACE FUNCTION public.inbox360_reconcile_ai_usage(
  p_usage_date DATE,
  p_event_key TEXT,
  p_reserved_tokens BIGINT,
  p_reserved_paise BIGINT,
  p_actual_tokens BIGINT,
  p_actual_paise BIGINT,
  p_is_ambiguous BOOLEAN DEFAULT FALSE
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_commit_tokens BIGINT := CASE WHEN p_is_ambiguous THEN GREATEST(p_actual_tokens, p_reserved_tokens) ELSE GREATEST(0, p_actual_tokens) END;
  v_commit_paise BIGINT := CASE WHEN p_is_ambiguous THEN GREATEST(p_actual_paise, p_reserved_paise) ELSE GREATEST(0, p_actual_paise) END;
BEGIN
  UPDATE public.inbox360_ai_usage_daily
  SET request_count = request_count + 1,
      reserved_tokens = GREATEST(0, reserved_tokens - GREATEST(0, p_reserved_tokens)),
      reserved_cost_paise = GREATEST(0, reserved_cost_paise - GREATEST(0, p_reserved_paise)),
      total_tokens = total_tokens + v_commit_tokens,
      estimated_cost_paise = estimated_cost_paise + v_commit_paise,
      ambiguous_count = ambiguous_count + CASE WHEN p_is_ambiguous THEN 1 ELSE 0 END,
      updated_at = NOW()
  WHERE usage_date = p_usage_date;

  UPDATE public.inbox360_ai_usage_events
  SET actual_tokens = v_commit_tokens,
      actual_paise = v_commit_paise,
      status = CASE WHEN p_is_ambiguous THEN 'ambiguous' ELSE 'reconciled' END,
      updated_at = NOW()
  WHERE event_key = p_event_key;
END;
$$;

REVOKE ALL ON FUNCTION public.inbox360_reserve_ai_budget(DATE, TEXT, TEXT, UUID, TEXT, BIGINT, BIGINT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.inbox360_reconcile_ai_usage(DATE, TEXT, BIGINT, BIGINT, BIGINT, BIGINT, BOOLEAN) FROM PUBLIC, anon, authenticated;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    GRANT EXECUTE ON FUNCTION public.inbox360_reserve_ai_budget(DATE, TEXT, TEXT, UUID, TEXT, BIGINT, BIGINT) TO service_role;
    GRANT EXECUTE ON FUNCTION public.inbox360_reconcile_ai_usage(DATE, TEXT, BIGINT, BIGINT, BIGINT, BIGINT, BOOLEAN) TO service_role;
  END IF;
END $$;

COMMIT;
