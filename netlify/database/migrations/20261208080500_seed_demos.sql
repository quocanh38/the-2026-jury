-- Seed 3 interactive demo profiles so judges & visitors can experience the full deck immediately

INSERT INTO reviews (
  slug,
  display_name,
  handle,
  source_type,
  archetype,
  tagline,
  overall_score,
  input_stats,
  verdicts,
  debate_line,
  is_featured
)
VALUES
(
  'demo-midnight-shipper',
  'Maya Lin',
  '@mayaships',
  'demo',
  'The Midnight Deployer',
  '14 weekend prototypes, 3 viral launches, and zero regret about skipping dark-mode-first.',
  91,
  '{"repos": 18, "topLanguages": ["TypeScript", "CSS", "SQL"], "highlights": ["Shipped an AI changelog bot in 48h", "Migrated 4 side projects to Postgres", "Read 19 engineering books", "Hosted 2 local indie-hacker nights"]}'::jsonb,
  '{
    "claude": {
      "judge": "claude",
      "name": "Claude",
      "role": "The Empathetic Mentor",
      "model": "claude-sonnet-5-5",
      "score": 94,
      "headline": "You turned curiosity into momentum.",
      "verdict": "What stands out about your 2026 is not just the 18 repositories—it is the quiet discipline of finishing things in public. Migrating four side projects to Postgres while hosting two community nights shows you are building both craft and generosity.",
      "highlight": "Best underrated win: shipping the AI changelog bot in 48 hours proved you trust your instincts.",
      "advice": "In 2027, pick one of those three viral launches and give it six boring, compounding months."
    },
    "openai": {
      "judge": "openai",
      "name": "GPT",
      "role": "The Brutal Roast Critic",
      "model": "gpt-6-luna",
      "score": 86,
      "headline": "14 weekend prototypes is a cry for a product manager.",
      "verdict": "Let us be honest: you have a thriving museum of v0.1 repos with READMEs that say Coming Soon since March. Your commit timestamps suggest your primary framework is Iced Espresso at 1:47 AM. Impressive velocity, questionable impulse control.",
      "highlight": "Roast of the year: migrating 4 projects to Postgres just so you had an excuse not to write marketing copy.",
      "advice": "Next year, archive 10 repos before you are legally allowed to run npm create vite again."
    },
    "gemini": {
      "judge": "gemini",
      "name": "Gemini",
      "role": "The 2027 Oracle",
      "model": "gemini-3.8-flash",
      "score": 93,
      "headline": "2027 is the year one prototype becomes a real business.",
      "verdict": "Your signal-to-noise ratio accelerated sharply in Q3 and Q4. Combining TypeScript fluency, real database hygiene, and community trust puts you one focused distribution loop away from breakout revenue.",
      "highlight": "Signature edge: rapid full-stack prototyping paired with genuine storytelling.",
      "predictions": [
        "By April 2027, one of your 2026 tools crosses 1,000 weekly active builders.",
        "You will turn your indie-hacker meetup into a recurring quarterly demo day.",
        "You will ship fewer total repos—and earn 5x more impact from the top two."
      ]
    }
  }'::jsonb,
  'GPT called it a museum of v0.1 repos, while Claude argued every prototype was paid tuition—and Gemini bet one of them hits 1,000 WAU by April.',
  TRUE
),
(
  'demo-framework-nomad',
  'Devon Brooks',
  '@devonbuilds',
  'demo',
  'The Framework Nomad',
  'Rewrote the same personal blog four times and somehow accidentally learned distributed systems.',
  84,
  '{"repos": 11, "topLanguages": ["TypeScript", "Rust", "Go"], "highlights": ["Built a Rust CLI for release notes", "Rewrote portfolio in Astro then React", "Contributed 9 PRs to open-source tools", "Survived a zero-downtime DB migration at work"]}'::jsonb,
  '{
    "claude": {
      "judge": "claude",
      "name": "Claude",
      "role": "The Empathetic Mentor",
      "model": "claude-sonnet-5-5",
      "score": 89,
      "headline": "Behind the playful rewrites is serious systems depth.",
      "verdict": "Leading a zero-downtime database migration at work while contributing nine open-source pull requests is no small feat. Even your portfolio rewrites were clearly a safe sandbox to test ideas you later brought into production.",
      "highlight": "Best underrated win: 9 merged OSS PRs that quietly unblocked hundreds of other engineers.",
      "advice": "Write down the postmortem of that zero-downtime migration—your peers would love to read it."
    },
    "openai": {
      "judge": "openai",
      "name": "GPT",
      "role": "The Brutal Roast Critic",
      "model": "gpt-6-luna",
      "score": 78,
      "headline": "Four blog rewrites, two actual blog posts.",
      "verdict": "You spent more time benchmarking bundlers than writing prose. Picking up Rust for a release-notes CLI is peak engineer energy—like buying a Formula 1 car to pick up groceries. Still, respect for not breaking prod during the DB migration.",
      "highlight": "Roast of the year: Astro to React back to custom Vite—your portfolio has more migrations than your company.",
      "advice": "Freeze your personal site stack for 12 months and publish 6 real articles instead."
    },
    "gemini": {
      "judge": "gemini",
      "name": "Gemini",
      "role": "The 2027 Oracle",
      "model": "gemini-3.8-flash",
      "score": 85,
      "headline": "Staff-level infrastructure gravity is forming.",
      "verdict": "The blend of TypeScript UI sensibility with Rust/Go tooling and production Postgres experience is rare. In 2027, teams will pull you toward developer-platform and AI-infra architecture.",
      "highlight": "Signature edge: bridging frontend DX with backend reliability.",
      "predictions": [
        "Your Rust release-notes CLI gets featured in a major developer newsletter.",
        "You will speak at a conference or podcast about production database migrations.",
        "You will resist rewriting your blog... until at least October 2027."
      ]
    }
  }'::jsonb,
  'GPT roasted the 4-rewrites-to-2-posts ratio, Claude defended the OSS karma, and Gemini predicted a conference talk on database migrations.',
  TRUE
),
(
  'demo-quiet-craftsman',
  'Sora Takahashi',
  '@soracrafts',
  'demo',
  'The Quiet Polymath',
  'One flagship product shipped cleanly, 42 books finished, and an enviably calm git history.',
  95,
  '{"repos": 6, "topLanguages": ["TypeScript", "Python", "SQL"], "highlights": ["Launched v2 of a design-system studio", "Read 42 books across design and systems", "Cut API p95 latency by 62%", "Mentored 3 junior engineers"]}'::jsonb,
  '{
    "claude": {
      "judge": "claude",
      "name": "Claude",
      "role": "The Empathetic Mentor",
      "model": "claude-sonnet-5-5",
      "score": 97,
      "headline": "Depth, patience, and unmistakable craftsmanship.",
      "verdict": "In a year where everyone chased hype, you shipped v2 of a real product, cut p95 latency by 62%, mentored three junior engineers, and still found quiet hours for 42 books. That is a masterclass in sustainable excellence.",
      "highlight": "Best underrated win: mentoring three teammates multiplies your impact far beyond your own commits.",
      "advice": "Share your design-system thinking more openly—quiet builders often underestimate how much others want their playbook."
    },
    "openai": {
      "judge": "openai",
      "name": "GPT",
      "role": "The Brutal Roast Critic",
      "model": "gpt-6-luna",
      "score": 92,
      "headline": "Suspiciously well-adjusted. Are you even a real developer?",
      "verdict": "Only 6 repos, zero panicked force-pushes, 42 books read, AND a 62% latency win? Honestly, it is almost rude how tidy your year looks. My only critique is that your marketing game is quieter than your p95 response time.",
      "highlight": "Roast of the year: you optimized everything in 2026 except letting the internet know you exist.",
      "advice": "Post one messy work-in-progress screenshot a week in 2027 just to prove you are human."
    },
    "gemini": {
      "judge": "gemini",
      "name": "Gemini",
      "role": "The 2027 Oracle",
      "model": "gemini-3.8-flash",
      "score": 96,
      "headline": "A signature book, course, or flagship tool is coming.",
      "verdict": "Your synthesis of 42 books, UI craft, and performance engineering is approaching critical mass. 2027 looks like a breakout year for thought leadership without sacrificing your calm cadence.",
      "highlight": "Signature edge: rare combination of aesthetic taste and backend performance rigor.",
      "predictions": [
        "One of the engineers you mentored will lead a flagship launch of their own in 2027.",
        "Your design-system v2 will gain organic adoption from at least 3 external teams.",
        "You will publish an interactive guide that becomes a bookmarked reference."
      ]
    }
  }'::jsonb,
  'Even GPT ran out of insults and could only roast Sora for being too well-adjusted—while Claude and Gemini agreed 2027 is time to share the playbook.',
  TRUE
)
ON CONFLICT (slug) DO NOTHING;

