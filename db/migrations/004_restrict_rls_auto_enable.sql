-- Prevent anonymous and authenticated API roles from invoking the SECURITY DEFINER helper.
-- The function remains executable by its owner and service_role where required.
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
