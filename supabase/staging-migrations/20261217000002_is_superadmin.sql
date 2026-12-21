CREATE OR REPLACE FUNCTION public.is_superadmin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.creator_admin_users
    WHERE authenticated_user_id = auth.uid() AND role = 'superadmin'
  );
$$;
