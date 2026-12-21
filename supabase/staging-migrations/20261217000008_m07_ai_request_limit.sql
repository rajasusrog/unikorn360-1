-- INBOX360 M07 — ATOMIC REQUEST-COUNT LIMIT SAFEGUARD
-- Adds daily_request_limit & reserved_request_count so initial controlled AI testing
-- enforces a hard atomic cap (e.g. max 3 billable requests) alongside INR and token caps.

BEGIN;

ALTER TABLE public.inbox360_ai_spend_policy
  ADD COLUMN IF NOT EXISTS daily_request_limit INTEGER NOT NULL DEFAULT 0 CHECK (daily_request_limit >= 0);

ALTER TABLE public.inbox360_ai_usage_daily
  ADD COLUMN IF NOT EXISTS reserved_request_count INTEGER NOT NULL DEFAULT 0 CHECK (reserved_request_count >= 0);

DROP FUNCTION IF EXISTS public.inbox360_reserve_ai_budget(DATE, TEXT, TEXT, UUID, TEXT, BIGINT, BIGINT);

CREATE FUNCTION public.inbox360_reserve_ai_budget(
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
  monthly_budget_paise INTEGER,
  daily_requests_used INTEGER,
  daily_request_limit INTEGER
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
                        0::BIGINT, COALESCE(v_policy.monthly_budget_paise, 0),
                        0, COALESCE(v_policy.daily_request_limit, 0);
    RETURN;
  END IF;

  SELECT * INTO v_existing FROM public.inbox360_ai_usage_events WHERE event_key = p_event_key;
  IF FOUND THEN
    RETURN QUERY SELECT FALSE, TRUE, 0::BIGINT, v_policy.daily_token_limit,
                        0::BIGINT, v_policy.daily_budget_paise,
                        0::BIGINT, v_policy.monthly_budget_paise,
                        0, v_policy.daily_request_limit;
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

  IF (v_policy.daily_request_limit > 0 AND (v_daily.request_count + v_daily.reserved_request_count + 1) > v_policy.daily_request_limit)
     OR (v_daily.total_tokens + v_daily.reserved_tokens + GREATEST(0, p_estimated_tokens)) > v_policy.daily_token_limit
     OR (v_daily.estimated_cost_paise + v_daily.reserved_cost_paise + GREATEST(0, p_estimated_paise)) > v_policy.daily_budget_paise
     OR (v_monthly_cost + v_monthly_reserved + GREATEST(0, p_estimated_paise)) > v_policy.monthly_budget_paise THEN
    RETURN QUERY SELECT FALSE, FALSE,
                        v_daily.total_tokens + v_daily.reserved_tokens, v_policy.daily_token_limit,
                        v_daily.estimated_cost_paise + v_daily.reserved_cost_paise, v_policy.daily_budget_paise,
                        v_monthly_cost + v_monthly_reserved, v_policy.monthly_budget_paise,
                        v_daily.request_count + v_daily.reserved_request_count, v_policy.daily_request_limit;
    RETURN;
  END IF;

  UPDATE public.inbox360_ai_usage_daily
  SET reserved_request_count = reserved_request_count + 1,
      reserved_tokens = reserved_tokens + GREATEST(0, p_estimated_tokens),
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
                      v_policy.monthly_budget_paise,
                      v_daily.request_count + v_daily.reserved_request_count + 1,
                      v_policy.daily_request_limit;
END;
$$;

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
  SET reserved_request_count = GREATEST(0, reserved_request_count - 1),
      request_count = request_count + 1,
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
