-- REVENUE360 — Step 07 (PREPARED ONLY — DO NOT EXECUTE WITHOUT FOUNDER APPROVAL)
-- Adds trusted commercial classification (`record_kind`) and versioned non-PII
-- campaign attribution (`attribution`) to public.receptionist_enquiries.
--
-- Safety properties:
--  1. Strictly additive; preserves all existing columns, constraints, indexes, triggers, and EVISION360 migrations.
--  2. Default `record_kind = 'unclassified'` ensures neither historical nor new public enquiries
--     are automatically counted as genuine commercial opportunities.
--  3. Zero breaking impact on existing writers (external INB-* worker or PR #17-#20 code) that omit both columns.
--  4. Public `POST /api/receptionist/enquiry` MUST NEVER accept `record_kind` from clients.
--     Only authenticated `is_admin_or_superadmin()` roles may classify records via the Admin API.

BEGIN;

ALTER TABLE public.receptionist_enquiries
  ADD COLUMN IF NOT EXISTS record_kind TEXT NOT NULL DEFAULT 'unclassified'
    CHECK (
      record_kind IN (
        'unclassified',
        'commercial',
        'internal_qa',
        'demo',
        'spam',
        'non_commercial'
      )
    );

ALTER TABLE public.receptionist_enquiries
  ADD COLUMN IF NOT EXISTS attribution JSONB
    CHECK (
      attribution IS NULL OR (
        jsonb_typeof(attribution) = 'object' AND
        pg_column_size(attribution) <= 2048
      )
    );

-- Composite index justifies future Admin classification filtering + chronological triage.
CREATE INDEX IF NOT EXISTS idx_receptionist_enquiries_record_kind
  ON public.receptionist_enquiries (record_kind, created_at DESC);

COMMIT;

-- SEPARATE REVIEWABLE DATA-CLASSIFICATION OPERATION (DO NOT RUN AUTOMATICALLY):
-- Only the 3 explicitly founder-verified internal QA enquiries are approved for classification.
-- The other 5 historical rows MUST remain `unclassified` until independently verified.
--
-- UPDATE public.receptionist_enquiries
-- SET record_kind = 'internal_qa', updated_at = NOW()
-- WHERE reference_code IN ('U360-REC-8DE1F8', 'U360-REC-A08BFE', 'U360-REC-EE63F2');
--
-- APPLICATION ROLLBACK (DATA-PRESERVING):
-- Roll back the Cloudflare Pages deployment ONLY. Leave `record_kind`, `attribution`,
-- and `idx_receptionist_enquiries_record_kind` in place so collected data is preserved.
--
-- DESTRUCTIVE SCHEMA REMOVAL (SEPARATE AUTHORISATION + VERIFIED BACKUP REQUIRED):
-- Do NOT execute as a routine rollback; dropping populated columns destroys data.
-- DROP INDEX IF EXISTS public.idx_receptionist_enquiries_record_kind;
-- ALTER TABLE public.receptionist_enquiries DROP COLUMN IF EXISTS attribution;
-- ALTER TABLE public.receptionist_enquiries DROP COLUMN IF EXISTS record_kind;
