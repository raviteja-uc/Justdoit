-- =============================================================================
-- Daily Habit Builder — Supabase Schema
-- Run this entire script in your Supabase SQL Editor (Dashboard → SQL Editor).
--
-- Safe to re-run: drops and recreates all tables, policies, and indexes.
-- WARNING: this will delete any existing data in challenges/rules/entries.
--
-- BEFORE running this script:
--   1. Go to Storage → New bucket
--      Name: checkin-media   |   Public: OFF (private)
--
-- AFTER running this script:
--   2. Authentication → Providers → Email: ensure "Enable Email provider" is ON
--   3. Authentication → URL Configuration → Redirect URLs: add  http://localhost:5173/**
-- =============================================================================


-- ---------------------------------------------------------------------------
-- CLEAN SLATE — drop tables first (CASCADE removes their policies too),
-- then drop storage policies separately (storage.objects always exists).
-- ---------------------------------------------------------------------------

-- Tables + their RLS policies (CASCADE handles both)
DROP TABLE IF EXISTS public.entries    CASCADE;
DROP TABLE IF EXISTS public.rules      CASCADE;
DROP TABLE IF EXISTS public.challenges CASCADE;

-- Storage policies (storage.objects always exists, safe to drop directly)
DROP POLICY IF EXISTS "Users can upload own media"  ON storage.objects;
DROP POLICY IF EXISTS "Users can view own media"    ON storage.objects;
DROP POLICY IF EXISTS "Users can update own media"  ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own media"  ON storage.objects;


-- ---------------------------------------------------------------------------
-- TABLES
-- ---------------------------------------------------------------------------

CREATE TABLE public.challenges (
  id          UUID        NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name        TEXT        NOT NULL,
  description TEXT,
  start_date  DATE        NOT NULL,
  end_date    DATE        NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.rules (
  id                UUID        NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  challenge_id      UUID        NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  user_id           UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name              TEXT        NOT NULL,
  recurrence        TEXT        NOT NULL DEFAULT 'daily',
  custom_days       INTEGER[],
  time_window       TEXT        NOT NULL DEFAULT 'anytime',
  requires_checkbox BOOLEAN     NOT NULL DEFAULT true,
  requires_photo    BOOLEAN     NOT NULL DEFAULT false,
  requires_video    BOOLEAN     NOT NULL DEFAULT false,
  requires_journal  BOOLEAN     NOT NULL DEFAULT false,
  requires_mood     BOOLEAN     NOT NULL DEFAULT false,
  minimum_count     INTEGER,
  reminders         BOOLEAN     NOT NULL DEFAULT false,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.entries (
  id           UUID        NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id      UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  challenge_id UUID        NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  date         DATE        NOT NULL,
  data         JSONB       NOT NULL DEFAULT '{}',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, challenge_id, date)
);


-- ---------------------------------------------------------------------------
-- INDEXES
-- ---------------------------------------------------------------------------

CREATE INDEX idx_challenges_user_id   ON public.challenges(user_id);
CREATE INDEX idx_rules_challenge_id   ON public.rules(challenge_id);
CREATE INDEX idx_rules_user_id        ON public.rules(user_id);
CREATE INDEX idx_entries_user_id      ON public.entries(user_id);
CREATE INDEX idx_entries_challenge_id ON public.entries(challenge_id);
CREATE INDEX idx_entries_date         ON public.entries(date);


-- ---------------------------------------------------------------------------
-- ROW LEVEL SECURITY
-- ---------------------------------------------------------------------------

ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rules      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entries    ENABLE ROW LEVEL SECURITY;

-- Challenges
CREATE POLICY "Users can view own challenges"
  ON public.challenges FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own challenges"
  ON public.challenges FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own challenges"
  ON public.challenges FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own challenges"
  ON public.challenges FOR DELETE USING (auth.uid() = user_id);

-- Rules
CREATE POLICY "Users can view own rules"
  ON public.rules FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own rules"
  ON public.rules FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own rules"
  ON public.rules FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own rules"
  ON public.rules FOR DELETE USING (auth.uid() = user_id);

-- Entries
CREATE POLICY "Users can view own entries"
  ON public.entries FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own entries"
  ON public.entries FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own entries"
  ON public.entries FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own entries"
  ON public.entries FOR DELETE USING (auth.uid() = user_id);


-- ---------------------------------------------------------------------------
-- STORAGE POLICIES  (bucket "checkin-media" must exist before running these)
-- Path format stored in DB: {user_id}/{challenge_id}/{date}/{uuid}.{ext}
-- ---------------------------------------------------------------------------

CREATE POLICY "Users can upload own media"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'checkin-media'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can view own media"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'checkin-media'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can update own media"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'checkin-media'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete own media"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'checkin-media'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
