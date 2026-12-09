-- Take the role-check function out of the publicly exposed API schema.
--
-- public.has_role was callable through /rest/v1/rpc/has_role by any signed-in
-- user. Moving it to a private schema that the API does not expose removes that
-- endpoint. Policies reference the function by its internal ID, so they keep
-- working unchanged. The function stays SECURITY INVOKER; RLS on user_roles
-- still limits each caller to their own role rows.
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;

ALTER FUNCTION public.has_role(uuid, public.app_role) SET SCHEMA private;

REVOKE EXECUTE ON FUNCTION private.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.has_role(uuid, public.app_role) TO authenticated, service_role;