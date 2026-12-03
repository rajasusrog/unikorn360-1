-- ============================================================================
-- UNIKORN360 — SEARCH & BRAND INTELLIGENCE COMMAND CENTRE (v1.0)
-- Migration: 20261202_search_brand_intelligence.sql
--
-- IMPORTANT:
-- Review this SQL migration carefully before applying to production Supabase.
-- Do NOT auto-apply without explicit database administrator authorization.
-- All tables enforce strict Row Level Security (RLS) restricting access to
-- authenticated UNIKORN360 admin roles (superadmin / admin) and service_role.
-- Stored OAuth tokens / credentials in search_integrations are AES-256-GCM
-- encrypted server-side and must NEVER be exposed through public APIs.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Helper predicates leveraging existing public.admin_users table
CREATE OR REPLACE FUNCTION public.is_search_intel_reader()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users au
    WHERE au.user_id = auth.uid()
      AND au.role IN ('superadmin', 'admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_search_intel_superadmin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users au
    WHERE au.user_id = auth.uid()
      AND au.role = 'superadmin'
  );
$$;

-- 1. search_integrations (encrypted token vault & connector status)
CREATE TABLE IF NOT EXISTS public.search_integrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL UNIQUE CHECK (provider IN (
    'google_search_console',
    'bing_webmaster',
    'cloudflare_analytics',
    'google_analytics_4'
  )),
  connection_state text NOT NULL DEFAULT 'unconfigured' CHECK (connection_state IN (
    'connected', 'unconfigured', 'error', 'expired'
  )),
  property_or_site text,
  scopes text[] NOT NULL DEFAULT '{}',
  encrypted_credentials text, -- AES-256-GCM ciphertext (never plaintext, never returned to client)
  token_expires_at timestamptz,
  last_successful_sync_at timestamptz,
  last_attempted_sync_at timestamptz,
  last_error text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. search_analytics_daily (cached daily totals from GSC / Bing / GA4)
CREATE TABLE IF NOT EXISTS public.search_analytics_daily (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  integration_id uuid REFERENCES public.search_integrations(id) ON DELETE SET NULL,
  provider text NOT NULL CHECK (provider IN ('google', 'bing', 'ga4')),
  metric_date date NOT NULL,
  clicks bigint NOT NULL DEFAULT 0,
  impressions bigint NOT NULL DEFAULT 0,
  ctr numeric(8, 6) NOT NULL DEFAULT 0,
  avg_position numeric(8, 3) NOT NULL DEFAULT 0,
  sessions bigint,
  conversions bigint,
  source_identifier text NOT NULL,
  synced_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, metric_date, source_identifier)
);
CREATE INDEX IF NOT EXISTS idx_search_analytics_daily_date
  ON public.search_analytics_daily (provider, metric_date DESC);

-- 3. search_query_metrics (cached search query performance)
CREATE TABLE IF NOT EXISTS public.search_query_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL CHECK (provider IN ('google', 'bing')),
  period_start date NOT NULL,
  period_end date NOT NULL,
  query_text text NOT NULL,
  clicks bigint NOT NULL DEFAULT 0,
  impressions bigint NOT NULL DEFAULT 0,
  ctr numeric(8, 6) NOT NULL DEFAULT 0,
  avg_position numeric(8, 3) NOT NULL DEFAULT 0,
  is_branded boolean NOT NULL DEFAULT false,
  matched_rule_label text,
  source_identifier text NOT NULL,
  synced_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, period_start, period_end, query_text)
);
CREATE INDEX IF NOT EXISTS idx_search_query_metrics_period
  ON public.search_query_metrics (provider, period_start DESC, clicks DESC);

