-- Stop the public key from listing invitations.
--
-- These two policies let any anon or signed-in client SELECT every row of
-- public.invitations, including each invitee's email and secret token. With a
-- token, anyone could open /accept-invite and set that account's password.
--
-- The /accept-invite page now looks invitations up by token through server
-- functions that use the service-role key (which bypasses RLS), so the public
-- policies are no longer needed. Admins keep full access through the
-- "Admin manage invitations" policy, and service_role keeps its grant.
DROP POLICY IF EXISTS "Public lookup invitation by token" ON public.invitations;
DROP POLICY IF EXISTS "Authenticated lookup invitation by token" ON public.invitations;
