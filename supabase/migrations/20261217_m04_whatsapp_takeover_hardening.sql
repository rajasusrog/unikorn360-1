-- INBOX360 M04 — ADDITIVE CONVERSATION TAKEOVER & OPT-OUT HARDENING
-- Local unexecuted migration for production review prior to M05 deployment.
-- Preserves all historical receptionist_conversations, receptionist_messages, and RLS policies.

BEGIN;

ALTER TABLE public.receptionist_conversations
  ADD COLUMN IF NOT EXISTS human_takeover_active BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS human_takeover_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS human_takeover_by TEXT,
  ADD COLUMN IF NOT EXISTS opted_out BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS opted_out_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_receptionist_conversations_takeover
  ON public.receptionist_conversations (human_takeover_active)
  WHERE human_takeover_active = TRUE;

COMMIT;
