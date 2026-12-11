-- ===== ENUMS =====
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');
CREATE TYPE public.invitation_status AS ENUM ('pending', 'accepted', 'expired', 'revoked');

-- ===== USER ROLES =====
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;

-- ===== JOBS =====
CREATE TABLE public.jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  city text,
  project_date date,
  testimonial text,
  service text,
  tags text[] DEFAULT '{}',
  media jsonb DEFAULT '[]'::jsonb,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  assigned_to uuid[] DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.jobs TO authenticated;
GRANT ALL ON public.jobs TO service_role;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own or assigned jobs" ON public.jobs
  FOR SELECT TO authenticated
  USING (auth.uid() = created_by OR created_by IS NULL OR assigned_to @> ARRAY[auth.uid()] OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Insert own job" ON public.jobs
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = created_by OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Update own or admin job" ON public.jobs
  FOR UPDATE TO authenticated
  USING (auth.uid() = created_by OR public.has_role(auth.uid(),'admin'))
  WITH CHECK (auth.uid() = created_by OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Delete own or admin job" ON public.jobs
  FOR DELETE TO authenticated
  USING (auth.uid() = created_by OR public.has_role(auth.uid(),'admin'));

-- ===== FEEDBACK =====
CREATE TABLE public.feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text,
  email text,
  category text,
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.feedback TO anon;
GRANT SELECT, INSERT ON public.feedback TO authenticated;
GRANT ALL ON public.feedback TO service_role;
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can submit feedback" ON public.feedback
  FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Authenticated can submit feedback" ON public.feedback
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Admin read feedback" ON public.feedback
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admin delete feedback" ON public.feedback
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

-- ===== INVITATIONS =====
CREATE TABLE public.invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  token text NOT NULL UNIQUE,
  status invitation_status NOT NULL DEFAULT 'pending',
  invited_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '72 hours'),
  created_at timestamptz NOT NULL DEFAULT now(),
  accepted_at timestamptz,
  CONSTRAINT invitations_status_check CHECK (status IN ('pending','accepted','expired','revoked'))
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.invitations TO authenticated;
GRANT ALL ON public.invitations TO service_role;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin manage invitations" ON public.invitations
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Public lookup invitation by token" ON public.invitations
  FOR SELECT TO anon USING (true);
CREATE POLICY "Authenticated lookup invitation by token" ON public.invitations
  FOR SELECT TO authenticated USING (true);

-- ===== CHANGELOGS =====
CREATE TABLE public.changelogs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  version text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.changelogs TO authenticated;
GRANT SELECT ON public.changelogs TO anon;
GRANT ALL ON public.changelogs TO service_role;
ALTER TABLE public.changelogs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read changelogs" ON public.changelogs
  FOR SELECT TO anon USING (true);
CREATE POLICY "Authenticated read changelogs" ON public.changelogs
  FOR SELECT TO authenticated USING (true);

-- ===== ERROR LOGS =====
CREATE TABLE public.error_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message text,
  stack text,
  route text,
  severity text DEFAULT 'error',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.error_logs TO authenticated;
GRANT SELECT, INSERT ON public.error_logs TO anon;
GRANT ALL ON public.error_logs TO service_role;
ALTER TABLE public.error_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone insert error log" ON public.error_logs
  FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Authenticated insert error log" ON public.error_logs
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Admin read error logs" ON public.error_logs
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));

-- ===== APP SETTINGS =====
CREATE TABLE public.app_settings (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.app_settings TO authenticated;
GRANT SELECT ON public.app_settings TO anon;
GRANT ALL ON public.app_settings TO service_role;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read app settings" ON public.app_settings
  FOR SELECT TO anon USING (true);
CREATE POLICY "Authenticated read app settings" ON public.app_settings
  FOR SELECT TO authenticated USING (true);

-- ===== SEED: app settings =====
INSERT INTO public.app_settings (key, value) VALUES
  ('upload_target', 'cloud'),
  ('media_storage_url', 'https://crm.foxxr.com/v2/location/dbrS4ZxLtYvjwTDP2eOj/media-storage'),
  ('ghl_location_id', 'dbrS4ZxLtYvjwTDP2eOj'),
  ('root_folder', 'Projects'),
  ('admin_email', 'admin@foxxr.com')
ON CONFLICT (key) DO NOTHING;

-- ===== SEED: changelogs (full app history) =====
INSERT INTO public.changelogs (title, description, version, created_at) VALUES
  ('Initial release', 'Project Uploader app launched for Premier Basement Waterproofing. Public job hub, technician uploads, super-admin dashboard, invite-only auth, and sub-account media library integration.', '1.0.0', now() - interval '60 days'),
  ('Media manager', 'Added a media manager to project edit pages: view attached files, add more, and delete files from storage — not just the database record.', '1.1.0', now() - interval '45 days'),
  ('Hub improvements', 'Added grid/list view toggle, 1–4 column selector, sort by date created / project date / project name with asc/desc, and page-size selector (10/20/50/100).', '1.2.0', now() - interval '30 days'),
  ('Invite-only auth', 'Disabled public sign-up. Technicians now join only by super-admin invite; Cloud sends the invite email and the invitee sets a password on /set-password.', '1.3.0', now() - interval '15 days'),
  ('Settings page', 'Admin settings now persists the upload target (Cloud storage bucket vs. sub-account media storage) in app_settings.', '1.4.0', now() - interval '5 days')
ON CONFLICT DO NOTHING;

-- ===== updated_at triggers =====
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER jobs_set_updated_at BEFORE UPDATE ON public.jobs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.set_settings_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER app_settings_set_updated_at BEFORE UPDATE ON public.app_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_settings_updated_at();