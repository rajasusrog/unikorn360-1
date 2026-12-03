-- ============================================================================
-- UNIKORN360 Business Intelligence — Project 12: Brand Defence, Search Dominance
-- & Name-Confusion Intelligence (Additive Review-Only SQL Migration)
--
-- STATUS: REVIEW ONLY — DO NOT AUTO-APPLY WITHOUT DBA / OWNER APPROVAL.
-- Prerequisite: supabase/migrations/20261202_search_brand_intelligence.sql
-- ============================================================================

-- 1. Extend public.brand_keywords with 5-Category Brand Taxonomy & Totals Isolation
ALTER TABLE public.brand_keywords
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'official_brand',
  ADD COLUMN IF NOT EXISTS include_in_branded_totals boolean NOT NULL DEFAULT true;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'brand_keywords_category_check'
  ) THEN
    ALTER TABLE public.brand_keywords
      ADD CONSTRAINT brand_keywords_category_check
      CHECK (category IN (
        'official_brand',
        'brand_variation',
        'confusion_monitoring',
        'commercial_intent',
        'division_product'
      ));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_brand_keywords_category
  ON public.brand_keywords (category, is_active);

-- 2. Extend public.brand_mentions with Brand Defence Evidence Register (Categories A–E)
ALTER TABLE public.brand_mentions
  ADD COLUMN IF NOT EXISTS classification text NOT NULL DEFAULT 'A',
  ADD COLUMN IF NOT EXISTS severity text NOT NULL DEFAULT 'info',
  ADD COLUMN IF NOT EXISTS archive_reference text,
  ADD COLUMN IF NOT EXISTS resolution_status text NOT NULL DEFAULT 'documented';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'brand_mentions_classification_check'
  ) THEN
    ALTER TABLE public.brand_mentions
      ADD CONSTRAINT brand_mentions_classification_check
      CHECK (classification IN ('A', 'B', 'C', 'D', 'E'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'brand_mentions_severity_check'
  ) THEN
    ALTER TABLE public.brand_mentions
      ADD CONSTRAINT brand_mentions_severity_check
      CHECK (severity IN ('info', 'low', 'medium', 'high'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'brand_mentions_resolution_status_check'
  ) THEN
    ALTER TABLE public.brand_mentions
      ADD CONSTRAINT brand_mentions_resolution_status_check
      CHECK (resolution_status IN ('open', 'documented', 'clarified', 'escalated_legal', 'closed'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_brand_mentions_defence
  ON public.brand_mentions (classification, resolution_status, observed_date DESC);

-- 3. Remove legacy placeholder product seed rows from 20261202 migration (never official products)
DELETE FROM public.brand_keywords
WHERE pattern IN ('inbox360', 'ledger360', 'pulse360', 'vault360')
  AND match_type = 'contains'
  AND group_name = 'Software Products';

-- 4. Upsert verified 5-Category Brand Keyword Taxonomy (idempotent)
-- NOTE: Category C (confusion_monitoring) sets include_in_branded_totals = false
-- so third-party / lookalike queries never contaminate official UNIKORN360 branded KPIs.
INSERT INTO public.brand_keywords (pattern, match_type, category, include_in_branded_totals, group_name, notes)
VALUES
  -- Category A — Official Brand
  ('unikorn360', 'contains', 'official_brand', true, 'Official Brand', 'Primary official brand name'),
  ('unikorn 360', 'contains', 'official_brand', true, 'Official Brand', 'Spaced official brand form'),
  ('unikorn360 business intelligence', 'contains', 'official_brand', true, 'Official Brand', 'Full registered legal entity name'),
  ('unikorn360.com', 'contains', 'official_brand', true, 'Official Domain', 'Primary canonical domain'),
  ('unikorn360 official', 'contains', 'official_brand', true, 'Official Brand', 'Official brand verification query'),
  -- Category B — Brand Variations & Misspellings
  ('unicorn360', 'contains', 'brand_variation', true, 'Spelling Variation', 'Common phonetic spelling variation (c instead of k)'),
  ('unicorn 360', 'contains', 'brand_variation', true, 'Spelling Variation', 'Spaced phonetic spelling variation'),
  ('unikorn-360', 'contains', 'brand_variation', true, 'Hyphenated Variant', 'Hyphenated brand query'),
  ('unikorn 360 india', 'contains', 'brand_variation', true, 'Geo Variant', 'India brand modifier'),
  ('unikorn360 vaniyambadi', 'contains', 'brand_variation', true, 'Geo Variant', 'Registered office city modifier'),
  ('unikorn360 tamil nadu', 'contains', 'brand_variation', true, 'Geo Variant', 'Registered state modifier'),
  ('s rajkumar unikorn360', 'contains', 'brand_variation', true, 'Founder Brand', 'Founder entity query'),
  -- Category C — Confusion Monitoring (STRICTLY ISOLATED from official branded totals)
  ('unicornnexus360', 'contains', 'confusion_monitoring', false, 'Confusion Monitoring', 'Internal monitoring only — excluded from official branded totals and never published as alternateName'),
  ('unicorn nexus 360', 'contains', 'confusion_monitoring', false, 'Confusion Monitoring', 'Internal monitoring only — spaced third-party confusion term'),
  ('unikorn nexus', 'contains', 'confusion_monitoring', false, 'Confusion Monitoring', 'Internal monitoring only — hybrid confusion query'),
  ('unicorn nexus', 'contains', 'confusion_monitoring', false, 'Confusion Monitoring', 'Internal monitoring only — partial confusion query'),
  -- Category D — Brand + Commercial Intent
  ('unikorn360 services', 'contains', 'commercial_intent', true, 'Commercial Intent', 'Service discovery query'),
  ('unikorn360 software', 'contains', 'commercial_intent', true, 'Commercial Intent', 'Software discovery query'),
  ('unikorn360 web development', 'contains', 'commercial_intent', true, 'Commercial Intent', 'Web engineering commercial query'),
  ('unikorn360 cybersecurity', 'contains', 'commercial_intent', true, 'Commercial Intent', 'Cybersecurity commercial query'),
  ('unikorn360 ai automation', 'contains', 'commercial_intent', true, 'Commercial Intent', 'AI automation commercial query'),
  ('unikorn360 contact', 'contains', 'commercial_intent', true, 'Commercial Intent', 'Direct enquiry / contact query'),
  ('unikorn360 official website', 'contains', 'commercial_intent', true, 'Commercial Intent', 'Navigational verification query'),
  -- Category E — Verified Divisions & Official Software Products
  ('invoicepro360', 'contains', 'division_product', true, 'Official Product', 'Verified standalone product: invoicepro360.unikorn360.com'),
  ('deeds360', 'contains', 'division_product', true, 'Official Product', 'Verified standalone product: deeds360.unikorn360.com'),
  ('property360', 'contains', 'division_product', true, 'Official Product', 'Verified standalone product: property360.unikorn360.com'),
  ('advocate360', 'contains', 'division_product', true, 'Official Product', 'Verified standalone product: advocate360.unikorn360.com')
ON CONFLICT (pattern, match_type) DO UPDATE
SET
  category = EXCLUDED.category,
  include_in_branded_totals = EXCLUDED.include_in_branded_totals,
  group_name = EXCLUDED.group_name,
  notes = EXCLUDED.notes,
  updated_at = now();

-- 5. Seed empty settings slots for Verified Official Social Profiles & IP Readiness Checklist (idempotent)
INSERT INTO public.admin_dashboard_settings (setting_key, setting_value, retention_days)
VALUES
  ('verified_social_profiles', '[]'::jsonb, 3650),
  ('brand_ip_checklist', '[]'::jsonb, 3650)
ON CONFLICT (setting_key) DO NOTHING;