-- 4. search_page_metrics (cached landing page performance)
CREATE TABLE IF NOT EXISTS public.search_page_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL CHECK (provider IN ('google', 'bing', 'ga4')),
  period_start date NOT NULL,
  period_end date NOT NULL,
  page_url text NOT NULL,
  page_path text NOT NULL,
  clicks bigint NOT NULL DEFAULT 0,
  impressions bigint NOT NULL DEFAULT 0,
  ctr numeric(8, 6) NOT NULL DEFAULT 0,
  avg_position numeric(8, 3) NOT NULL DEFAULT 0,
  sessions bigint,
  conversions bigint,
  source_identifier text NOT NULL,
  synced_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, period_start, period_end, page_url)
);
CREATE INDEX IF NOT EXISTS idx_search_page_metrics_period
  ON public.search_page_metrics (provider, period_start DESC, clicks DESC);

-- 5. indexing_inspections (live Google URL Inspection API results)
CREATE TABLE IF NOT EXISTS public.indexing_inspections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inspected_url text NOT NULL,
  provider text NOT NULL DEFAULT 'google_search_console',
  verdict text NOT NULL,
  coverage_state text NOT NULL,
  indexing_state text,
  robots_txt_state text,
  page_fetch_state text,
  last_crawl_time timestamptz,
  crawled_as text,
  google_canonical text,
  user_canonical text,
  referring_urls jsonb NOT NULL DEFAULT '[]'::jsonb,
  inspection_result_link text,
  raw_error text,
  inspected_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  inspected_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_indexing_inspections_url_time
  ON public.indexing_inspections (inspected_url, inspected_at DESC);

-- 6. seo_audit_results (technical sitemap crawl results)
CREATE TABLE IF NOT EXISTS public.seo_audit_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id text NOT NULL,
  page_url text NOT NULL,
  http_status integer NOT NULL,
  redirect_chain_length integer NOT NULL DEFAULT 0,
  canonical_url text,
  canonical_matches boolean NOT NULL DEFAULT false,
  meta_title text,
  meta_description text,
  h1_count integer NOT NULL DEFAULT 0,
  h1_text text,
  robots_meta text,
  has_structured_data boolean NOT NULL DEFAULT false,
  structured_data_types text[] NOT NULL DEFAULT '{}',
  internal_link_count integer NOT NULL DEFAULT 0,
  images_missing_alt integer NOT NULL DEFAULT 0,
  issues_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  audited_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  audited_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_seo_audit_results_run
  ON public.seo_audit_results (run_id, audited_at DESC);

-- 7. brand_keywords (configurable branded query regex & alias rules)
CREATE TABLE IF NOT EXISTS public.brand_keywords (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pattern text NOT NULL,
  match_type text NOT NULL CHECK (match_type IN ('exact', 'contains', 'regex')),
  group_name text NOT NULL DEFAULT 'Core Brand',
  is_active boolean NOT NULL DEFAULT true,
  notes text NOT NULL DEFAULT '',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (pattern, match_type)
);

-- 8. brand_mentions (manual brand reputation & AI citation evidence log)
CREATE TABLE IF NOT EXISTS public.brand_mentions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_kind text NOT NULL DEFAULT 'brand_mention' CHECK (record_kind IN ('brand_mention', 'ai_citation')),
  category text NOT NULL,
  title text NOT NULL,
  platform text NOT NULL,
  evidence_url text NOT NULL,
  observed_date date NOT NULL,
  verification_status text NOT NULL DEFAULT 'verified_with_evidence',
  brand_mentioned boolean DEFAULT true,
  notes text NOT NULL DEFAULT '',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_brand_mentions_kind_date
  ON public.brand_mentions (record_kind, observed_date DESC);