-- Seed initial community votes across the 3 demo profiles
INSERT INTO votes (review_id, judge_key, voter_hash)
SELECT r.id, v.judge_key, v.voter_hash
FROM reviews r
JOIN (
  VALUES
    ('demo-midnight-shipper', 'openai', 'seed-voter-01'),
    ('demo-midnight-shipper', 'openai', 'seed-voter-02'),
    ('demo-midnight-shipper', 'claude', 'seed-voter-03'),
    ('demo-midnight-shipper', 'gemini', 'seed-voter-04'),
    ('demo-midnight-shipper', 'openai', 'seed-voter-05'),
    ('demo-framework-nomad', 'openai', 'seed-voter-06'),
    ('demo-framework-nomad', 'claude', 'seed-voter-07'),
    ('demo-framework-nomad', 'gemini', 'seed-voter-08'),
    ('demo-framework-nomad', 'gemini', 'seed-voter-09'),
    ('demo-quiet-craftsman', 'claude', 'seed-voter-10'),
    ('demo-quiet-craftsman', 'claude', 'seed-voter-11'),
    ('demo-quiet-craftsman', 'gemini', 'seed-voter-12'),
    ('demo-quiet-craftsman', 'claude', 'seed-voter-13')
) AS v(slug, judge_key, voter_hash) ON r.slug = v.slug
ON CONFLICT (review_id, voter_hash) DO NOTHING;
