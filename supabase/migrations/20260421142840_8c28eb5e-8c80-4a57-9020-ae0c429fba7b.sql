
-- ===== Roles =====
CREATE TYPE public.app_role AS ENUM ('admin','user');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "users see own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "admins see all roles" ON public.user_roles
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admins manage roles" ON public.user_roles
  FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- ===== Profiles =====
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  avatar_url TEXT,
  country TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles self read" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "profiles self update" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "profiles self insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "admins read all profiles" ON public.profiles FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admins update all profiles" ON public.profiles FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin'));

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;
CREATE TRIGGER profiles_touch BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Auto-create profile + default role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email,'@',1)));
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ===== Plans & Subscriptions =====
CREATE TABLE public.plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,         -- monthly | yearly
  name TEXT NOT NULL,
  price_cents INTEGER NOT NULL,
  interval TEXT NOT NULL,            -- month | year
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "plans public read" ON public.plans FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admins manage plans" ON public.plans FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES public.plans(id),
  status TEXT NOT NULL DEFAULT 'active', -- active | cancelled | lapsed
  charity_id UUID,
  charity_percent INTEGER NOT NULL DEFAULT 10 CHECK (charity_percent BETWEEN 10 AND 100),
  current_period_start TIMESTAMPTZ NOT NULL DEFAULT now(),
  current_period_end TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '30 days'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER subs_touch BEFORE UPDATE ON public.subscriptions FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE POLICY "subs self read" ON public.subscriptions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "subs self insert" ON public.subscriptions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "subs self update" ON public.subscriptions FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "admins read all subs" ON public.subscriptions FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admins update all subs" ON public.subscriptions FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin'));

-- ===== Charities =====
CREATE TABLE public.charities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  tagline TEXT,
  description TEXT,
  cover_image_url TEXT,
  category TEXT,
  country TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  upcoming_events JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.charities ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER charities_touch BEFORE UPDATE ON public.charities FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE POLICY "charities public read" ON public.charities FOR SELECT TO anon, authenticated USING (is_active = true);
CREATE POLICY "admins read all charities" ON public.charities FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admins manage charities" ON public.charities FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

ALTER TABLE public.subscriptions ADD CONSTRAINT subs_charity_fk FOREIGN KEY (charity_id) REFERENCES public.charities(id) ON DELETE SET NULL;

-- ===== Scores (rolling 5) =====
CREATE TABLE public.scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  score INTEGER NOT NULL CHECK (score BETWEEN 1 AND 45),
  played_on DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, played_on)
);
ALTER TABLE public.scores ENABLE ROW LEVEL SECURITY;
CREATE POLICY "scores self all" ON public.scores FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "admins read all scores" ON public.scores FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admins update scores" ON public.scores FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE INDEX scores_user_played_idx ON public.scores (user_id, played_on DESC);

-- Enforce only-latest-5: trigger removes the oldest when 6th is inserted
CREATE OR REPLACE FUNCTION public.enforce_rolling_five()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM public.scores
   WHERE id IN (
     SELECT id FROM public.scores
      WHERE user_id = NEW.user_id
      ORDER BY played_on DESC, created_at DESC
      OFFSET 5
   );
  RETURN NEW;
END;
$$;
CREATE TRIGGER scores_rolling AFTER INSERT ON public.scores
  FOR EACH ROW EXECUTE FUNCTION public.enforce_rolling_five();

-- ===== Draws & Winners =====
CREATE TABLE public.draws (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  period_label TEXT UNIQUE NOT NULL,   -- e.g. 2026-04
  draw_date DATE NOT NULL,
  logic TEXT NOT NULL DEFAULT 'random', -- random | algorithmic
  numbers INTEGER[] NOT NULL DEFAULT '{}'::int[],
  pool_total_cents BIGINT NOT NULL DEFAULT 0,
  jackpot_carry_cents BIGINT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft', -- draft | simulated | published
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_at TIMESTAMPTZ
);
ALTER TABLE public.draws ENABLE ROW LEVEL SECURITY;
CREATE POLICY "draws public read published" ON public.draws FOR SELECT TO anon, authenticated USING (status = 'published');
CREATE POLICY "admins manage draws" ON public.draws FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.draw_winners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  draw_id UUID NOT NULL REFERENCES public.draws(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  match_count INTEGER NOT NULL CHECK (match_count IN (3,4,5)),
  prize_cents BIGINT NOT NULL DEFAULT 0,
  payout_status TEXT NOT NULL DEFAULT 'pending', -- pending | paid
  proof_url TEXT,
  proof_status TEXT NOT NULL DEFAULT 'none', -- none | submitted | approved | rejected
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.draw_winners ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER dw_touch BEFORE UPDATE ON public.draw_winners FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE POLICY "winners self read" ON public.draw_winners FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "winners self update proof" ON public.draw_winners FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "admins manage winners" ON public.draw_winners FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- ===== Donations (independent) =====
CREATE TABLE public.donations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  charity_id UUID NOT NULL REFERENCES public.charities(id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  source TEXT NOT NULL DEFAULT 'standalone', -- standalone | subscription
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "donations self read" ON public.donations FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "donations self insert" ON public.donations FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "admins read donations" ON public.donations FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));

-- ===== Storage bucket for winner proofs =====
INSERT INTO storage.buckets (id, name, public) VALUES ('winner-proofs','winner-proofs', false)
  ON CONFLICT (id) DO NOTHING;

CREATE POLICY "winner uploads own folder" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id='winner-proofs' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "winner reads own folder" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id='winner-proofs' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "admins read winner proofs" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id='winner-proofs' AND public.has_role(auth.uid(),'admin'));

-- ===== Seed plans =====
INSERT INTO public.plans (code, name, price_cents, interval) VALUES
  ('monthly','Monthly', 999, 'month'),
  ('yearly','Yearly', 9900, 'year')
ON CONFLICT (code) DO NOTHING;