-- 9. ai_crawler_events (Cloudflare / edge observed crawler telemetry)
CREATE TABLE IF NOT EXISTS public.ai_crawler_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  crawler_name text NOT NULL,
  category text NOT NULL CHECK (category IN (
    'ai_search', 'ai_user_retrieval', 'ai_training',
    'traditional_search', 'social_preview', 'unknown_bot'
  )),
  user_agent text NOT NULL,
  identification_method text NOT NULL DEFAULT 'cloudflare_waf_log',
  requested_url text NOT NULL,
  request_count bigint NOT NULL DEFAULT 1,
  status_code integer,
  action text NOT NULL CHECK (action IN ('allowed', 'blocked', 'challenged', 'logged')),
  source_identifier text NOT NULL,
  observed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ai_crawler_events_observed
  ON public.ai_crawler_events (category, observed_at DESC);

-- 10. security_metrics (cached Cloudflare GraphQL zone telemetry)
CREATE TABLE IF NOT EXISTS public.security_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_date date NOT NULL,
  zone_id text NOT NULL,
  total_requests bigint NOT NULL DEFAULT 0,
  unique_visitors bigint,
  cached_requests bigint NOT NULL DEFAULT 0,
  origin_requests bigint NOT NULL DEFAULT 0,
  bandwidth_bytes bigint NOT NULL DEFAULT 0,
  waf_events bigint NOT NULL DEFAULT 0,
  blocked_requests bigint NOT NULL DEFAULT 0,
  challenged_requests bigint NOT NULL DEFAULT 0,
  http_4xx_count bigint NOT NULL DEFAULT 0,
  http_5xx_count bigint NOT NULL DEFAULT 0,
  source_identifier text NOT NULL,
  synced_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (zone_id, metric_date)
);
CREATE INDEX IF NOT EXISTS idx_security_metrics_date
  ON public.security_metrics (metric_date DESC);

-- 11. content_opportunities (persisted evidence-backed SEO opportunities)
CREATE TABLE IF NOT EXISTS public.content_opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_url text NOT NULL,
  category text NOT NULL CHECK (category IN (
    'high_impressions_low_ctr',
    'position_8_to_20',
    'declining_performance',
    'low_impressions',
    'high_traffic_low_conversions'
  )),
  priority text NOT NULL CHECK (priority IN ('high', 'medium', 'low')),
  summary text NOT NULL,
  evidence text NOT NULL,
  recommended_action text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'dismissed')),
  computed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (page_url, category)
);

-- 12. integration_sync_logs (audit log of synchronization runs)
CREATE TABLE IF NOT EXISTS public.integration_sync_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL,
  status text NOT NULL CHECK (status IN ('success', 'partial', 'failed', 'skipped_unconfigured')),
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz NOT NULL DEFAULT now(),
  records_synced integer NOT NULL DEFAULT 0,
  message text NOT NULL DEFAULT '',
  triggered_by text NOT NULL DEFAULT 'system'
);
CREATE INDEX IF NOT EXISTS idx_integration_sync_logs_started
  ON public.integration_sync_logs (started_at DESC);

-- 13. admin_dashboard_settings (alert thresholds & crawl intervals; superadmin-writable)
CREATE TABLE IF NOT EXISTS public.admin_dashboard_settings (
  setting_key text PRIMARY KEY,
  setting_value jsonb NOT NULL DEFAULT '{}'::jsonb,
  retention_days integer NOT NULL DEFAULT 365,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) — STRICT ADMIN-ONLY ISOLATION
-- ============================================================================
ALTER TABLE public.search_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_analytics_daily ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_query_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_page_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.indexing_inspections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seo_audit_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_keywords ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_mentions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_crawler_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_sync_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_dashboard_settings ENABLE ROW LEVEL SECURITY;

-- search_integrations: strictly superadmin only (never readable directly by anon or evaluator)
DROP POLICY IF EXISTS search_integrations_superadmin_all ON public.search_integrations;
CREATE POLICY search_integrations_superadmin_all
  ON public.search_integrations
  FOR ALL
  USING (public.is_search_intel_superadmin())
  WITH CHECK (public.is_search_intel_superadmin());

