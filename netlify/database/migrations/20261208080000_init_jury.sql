-- The 2026 Jury: Core schema for reviews and community AI judge votes

CREATE TABLE IF NOT EXISTS reviews (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  handle TEXT,
  source_type TEXT NOT NULL CHECK (source_type IN ('github', 'netlify', 'manual', 'demo')),
  archetype TEXT NOT NULL,
  tagline TEXT NOT NULL,
  overall_score INTEGER NOT NULL CHECK (overall_score >= 0 AND overall_score <= 100),
  input_stats JSONB NOT NULL DEFAULT '{}'::jsonb,
  verdicts JSONB NOT NULL,
  debate_line TEXT NOT NULL,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON reviews (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_featured ON reviews (is_featured, created_at DESC);

CREATE TABLE IF NOT EXISTS votes (
  id SERIAL PRIMARY KEY,
  review_id INTEGER NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
  judge_key TEXT NOT NULL CHECK (judge_key IN ('claude', 'openai', 'gemini')),
  voter_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (review_id, voter_hash)
);

CREATE INDEX IF NOT EXISTS idx_votes_review_id ON votes (review_id);
CREATE INDEX IF NOT EXISTS idx_votes_judge_key ON votes (judge_key);
