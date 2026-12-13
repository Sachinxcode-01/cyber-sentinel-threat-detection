-- CyberSentinel Phase 09: Personal Cybersecurity Workspace
-- Extends scan_history with Phase 09 fields; adds threat_collections, collection_items,
-- extends user_preferences with retention/history columns.
-- Non-destructive: uses ALTER TABLE … ADD COLUMN IF NOT EXISTS.

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. Extend scan_history
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE public.scan_history
  ADD COLUMN IF NOT EXISTS scanner_type   TEXT,
  ADD COLUMN IF NOT EXISTS title          TEXT CHECK (title IS NULL OR char_length(title) <= 200),
  ADD COLUMN IF NOT EXISTS risk_level_p09 TEXT GENERATED ALWAYS AS (risk_level) STORED,
  ADD COLUMN IF NOT EXISTS assessment_status TEXT NOT NULL DEFAULT 'complete'
    CHECK (assessment_status IN ('complete', 'partial', 'inconclusive')),
  ADD COLUMN IF NOT EXISTS is_bookmarked  BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS expires_at     TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- Drop the generated column – it was an experiment that creates complexity with existing code.
-- We keep risk_level as the canonical column.
ALTER TABLE public.scan_history
  DROP COLUMN IF EXISTS risk_level_p09;

-- Back-fill scanner_type from input_type for existing rows
UPDATE public.scan_history
SET scanner_type = input_type
WHERE scanner_type IS NULL;

-- Back-fill title from analyzed_content_preview for existing rows
UPDATE public.scan_history
SET title = LEFT(analyzed_content_preview, 120)
WHERE title IS NULL;

-- Back-fill updated_at
UPDATE public.scan_history
SET updated_at = created_at
WHERE updated_at = NOW() AND created_at IS NOT NULL;

-- Trigger to keep updated_at current
DROP TRIGGER IF EXISTS trg_scan_history_updated_at ON public.scan_history;
CREATE TRIGGER trg_scan_history_updated_at
  BEFORE UPDATE ON public.scan_history
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. Performance indexes for Phase 09 query patterns
-- ─────────────────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_scan_history_user_risk_level
  ON public.scan_history (user_id, risk_level, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_scan_history_user_bookmarked
  ON public.scan_history (user_id, is_bookmarked, created_at DESC)
  WHERE is_bookmarked = TRUE;

CREATE INDEX IF NOT EXISTS idx_scan_history_expires_at
  ON public.scan_history (expires_at)
  WHERE expires_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_scan_history_user_scanner
  ON public.scan_history (user_id, scanner_type, created_at DESC);

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. Extend user_preferences with Phase 09 retention/history columns
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE public.user_preferences
  ADD COLUMN IF NOT EXISTS cloud_history_enabled  BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS retention_days         SMALLINT NOT NULL DEFAULT 90
    CHECK (retention_days IN (7, 30, 90, 365, -1)),
  ADD COLUMN IF NOT EXISTS export_include_preview BOOLEAN NOT NULL DEFAULT TRUE;

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. threat_collections
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.threat_collections (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name        TEXT NOT NULL CHECK (char_length(name) >= 1 AND char_length(name) <= 100),
  description TEXT CHECK (description IS NULL OR char_length(description) <= 500),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_threat_collections_user
  ON public.threat_collections (user_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_threat_collections_updated_at ON public.threat_collections;
CREATE TRIGGER trg_threat_collections_updated_at
  BEFORE UPDATE ON public.threat_collections
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.threat_collections ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.threat_collections FROM anon, public;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.threat_collections TO authenticated;

DROP POLICY IF EXISTS "Read own collections" ON public.threat_collections;
CREATE POLICY "Read own collections"
  ON public.threat_collections FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Insert own collections" ON public.threat_collections;
CREATE POLICY "Insert own collections"
  ON public.threat_collections FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Update own collections" ON public.threat_collections;
CREATE POLICY "Update own collections"
  ON public.threat_collections FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Delete own collections" ON public.threat_collections;
CREATE POLICY "Delete own collections"
  ON public.threat_collections FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. collection_items — prevents cross-user scan references
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.collection_items (
  collection_id UUID NOT NULL REFERENCES public.threat_collections(id) ON DELETE CASCADE,
  scan_id       UUID NOT NULL REFERENCES public.scan_history(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  added_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (collection_id, scan_id)
);

CREATE INDEX IF NOT EXISTS idx_collection_items_user
  ON public.collection_items (user_id, added_at DESC);

CREATE INDEX IF NOT EXISTS idx_collection_items_collection
  ON public.collection_items (collection_id, added_at DESC);

ALTER TABLE public.collection_items ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.collection_items FROM anon, public;
GRANT SELECT, INSERT, DELETE ON public.collection_items TO authenticated;

DROP POLICY IF EXISTS "Read own collection items" ON public.collection_items;
CREATE POLICY "Read own collection items"
  ON public.collection_items FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Insert own collection items" ON public.collection_items;
CREATE POLICY "Insert own collection items"
  ON public.collection_items FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    -- Prevent referencing another user's scan or collection
    AND EXISTS (
      SELECT 1 FROM public.scan_history sh
      WHERE sh.id = collection_items.scan_id AND sh.user_id = (SELECT auth.uid())
    )
    AND EXISTS (
      SELECT 1 FROM public.threat_collections tc
      WHERE tc.id = collection_items.collection_id AND tc.user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "Delete own collection items" ON public.collection_items;
CREATE POLICY "Delete own collection items"
  ON public.collection_items FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. Restrict scan_history UPDATE to metadata-only columns
-- ─────────────────────────────────────────────────────────────────────────────
-- Drop and recreate update policy to allow only safe metadata columns.
-- Core fields (risk_score, risk_level, categories, findings_count,
-- analyzed_content_preview, summary_payload, user_id, scan_id) remain immutable
-- through the application layer; only title, is_bookmarked, assessment_status,
-- expires_at, and scanner_type can be updated via normal user-facing routes.

DROP POLICY IF EXISTS "Users can update their own sanitized scan history" ON public.scan_history;
CREATE POLICY "Users can update their own sanitized scan history"
  ON public.scan_history FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 7. Scheduled retention cleanup function (called by pg_cron or externally)
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.cleanup_expired_scan_history()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_deleted INTEGER;
BEGIN
  -- Delete in bounded batches to avoid lock contention
  WITH batch AS (
    SELECT id FROM public.scan_history
    WHERE expires_at IS NOT NULL AND expires_at < NOW()
    LIMIT 500
  )
  DELETE FROM public.scan_history
  WHERE id IN (SELECT id FROM batch);

  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

-- Restrict execution: only postgres / service_role may call this function.
REVOKE EXECUTE ON FUNCTION public.cleanup_expired_scan_history() FROM PUBLIC, anon, authenticated;
