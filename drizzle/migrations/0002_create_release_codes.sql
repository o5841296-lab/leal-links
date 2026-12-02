CREATE TABLE public.release_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  plan text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  used_by uuid,
  used_login text,
  used_at timestamptz,
  plan_expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX release_codes_created_at_idx ON public.release_codes (created_at DESC);
GRANT ALL ON public.release_codes TO service_role;
ALTER TABLE public.release_codes ENABLE ROW LEVEL SECURITY;