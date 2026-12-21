-- Minimal Inbox360 admin RBAC prerequisite for UNIKORN360-SANDBOX (preserves existing sandbox tables)
CREATE TABLE IF NOT EXISTS public.creator_admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  authenticated_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  email VARCHAR(255),
  role VARCHAR(50) NOT NULL DEFAULT 'admin' CHECK (role IN ('superadmin', 'admin', 'evaluator')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.creator_admin_users ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.is_creator_admin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.creator_admin_users
    WHERE authenticated_user_id = auth.uid() AND role IN ('superadmin', 'admin', 'evaluator')
  );
$$;
CREATE OR REPLACE FUNCTION public.is_admin_or_superadmin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.creator_admin_users
    WHERE authenticated_user_id = auth.uid() AND role IN ('superadmin', 'admin')
  );
$$;