-- Read/sync tables: superadmin + admin can read; mutations controlled via server-side RBAC
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'search_analytics_daily',
    'search_query_metrics',
    'search_page_metrics',
    'indexing_inspections',
    'seo_audit_results',
    'brand_mentions',
    'ai_crawler_events',
    'security_metrics',
    'content_opportunities',
    'integration_sync_logs'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I_admin_select ON public.%I', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY %I_admin_select ON public.%I FOR SELECT USING (public.is_search_intel_reader())',
      tbl, tbl
    );
    EXECUTE format('DROP POLICY IF EXISTS %I_admin_write ON public.%I', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY %I_admin_write ON public.%I FOR ALL USING (public.is_search_intel_reader()) WITH CHECK (public.is_search_intel_reader())',
      tbl, tbl
    );
  END LOOP;
END $$;

-- brand_keywords & admin_dashboard_settings: superadmin+admin read, superadmin-only write
DROP POLICY IF EXISTS brand_keywords_reader_select ON public.brand_keywords;
CREATE POLICY brand_keywords_reader_select
  ON public.brand_keywords FOR SELECT
  USING (public.is_search_intel_reader());

DROP POLICY IF EXISTS brand_keywords_superadmin_write ON public.brand_keywords;
CREATE POLICY brand_keywords_superadmin_write
  ON public.brand_keywords FOR ALL
  USING (public.is_search_intel_superadmin())
  WITH CHECK (public.is_search_intel_superadmin());

DROP POLICY IF EXISTS admin_dashboard_settings_reader_select ON public.admin_dashboard_settings;
CREATE POLICY admin_dashboard_settings_reader_select
  ON public.admin_dashboard_settings FOR SELECT
  USING (public.is_search_intel_reader());

DROP POLICY IF EXISTS admin_dashboard_settings_superadmin_write ON public.admin_dashboard_settings;
CREATE POLICY admin_dashboard_settings_superadmin_write
  ON public.admin_dashboard_settings FOR ALL
  USING (public.is_search_intel_superadmin())
  WITH CHECK (public.is_search_intel_superadmin());

-- Seed default alert thresholds & retention policy (idempotent)
INSERT INTO public.admin_dashboard_settings (setting_key, setting_value, retention_days)
VALUES (
  'alert_thresholds',
  '{
    "clickDeclinePctThreshold": 25,
    "impressionDeclinePctThreshold": 30,
    "ctrDeclinePctPointsThreshold": 1.5,
    "http5xxCountThreshold": 20,
    "blockedBotSpikeCountThreshold": 250,
    "auditCrawlMaxUrlsPerRun": 25,
    "auditCrawlDelayMs": 250
  }'::jsonb,
  365
)
ON CONFLICT (setting_key) DO NOTHING;

-- Seed initial UNIKORN360 brand classification rules (idempotent)
INSERT INTO public.brand_keywords (pattern, match_type, group_name, notes)
VALUES
  ('unikorn360', 'contains', 'Core Brand', 'Primary brand name'),
  ('unikorn 360', 'contains', 'Core Brand', 'Spaced brand variant'),
  ('unikorn360 business intelligence', 'contains', 'Core Brand', 'Full legal/brand entity'),
  ('unikorn360 india', 'contains', 'Brand Geo', 'India brand modifier'),
  ('unikorn360 official website', 'contains', 'Brand Navigational', 'Navigational query'),
  ('unikorn360 services', 'contains', 'Brand Services', 'Services brand modifier'),
  ('unikorn360 software', 'contains', 'Brand Products', 'Software brand modifier'),
  ('unikorn360.com', 'contains', 'Brand Domain', 'Domain query'),
  ('inbox360', 'contains', 'Software Products', 'UNIKORN360 product name'),
  ('ledger360', 'contains', 'Software Products', 'UNIKORN360 product name'),
  ('pulse360', 'contains', 'Software Products', 'UNIKORN360 product name'),
  ('vault360', 'contains', 'Software Products', 'UNIKORN360 product name')
ON CONFLICT (pattern, match_type) DO NOTHING;
